import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/auth";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Fetch notes belonging to the user
    const notes = await prisma.note.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(notes);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("GET /api/notes error:", errorMessage);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    let title = "Untitled Note";
    let folder = null;
    let tags: string[] = [];

    try {
      const body = await req.json();
      if (body.title) title = body.title;
      if (body.folder) folder = body.folder;
      if (body.tags) tags = body.tags;
    } catch {
      // Body might be empty, use defaults
    }

    // Create a new note with optional configurations
    const note = await prisma.note.create({
      data: {
        userId,
        title,
        content: "[]", // Default to an empty JSON blocks array
        tags,
        folder,
        isPinned: false,
        isFavorite: false,
        isTrash: false,
      },
    });

    // Log user activity in database
    await prisma.userActivity.create({
      data: {
        userId,
        type: "NOTE_CREATE",
      },
    });

    return NextResponse.json(note, { status: 201 });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("POST /api/notes error:", errorMessage);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
