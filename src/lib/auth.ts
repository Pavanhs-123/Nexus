import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient, User as PrismaUser } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { sendAdminNotification } from "./email-service";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Choose the connection adapter based on connection protocol
let basePrisma: PrismaClient;

if (process.env.DATABASE_URL && (process.env.DATABASE_URL.startsWith("postgresql://") || process.env.DATABASE_URL.startsWith("postgres://"))) {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  basePrisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });
} else {
  basePrisma = globalForPrisma.prisma ?? new PrismaClient();
}

// Attach Prisma client query extensions to manage private workspace registration approvals
const prismaWithExtensions = basePrisma.$extends({
  query: {
    user: {
      async create({ args, query }) {
        // Determine user status before writing record
        const userCount = await basePrisma.user.count();
        const adminEmail = process.env.ADMIN_EMAIL;
        const isFirstUser = userCount === 0;
        const isExplicitAdmin = adminEmail && args.data.email === adminEmail;

        if (isFirstUser || isExplicitAdmin) {
          args.data.role = "ADMIN";
          args.data.approvalStatus = "ACTIVE";
          args.data.approvedAt = new Date();
          args.data.approvedBy = "SYSTEM_BOOTSTRAP";
        } else {
          args.data.role = "USER";
          args.data.approvalStatus = "PENDING";
        }

        const result = await query(args);

        // Trigger admin email notification after successful user creation
        if (result.approvalStatus === "PENDING") {
          sendAdminNotification(result as unknown as PrismaUser).catch((err) => {
            console.error("Failed to send admin notification email:", err);
          });
        }

        return result;
      }
    }
  }
});

export const prisma = prismaWithExtensions as unknown as PrismaClient;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "USER",
      },
      approvalStatus: {
        type: "string",
        defaultValue: "PENDING",
      },
      approvedAt: {
        type: "date",
        required: false,
      },
      approvedBy: {
        type: "string",
        required: false,
      },
      rejectedAt: {
        type: "date",
        required: false,
      },
      rejectedBy: {
        type: "string",
        required: false,
      },
      suspendedAt: {
        type: "date",
        required: false,
      },
      reason: {
        type: "string",
        required: false,
      },
    },
  },
  trustedOrigins: [process.env.BETTER_AUTH_URL ?? "http://localhost:3000"],
});


