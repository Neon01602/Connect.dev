import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_request: Request, context: { params: Promise<{ eventId: string; participationId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { eventId, participationId } = await context.params;
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true, createdById: true } });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  if (event.createdById !== user.id) return NextResponse.json({ error: "Only the event creator can remove participants." }, { status: 403 });
  const participation = await prisma.eventParticipation.findFirst({
    where: { id: participationId, eventId, status: "ACTIVE" },
    select: { id: true, userId: true },
  });
  if (!participation) return NextResponse.json({ error: "Active participant not found." }, { status: 404 });
  if (participation.userId === event.createdById) return NextResponse.json({ error: "The event creator cannot be removed from their own event." }, { status: 400 });

  await prisma.$transaction(async tx => {
    await tx.eventParticipation.update({ where: { id: participation.id }, data: { status: "REMOVED" } });
    await tx.connectionRequest.updateMany({
      where: { eventId, status: "PENDING", senderId: participation.userId },
      data: { status: "WITHDRAWN", respondedAt: new Date() },
    });
    await tx.connectionRequest.updateMany({
      where: { eventId, status: "PENDING", receiverId: participation.userId },
      data: { status: "DECLINED", respondedAt: new Date() },
    });
    await tx.recommendation.deleteMany({
      where: { OR: [{ sourceParticipationId: participation.id }, { targetParticipationId: participation.id }] },
    });
    await tx.mutualMatch.deleteMany({
      where: { eventId, OR: [{ participantLow: participation.id }, { participantHigh: participation.id }] },
    });
  }, { maxWait: 10000, timeout: 20000 });

  return NextResponse.json({ message: "Participant removed from the event." });
}
