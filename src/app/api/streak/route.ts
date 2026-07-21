import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/auth";

// Helper to format Date to YYYY-MM-DD string in local timezone
function getLocalDateString(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Fetch user activities
    const activities = await prisma.userActivity.findMany({
      where: { userId },
      select: { createdAt: true },
    });

    // Fetch notes created or updated by user
    const notes = await prisma.note.findMany({
      where: { userId },
      select: { createdAt: true, updatedAt: true },
    });

    // Collect all activity timestamps into a Set of unique YYYY-MM-DD dates
    const dateSet = new Set<string>();

    activities.forEach((act) => {
      dateSet.add(getLocalDateString(new Date(act.createdAt)));
    });

    notes.forEach((note) => {
      dateSet.add(getLocalDateString(new Date(note.createdAt)));
      dateSet.add(getLocalDateString(new Date(note.updatedAt)));
    });

    const hasActivity = dateSet.size > 0;

    if (!hasActivity) {
      return NextResponse.json({
        streak: 0,
        hasActivity: false,
        activeDatesCount: 0,
      });
    }

    // Calculate streak based on calendar days
    const now = new Date();
    const todayStr = getLocalDateString(now);

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);

    let streak = 0;

    // An active streak requires activity today or yesterday.
    // Missing a full calendar day resets the streak.
    if (!dateSet.has(todayStr) && !dateSet.has(yesterdayStr)) {
      streak = 0;
    } else {
      // Start counting backwards from the most recent active day
      const currentCheck = new Date(dateSet.has(todayStr) ? now : yesterday);

      while (dateSet.has(getLocalDateString(currentCheck))) {
        streak++;
        currentCheck.setDate(currentCheck.getDate() - 1);
      }
    }

    return NextResponse.json({
      streak,
      hasActivity,
      activeDatesCount: dateSet.size,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("GET /api/streak error:", errorMessage);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
