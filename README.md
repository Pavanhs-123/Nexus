# Nexus

> Powerful enough for professionals. Simple enough for everyone.

Nexus is a premium note-taking application designed for students, developers, researchers, creators, and lifelong learners. It brings structured document writing, vector sketching, and workspace organization together into a fluid, minimalist interface built for clarity and speed.

---

## 🚧 Project Status

| Property | Status |
|---|---|
| **Current Version** | `v0.1.0 Beta` |
| **Status** | ✅ Actively Developed |
| **Current Focus** | Editor Polish & User Feedback |

---

## ✨ Highlights

* ✨ **Rich Block Editor**: Modular paragraph, heading, list, quote, and code blocks
* ⚡ **Slash Commands**: Instant block transformation and insertion by typing `/`
* 🎨 **Drawing Board**: Embedded vector canvas for freehand sketches and diagrams
* 🔍 **Document Search**: Real-time term matching with visual highlight navigation (`Ctrl + F`)
* 🎯 **Focus Mode**: Distraction-free writing view hiding UI chrome (`Alt + F`)
* ⌨️ **Keyboard-First Workflow**: Seamless hotkeys for sidebar toggling, search, and navigation
* 💾 **Autosave**: Real-time debounced background persistence
* 🗂️ **Folder Organization**: Categorize notes into nested folders and custom tags
* 📌 **Pinned & Favorites**: Quick access to essential notes in navigation

---

## What is Nexus?

Nexus is built for anyone who needs a clean, reliable space to capture thoughts, structure knowledge, and refine ideas without getting bogged down by cluttered menus.

Many note-taking apps force users to choose between barebones markdown editors and bloated productivity software. Nexus was created to eliminate this friction. It provides a weightless block editor where every block—from plain text to interactive tables and vector diagrams—adapts smoothly as you write.

Whether you are drafting technical documentation, taking lecture notes, sketching out system architecture, or organizing daily tasks, Nexus keeps you in the flow.

---

## Why Nexus?

The design philosophy behind Nexus centers on five core principles:

* **Simple**: Zero configuration needed to begin writing immediately.
* **Distraction-Free**: Clean typography and Focus Mode eliminate visual clutter.
* **Modern**: Built with modern web technologies, smooth dark/light themes, and subtle micro-animations.
* **Keyboard-Friendly**: Complete navigation and editing control without reaching for the mouse.
* **Powerful without Complexity**: Advanced tools like vector drawing and interactive tables stay out of your way until you need them.

---

## Vision

Nexus is not trying to become another overly complicated productivity suite. 

Our goal is to create a premium note-taking experience that feels simple, fast, elegant, and genuinely enjoyable to use. Every future feature added to Nexus will be carefully evaluated to ensure it enhances the core writing experience rather than distracting from it.

---

## Current Features

### ✍️ Writing
* **Rich Text Blocks**: Paragraph blocks with automatic height auto-resizing.
* **Headings**: H1, H2, and H3 section headers with automatic page title inference.
* **Lists & Checklists**: Bulleted lists, numbered lists, and interactive todo check items.
* **Quotes & Code**: Stylized blockquotes and monospace code blocks.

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

![Focus Mode](docs/images/focus-mode.png)

![Vector Drawing Board](docs/images/drawing-board.png)

![Document Search](docs/images/document-search.png)

![Sidebar Collapse](docs/images/sidebar-collapse.png)

---

## Tech Stack

