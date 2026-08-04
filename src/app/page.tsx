"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { 
  LayoutDashboard, 
  FileText, 
  BrainCircuit, 
  Library, 
  CheckSquare, 
  Layers, 
  Settings, 
  Search, 
  Plus, 
  LogOut, 
  Sun, 
  Moon, 
  LoaderCircle,
  Sparkles,
  MoreHorizontal,
  Activity,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { NotesWorkspace } from "@/components/notes-workspace";

interface DashboardNote {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard" },
  { icon: FileText, label: "Notes" },
  { icon: BrainCircuit, label: "Knowledge" },
  { icon: Library, label: "Library" },
  { icon: CheckSquare, label: "Tasks" },
  { icon: Layers, label: "Flashcards" },
];

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted) {
    return <div className="icon-button" style={{ width: "35px", height: "35px" }} />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button 
      className="icon-button" 
      onClick={() => setTheme(isDark ? "light" : "dark")} 
      aria-label="Toggle color theme"
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export default function Home() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [greeting, setGreeting] = useState("Good evening");
  const [dateString, setDateString] = useState("");
  const [configError, setConfigError] = useState<string | null>(null);
  
  // Layout & Workspace states
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notesListCollapsed, setNotesListCollapsed] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  
  // Navigation & view states
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [notesCount, setNotesCount] = useState(0);
  const [recentNotes, setRecentNotes] = useState<DashboardNote[]>([]);
  const [streakCount, setStreakCount] = useState<number>(0);
  const [hasUserActivity, setHasUserActivity] = useState<boolean>(false);

  const { data: session, isPending } = authClient.useSession();

  // Load sidebar state from localStorage
  useEffect(() => {
    const collapsed = localStorage.getItem("nexus_nav_sidebar_collapsed") === "true";
    const listCollapsed = localStorage.getItem("nexus_notes_list_collapsed") === "true";
    const timer = setTimeout(() => {
      setSidebarCollapsed(collapsed);
      setNotesListCollapsed(listCollapsed);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("nexus_nav_sidebar_collapsed", String(next));
      return next;
    });
  }, []);

  const toggleLeftWorkspace = useCallback(() => {
    const shouldCollapse = !sidebarCollapsed || !notesListCollapsed;
    setSidebarCollapsed(shouldCollapse);
    setNotesListCollapsed(shouldCollapse);
    localStorage.setItem("nexus_nav_sidebar_collapsed", String(shouldCollapse));
    localStorage.setItem("nexus_notes_list_collapsed", String(shouldCollapse));
  }, [sidebarCollapsed, notesListCollapsed]);

  // Monitor Alt+F & Ctrl+B global keydowns
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleLeftWorkspace();
      }
      if (e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setIsFocusMode((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleGlobalShortcuts);
    return () => window.removeEventListener("keydown", handleGlobalShortcuts);
  }, [toggleLeftWorkspace]);
  // Sync Focus Mode class with document root and body
  useEffect(() => {
    if (isFocusMode) {
      document.documentElement.classList.add("focus-mode-active");
      document.body.classList.add("focus-mode-active");
    } else {
      document.documentElement.classList.remove("focus-mode-active");
      document.body.classList.remove("focus-mode-active");
    }
    return () => {
      document.documentElement.classList.remove("focus-mode-active");
      document.body.classList.remove("focus-mode-active");
    };
  }, [isFocusMode]);
  // Dynamic greeting based on time of day
  useEffect(() => {
    const hours = new Date().getHours();
    let nextGreeting = "Good evening";
    if (hours < 12) nextGreeting = "Good morning";
    else if (hours < 17) nextGreeting = "Good afternoon";
    else if (hours < 22) nextGreeting = "Good evening";
    else nextGreeting = "Good night";

    const options: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" };
    const dateStr = new Date().toLocaleDateString("en-US", options).toUpperCase();

    const timer = setTimeout(() => {
      setGreeting(nextGreeting);
      setDateString(dateStr);
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Check if database is configured/connected
  useEffect(() => {
    fetch("/api/auth/get-session")
      .then(async (res) => {
        if (res.status === 503) {
          const body = await res.json().catch(() => ({}));
          const timer = setTimeout(() => {
            setConfigError(body.error || "Authentication/Database is not configured.");
          }, 0);
          return () => clearTimeout(timer);
        }
      })
      .catch((err: unknown) => {
        console.error("Auth check failed:", err instanceof Error ? err.message : "Unknown error");
      });
  }, []);

  // Fetch recent notes list, count, and streak data for the dashboard
  const fetchDashboardData = useCallback(async () => {
    try {
      const [notesRes, streakRes] = await Promise.all([
        fetch("/api/notes"),
        fetch("/api/streak")
      ]);

      if (notesRes.ok) {
        const data = await notesRes.json();
        if (Array.isArray(data)) {
          setNotesCount(data.length);
          setRecentNotes(data.slice(0, 3));
        }
      }

      if (streakRes.ok) {
        const streakData = await streakRes.json();
        setStreakCount(streakData.streak || 0);
        setHasUserActivity(Boolean(streakData.hasActivity));
      }
    } catch (err: unknown) {
      console.error("Failed to load dashboard notes data:", err instanceof Error ? err.message : "Unknown error");
    }
  }, []);

  useEffect(() => {
    if (session && !configError) {
      const timer = setTimeout(() => {
        fetchDashboardData();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [session, configError, fetchDashboardData, activeTab]); // Reload when switching back to dashboard

  // Protect page: Redirect based on session availability and approval status
  useEffect(() => {
    if (!isPending && !configError) {
      if (!session) {
        router.replace("/sign-in");
      } else {
        const user = session.user as unknown as { approvalStatus: string };
        const status = user.approvalStatus;
        if (status === "PENDING") {
          router.replace("/approval-pending");
        } else if (status === "REJECTED") {
          router.replace("/access-denied");
        } else if (status === "SUSPENDED") {
          router.replace("/account-suspended");
        }
      }
    }
  }, [session, isPending, configError, router]);

  // Loading state
  if (isPending) {
    return (
      <main className="auth-page" style={{ display: "grid", placeItems: "center" }}>
        <section className="auth-card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
          <div style={{ color: "var(--accent)" }}>
            <LoaderCircle className="spin" size={32} />
          </div>
          <p style={{ color: "var(--muted)", margin: 0, fontSize: "14px" }}>Loading your workspace...</p>
        </section>
      </main>
    );
  }

  // Database Connection / Configuration Error Screen
  if (configError) {
    return (
      <main className="auth-page" style={{ display: "grid", placeItems: "center" }}>
        <section className="auth-card" style={{ width: "min(100%, 500px)" }}>
          <div className="auth-brand"><span><BrainCircuit size={18} /></span>Nexus</div>
          <p className="eyebrow" style={{ color: "var(--accent)" }}>SETUP REQUIRED</p>
          <h1 style={{ fontSize: "22px", marginBottom: "12px" }}>Database Connection Required</h1>
          <p className="auth-subtitle" style={{ marginBottom: "20px" }}>
            To start using Nexus, you need to connect your PostgreSQL database and run the schema setup.
          </p>
          <div style={{ display: "grid", gap: "12px", background: "var(--bg)", border: "1px solid var(--border)", padding: "16px", borderRadius: "10px", fontSize: "13px", lineHeight: "1.5" }}>
            <p style={{ margin: 0, fontWeight: "bold" }}>Follow these steps to get started:</p>
            <ol style={{ margin: 0, paddingLeft: "20px", display: "grid", gap: "8px" }}>
              <li>Make sure you created a local <code>.env</code> file with <code>DATABASE_URL</code> and <code>BETTER_AUTH_SECRET</code> configured.</li>
              <li>Apply the database schema to initialize the tables:
                <pre style={{ background: "var(--surface)", border: "1px solid var(--border)", padding: "8px 12px", borderRadius: "6px", overflowX: "auto", marginTop: "6px", fontFamily: "monospace" }}>
                  npx prisma db push
                </pre>
              </li>
              <li>Restart the development server.</li>
            </ol>
          </div>
          <div style={{ marginTop: "24px" }}>
            <button className="auth-submit" onClick={() => window.location.reload()} style={{ width: "100%" }}>
              Retry Connection
            </button>
          </div>
        </section>
      </main>
    );
  }

  // Return empty page if not logged in (to prevent flashes during redirect)
  if (!session) {
    return null;
  }

  const userInitials = session.user.name ? session.user.name[0].toUpperCase() : "U";
  const firstName = session.user.name ? session.user.name.split(" ")[0] : "User";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarCollapsed ? "collapsed" : ""} ${menuOpen ? "sidebar-open" : ""}`} style={{ transition: "transform 0.2s ease, width 0.2s ease, padding 0.2s ease" }}>
        <div className="brand" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span className="brand-mark">N</span>
            <span>Nexus</span>
          </div>
          <button 
            onClick={toggleSidebar}
            className="icon-button sidebar-collapse-trigger-btn"
            style={{ padding: "4px", borderRadius: "6px", display: "grid", placeItems: "center", color: "var(--muted)", cursor: "pointer", border: 0, background: "transparent" }}
            title="Collapse Sidebar (Ctrl + B)"
          >
            <ChevronLeft size={16} />
          </button>
        </div>
        <div className="workspace-label">PERSONAL SPACE</div>
        <nav aria-label="Main navigation">
          {navItems.map(({ icon: Icon, label }) => (
            <a 
              className={`nav-link ${activeTab === label ? "nav-active" : ""}`} 
              href="#" 
              key={label} 
              onClick={(e) => {
                e.preventDefault();
                setActiveTab(label);
                setMenuOpen(false);
              }}
            >
              <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <Icon size={16} />
              </span>
              {label}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom" style={{ position: "relative" }}>
          {showProfileMenu && (
            <div
              style={{
                position: "absolute",
                bottom: "65px",
                left: "8px",
                right: "8px",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "10px",
                boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                padding: "8px",
                zIndex: 50,
                display: "flex",
                flexDirection: "column",
                gap: "4px"
              }}
            >
              <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)", marginBottom: "4px" }}>
                <p style={{ margin: 0, fontSize: "13px", fontWeight: "600", color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.user.name}</p>
                <p style={{ margin: "2px 0 0", fontSize: "11px", color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.user.email}</p>
              </div>
              <button
                onClick={async () => {
                  await authClient.signOut();
                  router.replace("/sign-in");
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  width: "100%",
                  background: "transparent",
                  border: 0,
                  borderRadius: "6px",
                  padding: "8px 12px",
                  fontSize: "13px",
                  color: "#ff5e5e",
                  textAlign: "left",
                  cursor: "pointer"
                }}
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          )}
          <a className="nav-link" href="#" onClick={(e) => { e.preventDefault(); alert("Settings are coming soon!"); }}>
            <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
              <Settings size={16} />
            </span>
            Settings
          </a>
          <div 
            className="profile" 
            style={{ cursor: "pointer" }} 
            onClick={() => setShowProfileMenu(!showProfileMenu)}
          >
            <div className="avatar">{userInitials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ display: "block", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{session.user.name}</strong>
              <small style={{ display: "block", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{session.user.email}</small>
            </div>
            <span className="more" style={{ pointerEvents: "none" }}><MoreHorizontal size={14} /></span>
          </div>
        </div>
      </aside>
      {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

      <main className={`main-content ${sidebarCollapsed ? "sidebar-collapsed" : ""}`} style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">☰</button>
          {sidebarCollapsed && (
            <button 
              onClick={toggleSidebar}
              className="icon-button"
              style={{ display: "grid", placeItems: "center", marginRight: "12px", color: "var(--muted)", cursor: "pointer", border: 0, background: "transparent" }}
              title="Expand Sidebar (Ctrl + B)"
            >
              <ChevronRight size={18} />
            </button>
          )}
          <div className="breadcrumb">Personal space <span>/</span> {activeTab}</div>
          <div className="header-actions">
            {activeTab === "Dashboard" ? (
              <>
                <button className="icon-button" aria-label="Search" onClick={() => setActiveTab("Notes")}>
                  <Search size={18} />
                </button>
                <ThemeToggle />
                <button className="new-note" onClick={() => setActiveTab("Notes")}>
                  <Plus size={16} style={{ display: "inline-block", marginRight: "6px", verticalAlign: "middle" }} />
                  <span>New note</span>
                </button>
              </>
            ) : (
              <ThemeToggle />
            )}
          </div>
        </header>

        <section 
          className="content-wrap" 
          style={{ 
            flex: 1, 
            overflowY: activeTab === "Notes" ? "hidden" : "auto", 
            padding: activeTab === "Notes" ? "0px" : "49px 42px",
            position: "relative"
          }}
        >
          
          {/* TAB 1: Dashboard View */}
          {activeTab === "Dashboard" && (
            (() => {
              // Internal helper to cleanly parse block editor JSON previews
              const getNotePreview = (contentStr: string) => {
                if (!contentStr) return "Empty note content...";
                try {
                  const parsed = JSON.parse(contentStr);
                  if (Array.isArray(parsed)) {
                    const text = parsed
                      .filter((b) => b.type === "text" || b.type === "h1" || b.type === "h2" || b.type === "h3" || b.type === "quote")
                      .map((b) => b.content)
                      .filter(Boolean)
                      .join(" ");
                    return text.substring(0, 110) + (text.length > 110 ? "..." : "");
                  }
                } catch {
                  // Fallback
                }
                return contentStr.substring(0, 110) + (contentStr.length > 110 ? "..." : "");
              };

              let streakTitle = "Start your first streak";
              let streakSubtitle = "Create or edit a note to begin";
              if (hasUserActivity && streakCount > 0) {
                streakTitle = streakCount === 1 ? "🔥 1 day streak" : `🔥 ${streakCount} day streaks`;
                streakSubtitle = "Keep the momentum going";
              } else if (hasUserActivity && streakCount === 0) {
                streakTitle = "Start your first streak";
                streakSubtitle = "Create or edit a note today";
              }

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "32px", animation: "fadeIn 0.2s ease" }}>
                  {/* Hero banner */}
                  <div className="hero" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "32px", borderRadius: "16px", background: "linear-gradient(135deg, var(--accent) 0%, #4f46e5 100%)", color: "white", boxShadow: "0 10px 30px rgba(111, 93, 246, 0.2)" }}>
                    <div>
                      <p className="eyebrow" style={{ fontSize: "11px", letterSpacing: "1.5px", textTransform: "uppercase", opacity: 0.85, margin: "0 0 8px" }}>{dateString}</p>
                      <h1 style={{ fontSize: "32px", fontWeight: "800", margin: "0 0 6px", letterSpacing: "-0.8px", color: "white" }}>{greeting}, {firstName}.</h1>
                      <p className="subtle" style={{ margin: 0, opacity: 0.9, fontSize: "14px", color: "rgba(255,255,255,0.9)" }}>Welcome back to your second brain. Make today count.</p>
                    </div>
                    <div className="streak" style={{ display: "flex", alignItems: "center", gap: "12px", background: "rgba(255, 255, 255, 0.15)", padding: "12px 20px", borderRadius: "12px", backdropFilter: "blur(4px)" }}>
                      <span style={{ fontSize: "24px" }}>🔥</span>
                      <div>
                        <strong style={{ display: "block", fontSize: "14px" }}>{streakTitle}</strong>
                        <small style={{ display: "block", fontSize: "11px", opacity: 0.8 }}>{streakSubtitle}</small>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div>
                    <h3 style={{ fontSize: "12px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "1.1px", color: "var(--muted)", margin: "0 0 16px" }}>Quick Actions</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
                      <button onClick={() => setActiveTab("Notes")} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "12px", cursor: "pointer", transition: "transform 0.15s ease, box-shadow 0.15s ease", textAlign: "left" }} className="dashboard-action-btn">
                        <span style={{ display: "grid", placeItems: "center", width: "32px", height: "32px", borderRadius: "8px", background: "var(--accent-soft)", color: "var(--accent)" }}><Plus size={16} /></span>
                        <div>
                          <strong style={{ display: "block", fontSize: "13px", color: "var(--ink)" }}>New Note</strong>
                          <span style={{ fontSize: "11px", color: "var(--muted)" }}>Start writing a document</span>
                        </div>
                      </button>
                      <button onClick={() => setActiveTab("Notes")} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "12px", cursor: "pointer", transition: "transform 0.15s ease, box-shadow 0.15s ease", textAlign: "left" }} className="dashboard-action-btn">
                        <span style={{ display: "grid", placeItems: "center", width: "32px", height: "32px", borderRadius: "8px", background: "#fff1e4", color: "#e8893d" }}><Activity size={16} /></span>
                        <div>
                          <strong style={{ display: "block", fontSize: "13px", color: "var(--ink)" }}>Sketch Drawing</strong>
                          <span style={{ fontSize: "11px", color: "var(--muted)" }}>Open vector canvas</span>
                        </div>
                      </button>
                      <button onClick={() => setActiveTab("Notes")} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "12px", cursor: "pointer", transition: "transform 0.15s ease, box-shadow 0.15s ease", textAlign: "left" }} className="dashboard-action-btn">
                        <span style={{ display: "grid", placeItems: "center", width: "32px", height: "32px", borderRadius: "8px", background: "#e8f0fe", color: "#4285f4" }}><Search size={16} /></span>
                        <div>
                          <strong style={{ display: "block", fontSize: "13px", color: "var(--ink)" }}>Search brain</strong>
                          <span style={{ fontSize: "11px", color: "var(--muted)" }}>Find notes instantly</span>
                        </div>
                      </button>
                      <button onClick={() => setActiveTab("Flashcards")} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "12px", cursor: "pointer", transition: "transform 0.15s ease, box-shadow 0.15s ease", textAlign: "left" }} className="dashboard-action-btn">
                        <span style={{ display: "grid", placeItems: "center", width: "32px", height: "32px", borderRadius: "8px", background: "#e4f7ef", color: "#34a878" }}><Layers size={16} /></span>
                        <div>
                          <strong style={{ display: "block", fontSize: "13px", color: "var(--ink)" }}>Review Cards</strong>
                          <span style={{ fontSize: "11px", color: "var(--muted)" }}>Test your knowledge</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Main grid columns */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "28px" }} className="dashboard-layout-main">
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "28px" }}>
                      
                      {/* Left: Continue off cards */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <h3 style={{ fontSize: "12px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "1.1px", color: "var(--muted)", margin: 0 }}>Continue where you left off</h3>
                          <a href="#" onClick={(e) => { e.preventDefault(); setActiveTab("Notes"); }} style={{ fontSize: "12px", color: "var(--accent)", fontWeight: "600" }}>View all →</a>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          {recentNotes.length === 0 ? (
                            <div style={{ padding: "40px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", textAlign: "center", color: "var(--muted)", fontSize: "13px" }}>
                              No notes found. Create a page to get started.
                            </div>
                          ) : (
                            recentNotes.map((note) => (
                              <div 
                                key={note.id} 
                                onClick={() => setActiveTab("Notes")}
                                style={{
                                  background: "var(--surface)",
                                  border: "1px solid var(--border)",
                                  borderRadius: "14px",
                                  padding: "20px",
                                  cursor: "pointer",
                                  transition: "all 0.15s ease",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "8px"
                                }}
                                className="dashboard-card-note"
                              >
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--accent)" }} />
                                  <strong style={{ fontSize: "14px", color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    {note.title || "Untitled Document"}
                                  </strong>
                                </div>
                                <p style={{ fontSize: "12px", color: "var(--muted)", margin: 0, lineHeight: "1.6" }}>
                                  {getNotePreview(note.content)}
                                </p>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", color: "var(--muted)", marginTop: "4px", borderTop: "1px solid var(--border)", paddingTop: "8px" }}>
                                  <span>Updated {new Date(note.updatedAt).toLocaleDateString()}</span>
                                  <span style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "4px", background: "var(--bg)", border: "1px solid var(--border)" }}>View Canvas</span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Right: Today's Focus & Review cards */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                        
                        {/* Focus Card */}
                        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                          <h4 style={{ fontSize: "12px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "1.1px", color: "var(--muted)", margin: 0, display: "flex", justifyContent: "space-between" }}>
                            <span>Today&apos;s Focus</span>
                            <span style={{ color: "var(--accent)" }}>◎</span>
                          </h4>
                          <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", background: "var(--bg)", padding: "12px", borderRadius: "8px" }}>
                            <input type="checkbox" defaultChecked={false} style={{ marginTop: "3px", accentColor: "var(--accent)" }} />
                            <div>
                              <strong style={{ fontSize: "13px", color: "var(--ink)" }}>Write Engineering Blueprint</strong>
                              <p style={{ margin: "2px 0 0", fontSize: "11px", color: "var(--muted)" }}>Finish block editor architecture design draft.</p>
                            </div>
                          </div>
                        </div>

                        {/* Flashcards Panel */}
                        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                          <h4 style={{ fontSize: "12px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "1.1px", color: "var(--muted)", margin: 0 }}>Review Due</h4>
                          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                            <div style={{ display: "grid", placeItems: "center", width: "42px", height: "42px", borderRadius: "50%", background: "var(--accent-soft)", color: "var(--accent)", fontSize: "18px", fontWeight: "bold" }}>
                              36
                            </div>
                            <div>
                              <strong style={{ display: "block", fontSize: "13px", color: "var(--ink)" }}>Spaced Repetition</strong>
                              <span style={{ fontSize: "11px", color: "var(--muted)" }}>10 min session ready to review</span>
                            </div>
                          </div>
                          <button onClick={() => setActiveTab("Flashcards")} style={{ width: "100%", border: 0, background: "var(--accent)", color: "white", padding: "10px", borderRadius: "8px", fontWeight: "600", fontSize: "12px", cursor: "pointer", transition: "opacity 0.15s ease" }} className="wide-action">
                            Start Review
                          </button>
                        </div>

                        {/* Motivational Quote */}
                        <article className="panel quote" style={{ padding: "18px 20px", margin: 0 }}>
                          <p style={{ fontStyle: "italic", margin: "0 0 6px", fontSize: "13.5px", color: "var(--ink)", lineBreak: "normal" }}>“The mind is for having ideas, not holding them.”</p>
                          <span style={{ fontSize: "11px", color: "var(--muted)" }}>— David Allen</span>
                        </article>

                      </div>

                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div>
                    <h3 style={{ fontSize: "12px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "1.1px", color: "var(--muted)", margin: "0 0 16px" }}>Knowledge Stats</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "20px" }}>
                      <div style={{ padding: "20px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", display: "flex", gap: "14px", alignItems: "center" }}>
                        <span style={{ display: "grid", placeItems: "center", width: "40px", height: "40px", borderRadius: "10px", background: "var(--accent-soft)", color: "var(--accent)" }}><FileText size={18} /></span>
                        <div>
                          <strong style={{ fontSize: "18px", display: "block", color: "var(--ink)" }}>{notesCount}</strong>
                          <span style={{ fontSize: "12px", color: "var(--muted)" }}>Notes Created</span>
                        </div>
                      </div>
                      <div style={{ padding: "20px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", display: "flex", gap: "14px", alignItems: "center" }}>
                        <span style={{ display: "grid", placeItems: "center", width: "40px", height: "40px", borderRadius: "10px", background: "#fff1e4", color: "#e8893d" }}><CheckSquare size={18} /></span>
                        <div>
                          <strong style={{ fontSize: "18px", display: "block", color: "var(--ink)" }}>7</strong>
                          <span style={{ fontSize: "12px", color: "var(--muted)" }}>Tasks Remaining</span>
                        </div>
                      </div>
                      <div style={{ padding: "20px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", display: "flex", gap: "14px", alignItems: "center" }}>
                        <span style={{ display: "grid", placeItems: "center", width: "40px", height: "40px", borderRadius: "10px", background: "#e8f0fe", color: "#4285f4" }}><BrainCircuit size={18} /></span>
                        <div>
                          <strong style={{ fontSize: "18px", display: "block", color: "var(--ink)" }}>14</strong>
                          <span style={{ fontSize: "12px", color: "var(--muted)" }}>Saved Drawings</span>
                        </div>
                      </div>
                      <div style={{ padding: "20px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", display: "flex", gap: "14px", alignItems: "center" }}>
                        <span style={{ display: "grid", placeItems: "center", width: "40px", height: "40px", borderRadius: "10px", background: "#e4f7ef", color: "#34a878" }}><Sparkles size={18} /></span>
                        <div>
                          <strong style={{ fontSize: "18px", display: "block", color: "var(--ink)" }}>4.2 hrs</strong>
                          <span style={{ fontSize: "12px", color: "var(--muted)" }}>Study Session Time</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()
          )}

          {/* TAB 2: Notes Workspace View */}
          {activeTab === "Notes" && (
            <NotesWorkspace 
              isFocusMode={isFocusMode} 
              setIsFocusMode={setIsFocusMode} 
              notesListCollapsed={notesListCollapsed}
              setNotesListCollapsed={setNotesListCollapsed}
            />
          )}

          {/* OTHER TABS: Coming Soon Placeholders */}
          {activeTab !== "Dashboard" && activeTab !== "Notes" && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "400px", textAlign: "center" }}>
              <Sparkles size={40} style={{ color: "var(--accent)", marginBottom: "16px", opacity: 0.8 }} />
              <h2 style={{ fontSize: "20px", fontWeight: 700, margin: "0 0 8px" }}>{activeTab} is coming soon</h2>
              <p style={{ color: "var(--muted)", fontSize: "14px", maxWidth: "400px", margin: 0, lineHeight: 1.5 }}>
                We are currently building the core architecture. The {activeTab} workspace will be delivered in an upcoming milestone.
              </p>
            </div>
          )}

        </section>
      </main>
    </div>
  );
}
