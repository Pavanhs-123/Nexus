"use client";

import { useEffect, useState } from "react";

const navItems = [
  ["⌂", "Dashboard"],
  ["✦", "Notes"],
  ["⌘", "Knowledge"],
  ["▣", "Library"],
  ["✓", "Tasks"],
  ["◫", "Flashcards"],
];

const notes = [
  ["Designing a better learning system", "Today", "#7c6cff"],
  ["Ideas for the next chapter", "Yesterday", "#ffab5b"],
  ["Books worth returning to", "Jul 12", "#5abf96"],
];

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const isDark = localStorage.theme === "dark" || (!localStorage.theme && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.theme = next ? "dark" : "light";
    document.documentElement.classList.toggle("dark", next);
  }

  return <button className="icon-button" onClick={toggleTheme} aria-label="Toggle color theme">{dark ? "☀" : "☾"}</button>;
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><span className="brand-mark">N</span><span>Nexus</span></div>
        <div className="workspace-label">PERSONAL SPACE</div>
        <nav aria-label="Main navigation">
          {navItems.map(([icon, label], index) => (
            <a className={`nav-link ${index === 0 ? "nav-active" : ""}`} href="#" key={label} onClick={() => setMenuOpen(false)}>
              <span aria-hidden="true">{icon}</span>{label}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a className="nav-link" href="#"><span>⚙</span>Settings</a>
          <div className="profile"><div className="avatar">P</div><div><strong>Pavan</strong><small>Personal workspace</small></div><span className="more">•••</span></div>
        </div>
      </aside>
      {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">☰</button>
          <div className="breadcrumb">Personal space <span>/</span> Dashboard</div>
          <div className="header-actions"><button className="icon-button" aria-label="Search">⌕</button><ThemeToggle /><button className="new-note">+ <span>New note</span></button></div>
        </header>

        <section className="content-wrap">
          <div className="hero"><div><p className="eyebrow">THURSDAY, JULY 16</p><h1>Good evening, Pavan.</h1><p className="subtle">A calm space for your ideas, learning, and work.</p></div><div className="streak"><span>✦</span><div><strong>12 day streak</strong><small>Keep the momentum going</small></div></div></div>

          <div className="stats-grid">
            <article className="stat-card"><span className="stat-icon violet">✦</span><div><strong>24</strong><p>Notes created</p><small>+4 this week</small></div></article>
            <article className="stat-card"><span className="stat-icon orange">✓</span><div><strong>7</strong><p>Tasks remaining</p><small>2 due today</small></div></article>
            <article className="stat-card"><span className="stat-icon green">◫</span><div><strong>36</strong><p>Cards to review</p><small>10 min session</small></div></article>
          </div>

          <div className="dashboard-grid">
            <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent notes</h2><p>Pick up where you left off</p></div><a href="#">View all →</a></div><div className="notes-list">{notes.map(([title, date, color]) => <article className="note-row" key={title}><span className="note-dot" style={{ backgroundColor: color }} /><div><h3>{title}</h3><p>Updated {date}</p></div><button aria-label={`More actions for ${title}`}>•••</button></article>)}</div><button className="wide-action">+ Create a new note</button></section>
            <section className="right-column"><article className="panel focus-card"><div className="panel-heading"><div><h2>Today&apos;s focus</h2><p>One thing at a time</p></div><span className="focus-icon">◎</span></div><div className="focus-empty"><span>✦</span><h3>What matters most today?</h3><p>Create a focused task to get started.</p><button>Set a focus</button></div></article><article className="panel quote"><p>“The mind is for having ideas, not holding them.”</p><span>— David Allen</span></article></section>
          </div>
        </section>
      </main>
    </div>
  );
}
