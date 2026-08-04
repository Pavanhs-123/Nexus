# Nexus Project — Engineering Log & Architecture History

This document serves as the canonical engineering log and architectural record for Nexus. It outlines the project's evolution, design systems, architectural decisions, and chronological development history.

---

## 🗺️ Engineering Timeline

```text
Project Started
      ↓
Authentication (Better Auth Integration)
      ↓
Database (Supabase PostgreSQL Migration)
      ↓
Basic Notes (Notes CRUD MVP)
      ↓
Block Editor (Notion-Inspired Blocks)
      ↓
Slash Commands (Inline Command Palette)
      ↓
Tables (Interactive Contextual Tables)
      ↓
Drawing Canvas (Vector Paint Studio)
      ↓
Sidebar Redesign (Resizable Panels & Focus Mode)
      ↓
Dashboard Redesign (Stats & Activity Tracking)
      ↓
Activity Tracking (Database-Backed Streak Verification)
      ↓
Authentication Regression Fix (BUG-025 Auth CSS Restoration)
      ↓
Title Architecture Refactor (BUG-026 Decoupled Title Source of Truth)
```

---

## 🏛️ Core Architectural Decisions

### 1. Independent Panel Layout Architecture
* **Context**: The user interface has three main components: navigation sidebar, the list of notes, and the active editor/workspace.
* **Old Approach Rejected**: A simple responsive grid setup that changed flex directions. It was rejected because it didn't allow users to focus on writing, panels couldn't be resized, and hiding sections created layout reflows and input focus loss.
* **New Approach Selected**: A layout split into modular, independent panel architectures. The sidebar is resizable using browser layout hooks and mouse trackers, and the panel can be collapsed or put in "Focus Mode" which maximizes the text area container.
* **Scalability**: Allows adding panels (such as whiteboards, collaborative side-chats, or document outline cards) in the future without rebuilding the core page container.

### 2. Better Auth + Prisma Architecture
* **Context**: A secure, modern credentials and session login flow was required.
* **Old Approach Rejected**: NextAuth/Auth.js was considered but rejected due to complex setup boilerplate, frequent configuration changes in App Router, and poor default handling of client-side react hook updates for session status.
* **New Approach Selected**: Better Auth coupled with Prisma Adapter. It offers typescript-first schemas, built-in REST endpoint routers, and high-performance hook wrappers (`authClient.useSession()`) that resolve loading states instantly.
* **Scalability**: Standardizes table schemas (`User`, `Session`, `Account`) making it simple to add OAuth providers (Google, GitHub) or multi-factor authentication.

### 3. Supabase Database & Connection Strategy
* **Context**: Connection management in a Serverless/Edge framework environment.
* **Old Approach Rejected**: A single connection URL. Serverless runtimes spin up multiple API routes, depleting Postgres connection limits quickly under load.
* **New Approach Selected**: Split-pool configuration:
  1. Transaction Mode Pooler (`DATABASE_URL`, Port 6543) via PgBouncer for general application queries.
  2. Session Mode Pooler (`DIRECT_URL`, Port 5432) for migrations, schema pushes, and heavy administrative DDL scripts.
* **Scalability**: Ensures the application does not crash under high concurrent user load from serverless function invocations.

### 4. Base64 Drawing & Image Storage Strategy
* **Context**: Storing binary media assets (uploaded images, canvas draw paths).
* **Old Approach Rejected**: Direct Supabase Storage bucket integration. It was rejected because of cold starts, credentials overhead, synchronization latency, and potential broken references when notes were moved or duplicated.
* **New Approach Selected**: Direct serialization of canvas elements and images into Base64 strings, stored inline inside the note content JSON blocks.
* **Scalability**: Keeps notes completely self-contained. Deleting, copying, exporting, or restoring notes requires zero asset cleanup in external object storage.

### 5. Autosave Architecture
* **Context**: Document changes must save automatically without interrupting typing.
* **Old Approach Rejected**: Auto-saving on every keypress. This created a high load of PATCH requests, caused network bottlenecks, and resulted in database lock contentions.
* **New Approach Selected**: Debounced autosaving (1200ms timer) combined with an immediate flush on component unmount or note transition.
* **Scalability**: Dramatically reduces database writes while guaranteeing data preservation when moving across notes.

