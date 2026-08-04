# Nexus Production Deployment Guide

This document provides complete instructions for setting up, migrating, and deploying Nexus to production using **Prisma Migrations**, **Supabase PostgreSQL**, and **Vercel**.

---

## 🏛️ Deployment Architecture

```mermaid
graph TD
    A[Vercel CI/CD Build] -->|prisma generate| B[Compile Client & Static Pages]
    B --> C[Execute prisma migrate deploy]
    C --> D[Vercel Serverless Functions Online]
    D -->|Transaction Pool: Port 6543| E[Supabase PostgreSQL]
    C -->|Session/Direct Mode: Port 5432| E
```

---

## 💻 Local Development Setup

Follow these steps to run Nexus locally:

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/Pavanhs-123/Nexus.git
   cd Nexus
   ```
2. **Install Dependencies**:
   ```bash
   npm install
   ```
3. **Environment Setup**:
   Copy `.env.example` to `.env` and fill in the values:
   ```bash
   cp .env.example .env
   ```
4. **Run Local Database**:
   Set `DATABASE_URL` and `DIRECT_URL` to your local PostgreSQL instance and apply existing migrations:
   ```bash
   npm run migrate:deploy
   ```
5. **Start Dev Server**:
   ```bash
   npm run dev
   ```

---

## 🗄️ Supabase Production Setup

To provision a production-grade database using Supabase:

1. **Create a Project**:
   Create a new project in the Supabase Dashboard. Choose your region and set a strong database password.
2. **Retrieve Connection Strings**:
   Go to **Project Settings -> Database**:
   - **Transaction Pooler (Port 6543)**: Use this for `DATABASE_URL`. Ensure you append `?pgbouncer=true` to the connection string.
   - **Session / Direct Connection (Port 5432)**: Use this for `DIRECT_URL` to run schema migrations.

---

## 🔀 Prisma Migrations Workflow

Prisma Migrations track every database change in version-controlled SQL files under `prisma/migrations/`.

### 1. Baselining an Existing Database
If your production or local database already contains tables created by `prisma db push`, you **MUST** baseline it to avoid table deletion and data loss:

1. **Create the Migration Directory**:
   ```bash
   mkdir -p prisma/migrations/0_init
   ```
2. **Generate Baseline SQL**:
   ```bash
   npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql
   ```
3. **Mark the Migration as Applied**:
   ```bash
   npx prisma migrate resolve --applied 0_init
   ```

### 2. Development Workflow (Making Schema Changes)
When modifying the database structure:
1. Edit `prisma/schema.prisma`.
2. Generate the migration files and update the local database:
   ```bash
   npm run migrate:dev
   ```
   *(Give the migration a descriptive name when prompted, e.g. `add_notes_table`)*.
3. Commit the new migration folder under `prisma/migrations/` to Git.

### 3. Production Deployment Workflow
When building or deploying:
1. **Types Generation**: `npm run build` runs `prisma generate` to compile TypeScript types.
2. **Schema Update**: Execute migrations against the target database:
   ```bash
   npm run migrate:deploy
   ```

---

## 🚀 Vercel Deployment

1. **Connect Repository**: Import the `Nexus` repo into Vercel.
2. **Build Commands**: Keep defaults (Vercel automatically triggers `npm run build` which runs the generated Prisma scripts).
3. **Environment Variables**:
   Configure the following variables in the Vercel dashboard:
   - `DATABASE_URL` (Supabase transaction pooler, port 6543)
   - `DIRECT_URL` (Supabase direct connection, port 5432)
   - `BETTER_AUTH_SECRET` (generate with `openssl rand -base64 32`)
   - `BETTER_AUTH_URL` (e.g. `https://nexus.yourdomain.com`)
   - `NEXT_PUBLIC_APP_URL` (same as `BETTER_AUTH_URL`)
   - `ADMIN_EMAIL` (your admin email to auto-approve on sign up)

---

## ⚠️ Common Deployment Issues & Solutions

### 1. Vercel Serverless Function Timeout
* **Symptom**: API requests fail with `504 Gateway Timeout` or database connection limits exceeded.
* **Cause**: Serverless environments open a database connection per invocation, exhausting the database connection limit.
* **Fix**: Ensure your `DATABASE_URL` points to Supabase's transaction pooler (port 6543) with `?pgbouncer=true` and that `DIRECT_URL` is set to port 5432.

### 2. Prisma Engine Binary Missing in Edge / Middleware
* **Symptom**: `PrismaClientInitializationError: Prisma Client could not locate the Query Engine...`
* **Cause**: Importing `auth.ts` or database clients directly into `src/middleware.ts` runs code in the Edge runtime, which doesn't support Node.js database sockets.
* **Fix**: Keep middleware decoupled. Use a HTTP `fetch` check to a Node.js API endpoint (e.g., `/api/auth/get-session`) instead of importing Prisma libraries.

---

## ↩️ Rollback Strategy

If a migration deployment introduces issues or breaks production data paths:

1. **Identify the Last Good Migration**:
   Find the last stable migration folder name under `prisma/migrations/`.
2. **Revert Schema**:
   Revert the `prisma/schema.prisma` file to matching definitions in Git.
3. **Database Restore / Rollback**:
   - If the schema change did not drop columns: You can manually modify columns or run a corrective migration.
   - If the change was destructive: Restore the database from the last automated Supabase snapshot (Supabase takes daily backups).
4. **Mark Migration as Failed**:
   If a migration failed midway and locked the database, mark it as rolled back using:
   ```bash
   npx prisma migrate resolve --rolled-back <migration_folder_name>
   ```
