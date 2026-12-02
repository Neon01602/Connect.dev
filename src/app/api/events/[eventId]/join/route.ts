import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { eventId } = await context.params;
  try {
    const input = z.object({ accessCode: z.string().min(4).max(80) }).parse(await request.json());
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || !["PUBLISHED","LIVE"].includes(event.status) || event.joiningStatus !== "OPEN") return NextResponse.json({ error: "This event is not open for joining." }, { status: 404 });
    if (event.joiningPermission !== "CODE") return NextResponse.json({ error: "This event requires organiser approval, which is not enabled yet." }, { status: 409 });
    if (event.accessCodeHash !== createHash("sha256").update(input.accessCode.trim().toUpperCase()).digest("hex")) return NextResponse.json({ error: "Invalid event code." }, { status: 403 });
    const existing = await prisma.eventParticipation.findUnique({ where: { eventId_userId: { eventId, userId: user.id } } });
    if (event.capacity && existing?.status !== "ACTIVE") {
      const count = await prisma.eventParticipation.count({ where: { eventId, status: "ACTIVE" } });
      if (count >= event.capacity) return NextResponse.json({ error: "This event has reached capacity." }, { status: 409 });
    }
    const participation = await prisma.eventParticipation.upsert({ where: { eventId_userId: { eventId, userId: user.id } }, update: { status: "ACTIVE" }, create: { eventId, userId: user.id } });
    return NextResponse.json({ participation }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Enter a valid event code." }, { status: 400 });
    return NextResponse.json({ error: "Unable to join event." }, { status: 500 });
  }
}
