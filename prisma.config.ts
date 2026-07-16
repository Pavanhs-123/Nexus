import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // A local fallback keeps `prisma generate` usable before a developer has
    // created `.env`; migration commands will still fail clearly until a real
    // PostgreSQL database is configured.
    url: process.env.DATABASE_URL ?? "postgresql://nexus:nexus@localhost:5432/nexus",
  },
});
