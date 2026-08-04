import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";
import { ApprovalStatus, Prisma } from "@prisma/client";
import { 
  sendUserApprovalNotification, 
  sendUserRejectionNotification 
} from "@/lib/email-service";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Session and admin role check
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    const user = session?.user as unknown as { role: string; approvalStatus: string } | undefined;
    if (!session || !user || user.role !== "ADMIN" || user.approvalStatus !== "ACTIVE") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const { action, reason } = body;

    // Verify user exists
    const targetUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Admins cannot change their own status to prevent lockout loops
    if (targetUser.id === session.user.id) {
      return NextResponse.json({ error: "Admins cannot modify their own status" }, { status: 400 });
    }

    let updateData: Prisma.UserUpdateInput = {};
    const adminEmail = session.user.email;

    switch (action) {
      case "approve":
        updateData = {
          approvalStatus: ApprovalStatus.ACTIVE,
          approvedAt: new Date(),
          approvedBy: adminEmail,
          // Clear any previous rejection/suspension timestamps for clean reset
          rejectedAt: null,
          rejectedBy: null,
          suspendedAt: null,
          reason: null,
        };
        break;

      case "reject":
        updateData = {
          approvalStatus: ApprovalStatus.REJECTED,
          rejectedAt: new Date(),
          rejectedBy: adminEmail,
          approvedAt: null,
          approvedBy: null,
          suspendedAt: null,
          reason: reason || null,
        };
        break;

      case "suspend":
        updateData = {
          approvalStatus: ApprovalStatus.SUSPENDED,
          suspendedAt: new Date(),
          reason: reason || null,
        };
        break;

      case "reactivate":
        updateData = {
          approvalStatus: ApprovalStatus.ACTIVE,
          approvedAt: new Date(),
          approvedBy: adminEmail,
          rejectedAt: null,
          rejectedBy: null,
          suspendedAt: null,
          reason: null,
        };
        break;

      default:
        return NextResponse.json({ error: "Invalid action value" }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
    });

    // Send asynchronous email notifications to users
    if (action === "approve" || action === "reactivate") {
      sendUserApprovalNotification(updatedUser).catch((err) => {
        console.error("Failed to send approval email:", err);
      });
    } else if (action === "reject") {
      sendUserRejectionNotification(updatedUser).catch((err) => {
        console.error("Failed to send rejection email:", err);
      });
    }

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("Failed to process user action:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    const user = session?.user as unknown as { role: string; approvalStatus: string } | undefined;
    if (!session || !user || user.role !== "ADMIN" || user.approvalStatus !== "ACTIVE") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    // Verify user exists
    const targetUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Admins cannot delete their own account
    if (targetUser.id === session.user.id) {
      return NextResponse.json({ error: "Admins cannot delete their own accounts" }, { status: 400 });
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    console.error("Failed to delete user:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