### 6. Block-Based Editor Architecture
* **Context**: The text editor needs to support text, headings, check-lists, drawings, and tables in a single unified flow.
* **Old Approach Rejected**: A single `<textarea>` for Markdown text. Markdown is difficult to parse incrementally, cannot render active vector canvasses or live checklists natively, and leads to slow rendering for large documents.
* **New Approach Selected**: Storing document state as a list of structured JSON blocks (`EditorBlock[]`). Each block represents a element (text, h1, todo, table, drawing) and is rendered as an independent React component.
* **Scalability**: Allows building rich blocks in the future (e.g. video player, code snippets, calendar) without altering the layout parser.

### 7. Notion-Inspired Editor Interactions
* **Context**: Quick navigation and editing ergonomics.
* **Old Approach Rejected**: Toolbar buttons (bold, italic, list). Users had to take hands off the keyboard to click control options.
* **New Approach Selected**: Keyboard shortcuts:
  * Slash Command Menu (`/`) to select block types.
  * Markdown shortcuts (`# `, `[] `, `- `) that automatically convert a block to a heading, list, or checkbox.
  * `Enter` and `Backspace` keys that split and merge block values.
* **Scalability**: Provides a highly premium, intuitive writing experience that mirrors industrial standard writing applications.

---

## 🪵 Development & Bug History

## 2026-07-16

### Feature / Bug
Milestone 1 — Next.js Foundation & Better Auth Integration

### Problem
Nexus required a robust, modern framework skeleton with user credentials and database-backed session management.

### Investigation
- Analyzed Next.js App Router API directory layouts and structure.
- Integrated Prisma 7 schemas with Better Auth requirements.

### Root Cause
Initial setup of the repository.

### Solution
- Created base layout, theme system, and global stylesheet.
- Implemented credentials sign-in/sign-up forms (`auth-form.tsx`).
- Created the Prisma client initializer with PostgreSQL connection pool routing.

