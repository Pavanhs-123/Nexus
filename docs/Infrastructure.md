# Nexus Infrastructure Documentation

This document describes the database, ORM, and authentication architecture for the Nexus project, including configuration instructions and troubleshooting/recovery guidelines.

---

## 🔑 Environment Variables Reference

A `.env` file must be present at the root of the project with the following keys:

| Environment Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | Transaction pooled PostgreSQL connection string (Supabase port `6543`) with `?pgbouncer=true`. | `postgresql://postgres.[ID]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true` |
| `DIRECT_URL` | Session pooled / direct connection string (Supabase port `5432`) used for schema migrations. | `postgresql://postgres.[ID]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres` |
| `BETTER_AUTH_SECRET` | Secret key for Better Auth encryption. Generate with `openssl rand -base64 32`. | `SpiPphDtSTUTwQ1wlCXXzANk72OLbqSjYhZ8J8A3q5c=` |
| `BETTER_AUTH_URL` | Base URL of the authentication server (usually matches app URL). | `http://localhost:3000` |
| `NEXT_PUBLIC_APP_URL` | Frontend URL of the application. | `http://localhost:3000` |

---

## ⚡ Supabase Setup & Architecture

Nexus uses Supabase PostgreSQL as its primary database. Because Serverless runtimes (like Vercel API routes) spawn multiple short-lived connections, we employ Supabase Connection Poolers:

1. **Transaction Mode Pooler (`DATABASE_URL`, Port 6543)**: Matches client-side runtimes. Reuses database connections across multiple queries, keeping the connection footprint low.
2. **Session Mode / Direct Connection Pooler (`DIRECT_URL`, Port 5432)**: Required for administrative commands (like `npx prisma db push` or `prisma migrate`) which require long-lived session state (e.g., locking tables, executing DDL).

---

## ⚙️ Prisma 7 Configuration

Prisma 7 introduces breaking changes where database connection URLs (`url` and `directUrl`) are **deprecated/unsupported in the `schema.prisma` file**. All database URLs must be configured in `prisma.config.ts`.

### 1. `prisma/schema.prisma`
The `datasource` block must contain **only** the provider name:
```prisma
datasource db {
  provider = "postgresql"
}
```

### 2. `prisma.config.ts`
Environment variables and connection parameters are configured here:
```typescript
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
    directUrl: env("DIRECT_URL"),
  },
});
```

### 3. Prisma Client Instantiation with Driver Adapters
In [auth.ts](file:///home/pavan/Programs/nexus/src/lib/auth.ts), the `PrismaClient` is instantiated using `@prisma/adapter-pg` to ensure compatibility and performance in cloud environment runtimes:
```typescript
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });
```

---

## 🛡️ Authentication Architecture

Nexus integrates **Better Auth** with the **Prisma adapter**:
- **Database Tables**:
  - `User`: Manages profile names, emails, verification state, and avatars.
  - `Session`: Tracks active browser sessions, expiry times, user agent details, and IP addresses.
  - `Account`: Stores login methods (e.g. Email/Password credentials or future OAuth providers).
- **Client Library**:
  - Exported from [auth-client.ts](file:///home/pavan/Programs/nexus/src/lib/auth-client.ts) to manage signup, login, logout, and active session checking (`authClient.useSession()`).

---

## 🛠 Recovery & Operations Instructions

### Synchronizing the Database Schema
Whenever you modify your database schema in `prisma/schema.prisma`, run:
```bash
npx prisma generate
npx prisma db push
```

### Troubleshooting: Authentication / Connection Failures
1. **P1000 Error (Invalid Credentials)**: Double-check the password in your `.env` connection strings. Ensure special characters in the password are percent-encoded if they cause connection parsing issues.
2. **ECONNREFUSED / Localhost Failures**: Verify you are not using `localhost` in your `.env`. Verify the Supabase project is active and not paused.
3. **P1001 (Can't connect to database server)**: Ensure your local IP address is not blocked by database firewall rules (under Supabase Settings -> Database -> Network Restrictions).
