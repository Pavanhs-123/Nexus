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
  MoreHorizontal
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
  
  // Navigation & view states
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [notesCount, setNotesCount] = useState(0);
  const [recentNotes, setRecentNotes] = useState<DashboardNote[]>([]);

  const { data: session, isPending } = authClient.useSession();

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

  // Fetch recent notes list & count for the dashboard
  const fetchDashboardData = useCallback(async () => {
    try {
      const res = await fetch("/api/notes");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setNotesCount(data.length);
          setRecentNotes(data.slice(0, 3));
        }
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

  // Protect page: Redirect to sign-in if not logged in
  useEffect(() => {
    if (!isPending && !session && !configError) {
      router.replace("/sign-in");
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
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><span className="brand-mark">N</span><span>Nexus</span></div>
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

      <main className="main-content" style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">☰</button>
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

        <section className="content-wrap" style={{ flex: 1, overflowY: "auto", padding: activeTab === "Notes" ? "20px" : "49px 42px" }}>
          
          {/* TAB 1: Dashboard View */}
          {activeTab === "Dashboard" && (
            <>
              <div className="hero">
                <div>
                  <p className="eyebrow">{dateString}</p>
                  <h1>{greeting}, {firstName}.</h1>
                  <p className="subtle">A calm space for your ideas, learning, and work.</p>
                </div>
                <div className="streak">
                  <span>✦</span>
                  <div>
                    <strong>12 day streak</strong>
                    <small>Keep the momentum going</small>
                  </div>
                </div>
              </div>

              <div className="stats-grid">
                <article className="stat-card" onClick={() => setActiveTab("Notes")} style={{ cursor: "pointer" }}>
                  <span className="stat-icon violet"><Sparkles size={18} /></span>
                  <div>
                    <strong>{notesCount}</strong>
                    <p>Notes created</p>
                    <small>Total in brain</small>
                  </div>
                </article>
                <article className="stat-card" onClick={() => setActiveTab("Tasks")} style={{ cursor: "pointer" }}>
                  <span className="stat-icon orange"><CheckSquare size={18} /></span>
                  <div>
                    <strong>7</strong>
                    <p>Tasks remaining</p>
                    <small>2 due today</small>
                  </div>
                </article>
                <article className="stat-card" onClick={() => setActiveTab("Flashcards")} style={{ cursor: "pointer" }}>
                  <span className="stat-icon green"><Layers size={18} /></span>
                  <div>
                    <strong>36</strong>
                    <p>Cards to review</p>
                    <small>10 min session</small>
                  </div>
                </article>
              </div>

              <div className="dashboard-grid">
                <section className="panel recent-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Recent notes</h2>
                      <p>Pick up where you left off</p>
                    </div>
                    <a href="#" onClick={(e) => { e.preventDefault(); setActiveTab("Notes"); }}>View all →</a>
                  </div>
                  <div className="notes-list">
                    {recentNotes.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "30px 10px", color: "var(--muted)", fontSize: "13px" }}>
                        No notes created yet. Click below to start!
                      </div>
                    ) : (
                      recentNotes.map((note) => (
                        <article 
                          className="note-row" 
                          key={note.id} 
                          onClick={() => setActiveTab("Notes")} 
                          style={{ cursor: "pointer" }}
                        >
                          <span className="note-dot" style={{ backgroundColor: "var(--accent)" }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <h3 style={{ textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{note.title || "Untitled Note"}</h3>
                            <p>Updated {new Date(note.updatedAt).toLocaleDateString()}</p>
                          </div>
                          <button aria-label={`More actions for ${note.title}`}><MoreHorizontal size={14} /></button>
                        </article>
                      ))
                    )}
                  </div>
                  <button className="wide-action" onClick={() => setActiveTab("Notes")}>+ Create a new note</button>
                </section>
                
                <section className="right-column">
                  <article className="panel focus-card">
                    <div className="panel-heading">
                      <div>
                        <h2>Today&apos;s focus</h2>
                        <p>One thing at a time</p>
                      </div>
                      <span className="focus-icon">◎</span>
                    </div>
                    <div className="focus-empty">
                      <span style={{ display: "inline-flex", justifyContent: "center", marginBottom: "8px" }}><Sparkles size={20} /></span>
                      <h3>What matters most today?</h3>
                      <p>Create a focused task to get started.</p>
                      <button onClick={() => setActiveTab("Tasks")}>Set a focus</button>
                    </div>
                  </article>
                  <article className="panel quote">
                    <p>“The mind is for having ideas, not holding them.”</p>
                    <span>— David Allen</span>
                  </article>
                </section>
              </div>
            </>
          )}

          {/* TAB 2: Notes Workspace View */}
          {activeTab === "Notes" && <NotesWorkspace />}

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
