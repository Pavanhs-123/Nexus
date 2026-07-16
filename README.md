# Nexus

Nexus is a calm, personal knowledge space for notes, learning, tasks, and revision. This repository currently contains the complete Milestone 1 interface foundation: a responsive dashboard, mobile navigation, persisted light/dark theme preference, and a PostgreSQL/Prisma data model ready for authentication.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configure services

1. Create a PostgreSQL database (Supabase Postgres, Neon, or local PostgreSQL) and put its connection string in `DATABASE_URL`.
2. Generate `BETTER_AUTH_SECRET` with `openssl rand -base64 32` and set `BETTER_AUTH_URL` to the deployed site URL when deploying.
3. Create a Supabase project and fill in its public URL and anonymous key. Storage will be used beginning in Milestone 4.
4. Apply the database schema with `npx prisma migrate dev --name init`.

## Validation

```bash
npm run build
```

The production build succeeds with no TypeScript errors.

## Deploy to Vercel

Import this repository in Vercel, set the environment variables listed in `.env.example`, and deploy. Set `BETTER_AUTH_URL` to the Vercel production URL after the first deployment.

## Roadmap

Development deliberately stops after the foundation. Notes, graph knowledge, resources, tasks, flashcards, AI, and polish follow the milestone plan once the external service credentials are configured.
