import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";
import { ApprovalStatus, Prisma } from "@prisma/client";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    // 1. Session verification
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    const user = session?.user as unknown as { role: string; approvalStatus: string } | undefined;
    if (!session || !user || user.role !== "ADMIN" || user.approvalStatus !== "ACTIVE") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // 2. Query parameter extraction
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt"; // "createdAt" or "name"
    const sortOrder = searchParams.get("sortOrder") || "desc"; // "asc" or "desc"

    // 3. Query building
    const where: Prisma.UserWhereInput = {};

    // Search filter (name or email)
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    // Status filter
    if (status && Object.values(ApprovalStatus).includes(status as ApprovalStatus)) {
      where.approvalStatus = status as ApprovalStatus;
    }

    // Sort order definition
    const orderBy: Prisma.UserOrderByWithRelationInput = {};
    if (sortBy === "name") {
      orderBy.name = sortOrder as Prisma.SortOrder;
    } else {
      orderBy.createdAt = sortOrder as Prisma.SortOrder;
    }

    // 4. Database fetch
    const users = await prisma.user.findMany({
      where,
      orderBy,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        approvalStatus: true,
        createdAt: true,
        approvedAt: true,
        approvedBy: true,
        rejectedAt: true,
        rejectedBy: true,
        suspendedAt: true,
        reason: true,
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error("Failed to fetch admin users:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
