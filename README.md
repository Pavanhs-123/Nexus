# Nexus

A modern, distraction-free block note-taking workspace built for clarity and speed.

Nexus is a personal knowledge application that brings structured document writing, vector sketching, and workspace organization together into a fluid, minimalist interface. Designed with performance and aesthetics in mind, it provides a quiet environment for writing notes, drafting ideas, and managing tasks.

---

## What is Nexus?

Nexus is a premium note-taking application focused on simplicity, productivity, and user experience. 

Traditional note tools often force a choice between rigid page structures and cluttered formatting bars. Nexus bridges this gap by offering a block-based editor that feels weightless. Every paragraph, heading, list, code block, or canvas element is a modular block that adapts seamlessly to your workflow.

Nexus was created to solve workspace friction: fast startup, instant search, zero formatting distraction, and clean data persistence.

---

## Why Nexus?

The core design philosophy behind Nexus rests on five pillars:

* **Simple**: Zero setup required to start writing. Everything feels natural and intuitive.
* **Distraction-Free**: Clean typography and a dedicated Focus Mode keep your attention on your thoughts.
* **Modern**: Built using state-of-the-art web technology, sleek dark/light aesthetics, and fluid micro-interactions.
* **Keyboard-Friendly**: Complete control through intuitive hotkeys and slash commands without leaving your keyboard.
* **Powerful without Complexity**: Advanced features like vector drawing and interactive tables exist when you need them, without overwhelming your daily writing.

---

## Current Features

### ✍️ Writing
* **Rich Text Blocks**: Paragraphs with auto-resizing layout to display content cleanly.
* **Headings**: H1, H2, and H3 section headers with automatic page title inference.
* **Lists & Checklists**: Bulleted lists, numbered lists, and interactive todo items.
* **Quotes & Code**: Stylized blockquotes and syntax-ready code blocks.

### ⚡ Productivity
* **Slash Menu**: Type `/` inside any text block to transform or insert new block types.
* **Focus Mode**: Press `Alt + F` to hide sidebars and interface controls for pure writing focus.
* **Autosave**: Real-time debounced background saving to keep your notes persisted.
* **Keyboard Shortcuts**: Hotkeys for sidebar toggling, focus mode, and search.
* **Document Search**: Press `Ctrl + F` to trigger live document search with term highlighting.

### 🎨 Rich Content
* **Interactive Tables**: Grid tables with dynamic row and column additions.
* **Image Support**: Inline image uploads, clipboard pasting, drag-and-drop, and lightbox preview.
* **Drawing Board**: Embedded vector canvas modal to draw freehand diagrams and shapes.

### 🗂️ Workspace & Organization
* **Folders & Tags**: Organize notes into hierarchical folders and filter by custom tags.
* **Favorites & Pinned**: Pin critical notes to top navigation or mark favorites for quick access.
* **Trash & Recovery**: Safe trash management to restore or permanently delete notes.
* **Responsive Layout**: Resizable sidebar, collapsible document tree, and dark/light mode theme support.

---

## Screenshots

![Dashboard](docs/images/dashboard.png)

![Editor Workspace](docs/images/editor.png)

![Slash Command Menu](docs/images/slash-menu.png)

![Vector Drawing Board](docs/images/drawing-board.png)

---

## Tech Stack

* **Framework**: [Next.js 16](https://nextjs.org/) (App Router & Turbopack)
* **Frontend Library**: [React 19](https://react.dev/)
* **Styling**: [TailwindCSS v4](https://tailwindcss.com/) & Vanilla CSS design tokens
* **Icons**: [Lucide React](https://lucide.dev/)
* **Database**: PostgreSQL
* **ORM**: [Prisma 7](https://www.prisma.io/)
* **Authentication**: [Better Auth](https://www.better-auth.com/) with Prisma adapter

---

## Installation

Follow these steps to set up Nexus locally on your machine.

### Prerequisites

* Node.js (v20 or higher)
* npm or pnpm
* A PostgreSQL database instance (local PostgreSQL, Supabase, or Neon)

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/nexus.git
   cd nexus
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

4. **Update database and auth credentials in `.env`**
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/nexus?schema=public"
   BETTER_AUTH_SECRET="your-generated-secret-key"
   BETTER_AUTH_URL="http://localhost:3000"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```

5. **Push database schema**
   Apply the Prisma schema to your PostgreSQL database:
   ```bash
   npx prisma db push
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

7. **Access the application**
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | The PostgreSQL database connection string (including host, user, password, and port). |
| `BETTER_AUTH_SECRET` | Secret key used by Better Auth for signing session tokens. Generate with `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | Base URL of the application used by Better Auth for authentication callbacks. |
| `NEXT_PUBLIC_APP_URL` | Public-facing URL of the web application. |

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `/` | Open the Slash Menu to insert blocks (Paragraph, H1-H3, Todo, Quote, Code, Table, Image, Drawing) |
| `Ctrl + F` / `Cmd + F` | Open in-document search overlay with highlight matching |
| `Ctrl + B` / `Cmd + B` | Toggle left sidebar & note list panel collapse |
| `Alt + F` | Toggle Focus Mode (distraction-free writing) |
| `Enter` | Create a new block below current position |
| `Backspace` | Merge block with previous block (when cursor is at line start) |
| `Arrow Up` / `Arrow Down` | Navigate cursor between text blocks |
| `Esc` | Close active popups, Slash Menu, or Document Search |

---

## Roadmap

### Version 0.1 — Core Foundation & Block Editor (Current Release)
- [x] Notion-style block editor architecture
- [x] Folder organization, tagging, pinned notes, and trash lifecycle
- [x] Vector canvas drawing modal
- [x] Focus mode & document search overlay
- [x] PostgreSQL & Prisma durable persistence with Better Auth

### Version 0.2 — Editor Polish & Refinement
- [ ] Drag-and-drop block reordering
- [ ] Export notes to Markdown, PDF, and HTML
- [ ] Expanded table features (cell formatting & column sorting)
- [ ] Offline local caching with background synchronization

### Version 0.3 — Intelligent Workspace (AI Integration)
- [ ] Inline AI writing assistant (summarize, rephrase, expand)
- [ ] Automated note tagging and title suggestions
- [ ] Smart search with semantic embeddings

### Version 1.0 — Long-Term Vision
- [ ] Interactive graph view for interconnected notes
- [ ] Multi-user collaborative workspace editing
- [ ] Custom plugin and extension system

---

## Contributing

Contributions are welcome and appreciated! Whether you are fixing bugs, suggesting new features, or improving documentation, here is how you can help:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Commit your changes** (`git commit -m "feat: add amazing feature"`)
4. **Push to your branch** (`git push origin feature/amazing-feature`)
5. **Open a Pull Request**

Please make sure your code passes linting (`npm run lint`) and builds successfully (`npm run build`) before submitting a pull request.

---

## Bug Reports

If you discover a bug or unexpected behavior:

1. Check existing GitHub Issues to see if it has already been reported.
2. Open a new Bug Report issue with:
   - Clear title and summary.
   - Steps to reproduce the bug.
   - Expected behavior vs actual behavior.
   - Environment details (OS, Node version, Browser).

---

## License

Distributed under the MIT License. See `LICENSE` for more information.

---

## A Note From The Developer

Nexus started as a personal project out of a desire for a note workspace that feels calm, fast, and thoughtful. Many existing note tools either get weighed down by feature clutter or lack the visual aesthetic needed for creative thinking.

Nexus was built to put the joy back into writing and organizing ideas. Thank you for exploring the project, and I hope it helps you stay focused and productive!
