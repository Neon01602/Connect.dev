import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const hashAccessCode = (code: string) =>
  createHash("sha256").update(code.trim().toUpperCase()).digest("hex");

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { code } = z.object({ code: z.string().trim().min(4).max(32) }).parse(await request.json());
    const event = await prisma.event.findUnique({ where: { accessCodeHash: hashAccessCode(code) } });
    if (!event || !["PUBLISHED","LIVE"].includes(event.status) || event.joiningStatus !== "OPEN") {
      return NextResponse.json({ error: "No published event is currently accepting this code." }, { status: 404 });
    }
    if (event.joiningPermission !== "CODE") {
      return NextResponse.json({ error: "This event requires organiser approval. Approval requests are not available yet." }, { status: 409 });
    }
    const participation = await prisma.$transaction(async tx => {
      const existing = await tx.eventParticipation.findUnique({
        where: { eventId_userId: { eventId: event.id, userId: user.id } },
      });
      if (event.capacity && existing?.status !== "ACTIVE") {
        const count = await tx.eventParticipation.count({ where: { eventId: event.id, status: "ACTIVE" } });
        if (count >= event.capacity) throw new Error("EVENT_FULL");
      }
      return tx.eventParticipation.upsert({
        where: { eventId_userId: { eventId: event.id, userId: user.id } },
        update: { status: "ACTIVE" }, create: { eventId: event.id, userId: user.id },
      });
    });
    return NextResponse.json({ participation, event: { id: event.id, name: event.name } });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Enter a valid event code." }, { status: 400 });
    if (error instanceof Error && error.message === "EVENT_FULL") return NextResponse.json({ error: "This event has reached capacity." }, { status: 409 });
    return NextResponse.json({ error: "Unable to join event." }, { status: 500 });
  }
}