### Files Modified
- [package.json](file:///home/pavan/Programs/nexus/package.json)
- [prisma/schema.prisma](file:///home/pavan/Programs/nexus/prisma/schema.prisma)
- [src/app/(auth)/auth-form.tsx](file:///home/pavan/Programs/nexus/src/app/(auth)/auth-form.tsx)
- [src/lib/auth.ts](file:///home/pavan/Programs/nexus/src/lib/auth.ts)
- [src/app/page.tsx](file:///home/pavan/Programs/nexus/src/app/page.tsx)

### Engineering Decision
Standardized prisma connection config using `prisma.config.ts` to solve connection string deprecation issues in schema definitions.

### Trade-offs
Added more packages at launch (better-auth, @prisma/client, @prisma/adapter-pg) but simplified downstream auth management.

### Lessons Learned
Better Auth significantly cuts down user session management boilerplate compared to custom JWT solutions.

### Related Issues
None

### Commit Hash
215ae96 & 1cab25f

---

## 2026-07-17

### Feature / Bug
Milestone 2 — Notes CRUD MVP & Supabase PostgreSQL Setup

### Problem
Users needed a simple notes storage system to create, read, update, and delete documents, backed by a persistent cloud database.

### Investigation
- Configured connection details for AWS PostgreSQL databases on Supabase.
- Inspected Serverless functions connectivity performance.

### Root Cause
Requirement for robust storage MVP.

### Solution
- Wrote API routes for Note management (`api/notes/route.ts` and `api/notes/[id]/route.ts`).
- Created the primary workspace panel `notes-workspace.tsx` displaying the document canvas.
- Integrated Markdown-to-HTML parser scripts in `lib/markdown.ts`.

### Files Modified
- [docs/Infrastructure.md](file:///home/pavan/Programs/nexus/docs/Infrastructure.md)
- [src/app/api/notes/route.ts](file:///home/pavan/Programs/nexus/src/app/api/notes/route.ts)
- [src/app/api/notes/[id]/route.ts](file:///home/pavan/Programs/nexus/src/app/api/notes/[id]/route.ts)
- [src/components/notes-workspace.tsx](file:///home/pavan/Programs/nexus/src/components/notes-workspace.tsx)

### Engineering Decision
Used double-pooled Supabase connection strategy to split high-frequency API routes from administrative migration tasks.

### Trade-offs
Directly editing a text field resulted in synchronous API requests that had to be resolved to prevent data loss.

### Lessons Learned
Serverless database operations must utilize transaction pooling to prevent running out of database connections.

### Related Issues
None

### Commit Hash
d650faf

---

## 2026-07-17

### Feature / Bug
Milestone 3 — Fixing Workspace Loops, Editor Flickering, & Title Inference

### Problem
1. Switching notes caused loops, resetting inputs.
2. Every keystroke caused editor flickering.
3. Automatically deriving titles from the document content caused infinite updates.

### Investigation
- Trace logs revealed that modifying note state refetched the notes array, forcing the editor to reload the entire note content from scratch.
- The title was inferred from the first line of the document, creating a circular write loop (Editor Content → Note List Refetch → Editor Re-initialization).

### Root Cause
Direct state coupling between notes lists and active editor content states.

### Solution
- Isolated `blocks` state inside `notes-workspace.tsx`.
- Ensured note list updates do not re-trigger `setBlocks` unless the active `selectedNoteId` changes.
- Handled responsive grid style overlaps in CSS.

### Files Modified
- [src/app/globals.css](file:///home/pavan/Programs/nexus/src/app/globals.css)
- [src/components/notes-workspace.tsx](file:///home/pavan/Programs/nexus/src/components/notes-workspace.tsx)

### Engineering Decision
Decoupled the editor content state from the background notes refetch routines.

### Trade-offs
Optimistic local title updates had to match server returns.

### Lessons Learned
Always separate active editor memory states from database syncing structures.

### Related Issues
None

### Commit Hash
0f40668

---

## 2026-07-17

### Feature / Bug
Milestone 4 — Notion-style Block Editor & Drawing Canvas

### Problem
A plain text area was insufficient for embedding media, checklists, vectors, or interactive structures.

### Investigation
- Checked block structures in rich document editors.
- Looked at ways to serialize canvas data inside JSON configurations.

### Root Cause
Expansion of writing features to include rich tables and drawings.

### Solution
- Refactored the editor to render lists of individual interactive `EditorBlock` elements.
- Implemented `/` slash command palette.
- Created `drawing-canvas.tsx` for drawing vectors using Canvas 2D.
- Implemented checklists, code blocks, and block splitting/merging algorithms.

### Files Modified
- [src/components/drawing-canvas.tsx](file:///home/pavan/Programs/nexus/src/components/drawing-canvas.tsx)
- [src/components/notes-workspace.tsx](file:///home/pavan/Programs/nexus/src/components/notes-workspace.tsx)
- [src/app/globals.css](file:///home/pavan/Programs/nexus/src/app/globals.css)

### Engineering Decision
Serialized drawing shapes and custom tables directly into JSON block data structures, embedded inside `note.content`.

### Trade-offs
JSON payload size increases for documents with extensive drawing data.

### Lessons Learned
Converting markdown format into JSON blocks makes creating rich UI features significantly simpler.

### Related Issues
None

### Commit Hash
5c98376

---

## 2026-07-17

### Feature / Bug
Milestone 5 — Sidebar Drag-Resizing & Focus Mode Layout

### Problem
The layout workspace was static, preventing users from resizing the panels or hiding the lists to concentrate on writing.

### Investigation
- Mouse positions needed tracking to dynamically resize sidebar panel containers.
- Redefined layout classes in CSS to adapt layout spacing.

### Root Cause
Workspace layout flexibility constraints.

### Solution
- Implemented drag listener functions inside `notes-workspace.tsx`.
- Created **Focus Mode** toggling via layout selectors and hotkeys.
- Added dynamic image lightbox triggers.

### Files Modified
- [src/components/notes-workspace.tsx](file:///home/pavan/Programs/nexus/src/components/notes-workspace.tsx)
- [src/app/globals.css](file:///home/pavan/Programs/nexus/src/app/globals.css)

### Engineering Decision
Used pointer listeners to resize panels, storing width states in local React configurations.

### Trade-offs
Mouse moves on top of canvases or frames can cause lag during resizing if DOM event handlers are not throttled.

### Lessons Learned
Storing sizing layouts in `localStorage` improves UX persistency.

### Related Issues
None

### Commit Hash
12c5dcf

---

## 2026-07-19

### Feature / Bug
Milestone 6 — Dashboard UI Redesign & Stats Widgets

### Problem
The homepage was a blank placeholder note page instead of a unified productivity space showing recent items, streaks, and quick actions.

### Investigation
- Planned dashboard data visualization schemas.
- Reviewed widgets for streaks, pinned notes, and tags.

### Root Cause
Unstructured entry point for logged-in users.

### Solution
- Built a dashboard interface inside `src/app/page.tsx`.
- Integrated stats widgets, quick action cards, and note-creation panels.
- Designed dynamic greeting cards and tag statistics lists.

### Files Modified
- [src/app/page.tsx](file:///home/pavan/Programs/nexus/src/app/page.tsx)
- [src/components/notes-workspace.tsx](file:///home/pavan/Programs/nexus/src/components/notes-workspace.tsx)
- [src/app/globals.css](file:///home/pavan/Programs/nexus/src/app/globals.css)

### Engineering Decision
Consolidated user activities and stats queries into client side maps and loaders.

### Trade-offs
The streak calculation was initialised as a hardcoded placeholder mock value.

### Lessons Learned
A beautifully organized dashboard increases user engagement.

### Related Issues
None

### Commit Hash
56d56a4

---

## 2026-07-21

### Feature / Bug
BUG-023: Auto-Resizing Textarea Paragraph Height

### Problem
Editor textareas overflowed or wrapped text, leaving visible scrollbars and cutting off blocks on high resolution screens.

### Investigation
- Inspecting textarea layouts showed that scroll heights weren't calculated correctly during initial note loads or viewport resizing events.

### Root Cause
Standard CSS height rules do not adjust to text wrapping changes dynamically.

### Solution
- Created `AutoResizingTextarea` utilizing `ResizeObserver` layout handlers.
- Refactored text rendering logic to adjust elements instantly when fonts load or boundaries resize.

### Files Modified
- [src/components/notes-workspace.tsx](file:///home/pavan/Programs/nexus/src/components/notes-workspace.tsx)

### Engineering Decision
Implemented an inline React wrapper component encapsulating heights.

### Trade-offs
Attaching ResizeObservers adds minor layout processing overhead.

### Lessons Learned
Textarea size calculations must listen to fonts-ready state because font rendering updates text wrapping.

### Related Issues
None

### Commit Hash
b1bdfd0

---

## 2026-07-21

### Feature / Bug
Milestone 7 — Real Database Activity Streak Calculation

### Problem
User activity stats and streaks were hardcoded, rendering incorrect dashboard widgets.

### Investigation
- Designed a `UserActivity` table configuration.
- Solved calculations for multi-day calendar user streaks.

### Root Cause
Placeholders used in version 1.0 setup.

### Solution
- Created the `UserActivity` database model in Prisma schema.
- Added `/api/streak` endpoint calculating real streaks.
- Linked note creation and update endpoints to register activity tracking records.

### Files Modified
- [prisma/schema.prisma](file:///home/pavan/Programs/nexus/prisma/schema.prisma)
- [src/app/api/streak/route.ts](file:///home/pavan/Programs/nexus/src/app/api/streak/route.ts)
- [src/app/api/notes/route.ts](file:///home/pavan/Programs/nexus/src/app/api/notes/route.ts)
- [src/app/api/notes/[id]/route.ts](file:///home/pavan/Programs/nexus/src/app/api/notes/[id]/route.ts)
- [src/app/page.tsx](file:///home/pavan/Programs/nexus/src/app/page.tsx)

### Engineering Decision
Defined UserActivity registers to record `NOTE_CREATE` and `NOTE_EDIT` activities. Streaks verify active days consecutively.

### Trade-offs
Activity table grows with every single document edit, requiring cleanup policies in production.

### Lessons Learned
Calculating date-based consecutive streaks on the database requires timezone-aware sorting mechanisms.

### Related Issues
None

### Commit Hash
6530590

---

## 2026-07-22

### Feature / Bug
BUG-025: Authentication Styling Regression Restoration

### Problem
The credentials authentication screens (`/sign-in` and `/sign-up`) lost formatting and rendered as unstyled plain HTML.

### Investigation
- Checked the git log of stylesheet changes.
- Found that cleanups in `globals.css` accidentally deleted `.auth-container`, `.auth-card`, and login animations.

### Root Cause
Accidental CSS class deletion during stylesheet optimization.

### Solution
- Re-added authentication stylesheets and animations to `src/app/globals.css`.

### Files Modified
- [src/app/globals.css](file:///home/pavan/Programs/nexus/src/app/globals.css)

### Engineering Decision
Restored CSS declarations directly into the main styles sheet.

### Trade-offs
Increases overall size of base stylesheet.

### Lessons Learned
Modularize layout sheets or use visual regression checks before optimizing global CSS styles.

### Related Issues
None

### Commit Hash
9b3644b

---

## 2026-07-22

### Feature / Bug
BUG-026: Decouple Note Title from H1 Block

### Problem
1. Editing the first Heading 1 block in the editor auto-changed the note title.
2. Editing the note title input did not synchronize cleanly.
3. Every keypress on the title input triggered immediate PATCH network calls, causing race conditions that reverted local title inputs to stale database values and flickered the UI.

### Investigation
- Code in `updateBlockContent` forced note list title updates whenever index 0 had an `h1` block.
- Title input was connected to immediate `saveNoteData` calls on change.
- Server PATCH responses mapped straight to notes state, overwriting client inputs that changed while the API call was in-flight.

### Root Cause
Competing sources of truth (H1 block vs Title Input) and lack of input debouncing/safe merging on server response resolutions.

### Solution
- Removed the H1 sync block from `updateBlockContent`.
- Added a 1200ms debounced `triggerTitleAutosave` function.
- Implemented optimistic updates for titles, and updated `saveNoteData` to skip merging fields if they haven't been edited or if the current client-side state is newer.
- Flushed pending saves immediately on note selection transitions or component unmounts.

### Files Modified
- [src/components/notes-workspace.tsx](file:///home/pavan/Programs/nexus/src/components/notes-workspace.tsx)

### Engineering Decision
Established the Title Input at the top of the page as the single source of truth for `note.title`, completely decoupling it from the editor content body.

### Trade-offs
Users must edit the title input at the top of the canvas to rename the note.

### Lessons Learned
Asynchronous network responses must be merged cautiously in optimistic state systems. Local user state should always take precedence to avoid race conditions.

### Related Issues
None

### Commit Hash
761bbe8

---

## 2026-08-04

### Feature / Bug
Milestone 8 — Private User Management & Admin Approval System

### Problem
When deploying Nexus to a private domain, any visitor could register and access private notes. A mechanism was needed to keep the hosted workspace private to approved accounts (pending, active, rejected, suspended states) while keeping the base code open source.

### Investigation
- Analyzed Next.js App Router middleware performance for intercepting page navigation and API calls.
- Reviewed Better Auth client-side session states and server-side adapters.
- Investigated user-space local PostgreSQL database initializations to perform verification test runs.

### Root Cause
Initial setup lacked user role restrictions and registration authorization checks.

### Solution
- Updated `schema.prisma` to declare the `ApprovalStatus` enum and audit columns on the `User` model.
- Connected a local PostgreSQL server in user-space to execute migrations and db push.
- Implemented `src/middleware.ts` to block and redirect non-active users to status pages (`/approval-pending`, `/access-denied`, `/account-suspended`).
- Configured a database-level query extension in `src/lib/auth.ts` to auto-approve/bootstrap the first user as an `ADMIN` and trigger registration alerts.
- Built a loose-coupled `src/lib/email-service.ts` with Console and direct-fetch Resend providers to manage admin alerts and user updates.
- Built the `/admin` console displaying user statistics, date sorting, keyword search, status tabs, and transition buttons (Approve, Reject, Suspend, Reactivate, Delete).
- Secured all API endpoints and frontend layout pages.

### Files Modified / Created
- **Created**:
  - [src/middleware.ts](file:///home/pavan/Programs/nexus/src/middleware.ts)
  - [src/lib/email-service.ts](file:///home/pavan/Programs/nexus/src/lib/email-service.ts)
  - [src/app/(auth)/approval-pending/page.tsx](file:///home/pavan/Programs/nexus/src/app/(auth)/approval-pending/page.tsx)
  - [src/app/(auth)/access-denied/page.tsx](file:///home/pavan/Programs/nexus/src/app/(auth)/access-denied/page.tsx)
  - [src/app/(auth)/account-suspended/page.tsx](file:///home/pavan/Programs/nexus/src/app/(auth)/account-suspended/page.tsx)
  - [src/app/admin/page.tsx](file:///home/pavan/Programs/nexus/src/app/admin/page.tsx)
  - [src/app/api/admin/users/route.ts](file:///home/pavan/Programs/nexus/src/app/api/admin/users/route.ts)
  - [src/app/api/admin/users/[id]/route.ts](file:///home/pavan/Programs/nexus/src/app/api/admin/users/[id]/route.ts)
- **Modified**:
  - [prisma/schema.prisma](file:///home/pavan/Programs/nexus/prisma/schema.prisma)
  - [src/lib/auth.ts](file:///home/pavan/Programs/nexus/src/lib/auth.ts)
  - [src/lib/auth-client.ts](file:///home/pavan/Programs/nexus/src/lib/auth-client.ts)
  - [src/app/page.tsx](file:///home/pavan/Programs/nexus/src/app/page.tsx)
  - [src/components/notes-workspace.tsx](file:///home/pavan/Programs/nexus/src/components/notes-workspace.tsx)

### Engineering Decision
Avoided global module extensions for `better-auth` as Better Auth declares `User` as a type alias (which cannot be redeclared or merged), leading to TypeScript Duplicate Identifier compiler conflicts. Used clean inline casting (`session.user as unknown as { role: string; approvalStatus: string }`) instead to preserve TypeScript compile safety.

### Trade-offs
Direct API fetch is used for Resend integrations to eliminate additional NPM bundle weights and prevent dynamic module import errors in edge/middleware runtimes.

### Lessons Learned
Prisma client query extensions are a robust replacement for deprecated Prisma middleware and run transparently inside Better Auth adapters.

---

## 2026-08-04 (Part II)

### Feature / Bug
Migration from `prisma db push` to Production Prisma Migrations

### Problem
As the application prepares for a production Vercel deployment, using `prisma db push` is not recommended or safe. A production deployment requires a reliable, history-tracked, version-controlled database schema migration workflow using `prisma migrate dev` and `prisma migrate deploy` to prevent accidental resets or data drops.

### Investigation
- Evaluated Prisma's schema baselining workflow to safely transition an existing database containing user data without table drops or state destruction.
- Inspected the database connection strategy using the modern `prisma.config.ts` configuration resolver.

### Root Cause
Initial project development used `prisma db push` which does not create migration script history files and risks database resets in production environments when changes are detected.

### Solution
- Created a baseline migration `0_init` using `prisma migrate diff` representing the current PostgreSQL schema state.
- Marked `0_init` as already applied on the active Supabase database via `prisma migrate resolve --applied 0_init` to construct the `_prisma_migrations` log table safely without executing table creation queries.
- Added migration CLI shortcuts to `package.json`: `migrate:deploy`, `migrate:dev`, `studio`, and `generate`.
- Modified `README.md` and created `docs/DEPLOYMENT.md` detailing the development/production migration workflows and rollback rules.

### Files Modified / Created
- **Created**:
  - [docs/DEPLOYMENT.md](file:///home/pavan/Programs/nexus/docs/DEPLOYMENT.md)
  - [prisma/migrations/0_init/migration.sql](file:///home/pavan/Programs/nexus/prisma/migrations/0_init/migration.sql)
- **Modified**:
  - [package.json](file:///home/pavan/Programs/nexus/package.json)
  - [README.md](file:///home/pavan/Programs/nexus/README.md)

### Engineering Decision
Baselining with `migrate diff` and `migrate resolve --applied` is preferred over resetting or pushing because it preserves production auth and note record tables while establishing the version history table on existing databases.

### Lessons Learned
Prisma Config (`prisma.config.ts`) seamlessly overrides environment datasources and supports `migrate diff` without needing to define hardcoded `url` parameters in the `schema.prisma` file.


