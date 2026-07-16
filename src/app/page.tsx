"use client";

import { useEffect, useState } from "react";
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

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard" },
  { icon: FileText, label: "Notes" },
  { icon: BrainCircuit, label: "Knowledge" },
  { icon: Library, label: "Library" },
  { icon: CheckSquare, label: "Tasks" },
  { icon: Layers, label: "Flashcards" },
];

const notes = [
  ["Designing a better learning system", "Today", "#7c6cff"],
  ["Ideas for the next chapter", "Yesterday", "#ffab5b"],
  ["Books worth returning to", "Jul 12", "#5abf96"],
];

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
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

  const { data: session, isPending } = authClient.useSession();

  // Dynamic greeting based on time of day
  useEffect(() => {
    const hours = new Date().getHours();
    if (hours < 12) setGreeting("Good morning");
    else if (hours < 17) setGreeting("Good afternoon");
    else if (hours < 22) setGreeting("Good evening");
    else setGreeting("Good night");

    const options: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" };
    setDateString(new Date().toLocaleDateString("en-US", options).toUpperCase());
  }, []);

  // Check if database is configured/connected
  useEffect(() => {
    fetch("/api/auth/get-session")
      .then(async (res) => {
        if (res.status === 503) {
          const body = await res.json().catch(() => ({}));
          setConfigError(body.error || "Authentication/Database is not configured.");
        }
      })
      .catch((err) => {
        console.error("Auth check failed:", err);
      });
  }, []);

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
          {navItems.map(({ icon: Icon, label }, index) => (
            <a className={`nav-link ${index === 0 ? "nav-active" : ""}`} href="#" key={label} onClick={() => setMenuOpen(false)}>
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
          <a className="nav-link" href="#">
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

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">☰</button>
          <div className="breadcrumb">Personal space <span>/</span> Dashboard</div>
          <div className="header-actions">
            <button className="icon-button" aria-label="Search">
              <Search size={18} />
            </button>
            <ThemeToggle />
            <button className="new-note">
              <Plus size={16} style={{ display: "inline-block", marginRight: "6px", verticalAlign: "middle" }} />
              <span>New note</span>
            </button>
          </div>
        </header>

        <section className="content-wrap">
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
            <article className="stat-card">
              <span className="stat-icon violet"><Sparkles size={18} /></span>
              <div>
                <strong>24</strong>
                <p>Notes created</p>
                <small>+4 this week</small>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon orange"><CheckSquare size={18} /></span>
              <div>
                <strong>7</strong>
                <p>Tasks remaining</p>
                <small>2 due today</small>
              </div>
            </article>
            <article className="stat-card">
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
                <a href="#">View all →</a>
              </div>
              <div className="notes-list">
                {notes.map(([title, date, color]) => (
                  <article className="note-row" key={title}>
                    <span className="note-dot" style={{ backgroundColor: color }} />
                    <div>
                      <h3>{title}</h3>
                      <p>Updated {date}</p>
                    </div>
                    <button aria-label={`More actions for ${title}`}><MoreHorizontal size={14} /></button>
                  </article>
                ))}
              </div>
              <button className="wide-action">+ Create a new note</button>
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
                  <button>Set a focus</button>
                </div>
              </article>
              <article className="panel quote">
                <p>“The mind is for having ideas, not holding them.”</p>
                <span>— David Allen</span>
              </article>
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}
