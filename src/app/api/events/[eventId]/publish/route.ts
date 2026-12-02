import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(_request: Request, context: { params: Promise<{ eventId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { eventId } = await context.params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  if (event.createdById !== user.id) return NextResponse.json({ error: "Only the event creator can publish this event." }, { status: 403 });
  if (event.status !== "DRAFT") return NextResponse.json({ error: "Only draft events can be published." }, { status: 409 });
  if (event.endsAt <= new Date()) return NextResponse.json({ error: "An event that has already ended cannot be published." }, { status: 400 });
  const [intentionCount,criteria] = await Promise.all([
    prisma.eventIntention.count({ where: { eventId: event.id } }),
    prisma.matchingCriterion.findMany(),
  ]);
  if (!intentionCount) return NextResponse.json({ error: "Enable at least one networking intention in the event setup before publishing." }, { status: 400 });
  if (event.joiningPermission === "APPROVAL") return NextResponse.json({ error: "Approval-based joining is not enabled yet. Choose unique event code for this release." }, { status: 409 });
  const published = await prisma.$transaction(async tx => {
    const updated = await tx.event.update({
      where: { id: event.id },
      data: { status: "PUBLISHED", publishedAt: new Date(), joiningStatus: "OPEN" },
    });
    await tx.eventParticipation.upsert({
      where: { eventId_userId: { eventId: event.id, userId: user.id } },
      update: { status: "ACTIVE" },
      create: { eventId: event.id, userId: user.id },
    });
    await tx.matchingConfiguration.upsert({
      where: { eventId_version: { eventId: event.id, version: 1 } },
      create: { eventId: event.id, version: 1, publishedAt: new Date(), criteria: { create: criteria.map(item => ({ criterionId: item.id, weight: item.defaultWeight, enabled: true })) } },
      update: { publishedAt: new Date() },
    });
    return updated;
  });
  return NextResponse.json({ event: { id: published.id, name: published.name, status: published.status } });
}
