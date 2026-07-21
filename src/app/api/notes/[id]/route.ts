import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/auth";

type Params = Promise<{ id: string }>;

export async function GET(req: Request, props: { params: Params }) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await props.params;
    const userId = session.user.id;

    const note = await prisma.note.findFirst({
      where: { id, userId },
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    return NextResponse.json(note);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`GET /api/notes/[id] error:`, errorMessage);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: Request, props: { params: Params }) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await props.params;
    const userId = session.user.id;

    // Verify ownership
    const existingNote = await prisma.note.findFirst({
      where: { id, userId },
    });

    if (!existingNote) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    const body = await req.json();
    const { title, content, tags, folder, isPinned, isFavorite, isTrash } = body;

    const updatedNote = await prisma.note.update({
      where: { id },
      data: {
        title: title !== undefined ? title : undefined,
        content: content !== undefined ? content : undefined,
        tags: tags !== undefined ? tags : undefined,
        folder: folder !== undefined ? folder : undefined,
        isPinned: isPinned !== undefined ? isPinned : undefined,
        isFavorite: isFavorite !== undefined ? isFavorite : undefined,
        isTrash: isTrash !== undefined ? isTrash : undefined,
      },
    });

    // Log user activity in database if title or content or tags or folder was modified
    if (title !== undefined || content !== undefined || tags !== undefined || folder !== undefined) {
      await prisma.userActivity.create({
        data: {
          userId,
          type: "NOTE_EDIT",
        },
      });
    }

    return NextResponse.json(updatedNote);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`PATCH /api/notes/[id] error:`, errorMessage);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, props: { params: Params }) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await props.params;
    const userId = session.user.id;

    // Verify ownership
    const existingNote = await prisma.note.findFirst({
      where: { id, userId },
    });

    if (!existingNote) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    await prisma.note.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`DELETE /api/notes/[id] error:`, errorMessage);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
