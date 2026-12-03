import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";

const schema = z.object({
  name: z.string().trim().min(3).max(120),
  category: z.string().trim().min(2).max(60).default("Community"),
  description: z.string().max(3000).default(""),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  format: z.enum(["ONLINE", "OFFLINE", "HYBRID"]),
  venue: z.string().max(180).optional(),
  capacity: z.number().int().min(1).max(10000).optional(),
}).refine(value => new Date(value.endsAt) > new Date(value.startsAt), {
  message: "Event end must be after its start.",
});

const hashAccessCode = (code: string) =>
  createHash("sha256").update(code.trim().toUpperCase()).digest("hex");

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("scope") === "mine") {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const events = await prisma.event.findMany({
      where: {
        OR: [
          { createdById: user.id },
          { participations: { some: { userId: user.id, status: "ACTIVE" } } },
        ],
      },
      include: { branding: true, _count: { select: { participations: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({
      events: events.map(event => {
        const safeEvent = Object.fromEntries(Object.entries(event).filter(([key]) => key !== "accessCodeHash" && key !== "qrPayload"));
        return { ...safeEvent, accessCode: event.createdById === user.id ? event.qrPayload : null };
      }),
    });
  }
  const events = await prisma.event.findMany({
    where: { status: { in: ["PUBLISHED", "LIVE"] }, visibility: "PUBLIC" },
    include: { branding: true, _count: { select: { participations: true } } },
    orderBy: { startsAt: "asc" },
    take: 50,
  });
  return NextResponse.json({
    events: events.map(event => {
      const safeEvent = Object.fromEntries(Object.entries(event).filter(([key]) => key !== "accessCodeHash" && key !== "qrPayload"));
      return safeEvent;
    }),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const input = schema.parse(await request.json());
    const eventCode = `CON-${randomBytes(3).toString("hex").toUpperCase()}`;
    const base = slugify(input.name) || "event";
    const slug = `${base}-${randomBytes(4).toString("hex")}`;
    const eventId = await prisma.$transaction(async tx => {
      const created = await tx.event.create({
        data: {
          ...input, startsAt: new Date(input.startsAt), endsAt: new Date(input.endsAt),
          venue: input.venue?.trim() || null, slug, createdById: user.id, status: "DRAFT",
          accessCodeHash: hashAccessCode(eventCode), qrPayload: eventCode,
        },
        select: { id: true },
      });
      await tx.eventParticipation.create({ data: { eventId: created.id, userId: user.id } });
      return created.id;
    });
    const event = await prisma.event.findUniqueOrThrow({
      where: { id: eventId }, include: { _count: { select: { participations: true } } },
    });
    const safeEvent = Object.fromEntries(Object.entries(event).filter(([key]) => key !== "accessCodeHash" && key !== "qrPayload"));
    return NextResponse.json({ event: { ...safeEvent, accessCode: eventCode } }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid event." }, { status: 400 });
    return NextResponse.json({ error: "Unable to create event." }, { status: 500 });
  }
}