| Category | Technology |
|---|---|
| **Framework** | [Next.js 16](https://nextjs.org/) (App Router & Turbopack), [React 19](https://react.dev/) |
| **Styling & UI** | [TailwindCSS v4](https://tailwindcss.com/), Vanilla CSS design tokens, [Lucide React](https://lucide.dev/) |
| **Database & ORM** | PostgreSQL, [Prisma 7](https://www.prisma.io/) |
| **Authentication** | [Better Auth](https://www.better-auth.com/) (with Prisma adapter) |

---

## Project Structure

```text
nexus/
├── prisma/               # Database schema and migration configuration
│   └── schema.prisma     # Prisma models (User, Session, Account, Note)
├── public/               # Static assets and favicons
├── src/                  # Application source code
│   ├── app/              # Next.js App Router pages and API routes
│   │   ├── (auth)/       # Authentication pages (sign-in, sign-up)
│   │   ├── api/          # REST API endpoints (/api/notes, /api/auth)
│   │   ├── globals.css   # Core CSS tokens, dark/light theme styles
│   │   └── page.tsx      # Main application workspace shell
│   └── components/       # React UI components
│       ├── drawing-canvas.tsx   # Vector canvas modal component
│       └── notes-workspace.tsx  # Main block editor workspace component
├── docs/                 # Documentation assets and screenshots
└── package.json          # Project dependencies and scripts
```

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
   git clone https://github.com/Pavanhs-123/Nexus.git
   cd Nexus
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

5. **Run database migrations**
   Deploys migrations to sync your database with the codebase schema:
   ```bash
   npm run migrate:deploy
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

## Database Migrations Workflow

Nexus uses a production-ready Prisma migrations workflow to track schema changes over time.

### Why Migrations instead of `db push`?
- **Schema History**: Every change to the database is recorded in version-controlled SQL files under `prisma/migrations/`.
- **Safe Production Deployments**: Production databases cannot be safely modified using `db push` as it can lead to accidental data loss or destructive table drops. `prisma migrate deploy` executes changes safely and predictably.
- **Auditability & Drift Control**: Changes are systematically applied via migration scripts that can be audited, reviewed, and rolled back if needed.

### Development Workflow
When making changes to the database schema (`prisma/schema.prisma`):
1. **Modify Schema**: Edit fields or models in `prisma/schema.prisma`.
2. **Generate Migration**: Run the command:
   ```bash
   npm run migrate:dev
   ```
   This will prompt for a name, generate the SQL script under `prisma/migrations/`, and apply it to your development database.
3. **Commit Code**: Commit both `prisma/schema.prisma` and the newly generated folder under `prisma/migrations/` to version control.

### Production Workflow
During production deployment (e.g., Vercel):
1. **Build Container**:
   - Vercel runs `npm run build` which triggers `prisma generate` to build TypeScript types for the database client.
2. **Deployment execution**:
   - Before or upon starting the application server, execute the migrations:
   ```bash
   npm run migrate:deploy
   ```
   This deploys all pending version-controlled migrations safely to the production database without data loss.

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

### Version 0.1 — Core Foundation & Block Editor (Current Version)
- [x] Notion-style block editor architecture
- [x] Folder organization, tagging, pinned notes, and trash lifecycle
- [x] Vector canvas drawing modal
- [x] Focus mode & document search overlay
- [x] PostgreSQL & Prisma durable persistence with Better Auth

### Version 0.2 — Editor Polish & Refinement (Planned)
- [ ] Drag-and-drop block reordering
- [ ] Export notes to Markdown, PDF, and HTML
- [ ] Expanded table features (cell formatting & column sorting)
- [ ] Offline local caching with background synchronization

### Version 0.3 — Intelligent Workspace (Planned)
- [ ] Inline AI writing assistant (summarize, rephrase, expand)
- [ ] Automated note tagging and title suggestions
- [ ] Smart search with semantic embeddings

### Version 1.0 — Long-Term Vision (Future)
- [ ] Interactive graph view for interconnected notes
- [ ] Multi-user collaborative workspace editing
- [ ] Custom plugin and extension system

---

## Future Features

Planned enhancements aligned with our project vision:

- [ ] Infinite Canvas Mode
- [ ] AI Writing Assistant
- [ ] Flashcard Generation & Review
- [ ] PDF & Markdown Export
- [ ] Advanced Table Formatting & Sorting
- [ ] Local Offline Support & Sync
- [ ] Interactive Knowledge Graph View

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

Nexus began as a personal project out of a desire to build a note-taking application that prioritizes writing experience, speed, and thoughtful design. Many tools on the market today either feel cluttered with complex menus or lack the visual aesthetic needed for creative work.

Nexus was created to put the joy back into capturing thoughts and organizing ideas. Thank you for checking out the project, and I hope Nexus helps you stay focused and productive!
