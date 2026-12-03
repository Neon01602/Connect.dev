import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { eventId } = await context.params;

  try {
    const input = z.object({ accessCode: z.string().trim().min(4).max(80) }).parse(await request.json());
    const accessCodeHash = createHash("sha256").update(input.accessCode.toUpperCase()).digest("hex");

    const participation = await prisma.$transaction(async tx => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event || !["PUBLISHED", "LIVE"].includes(event.status) || event.joiningStatus !== "OPEN") {
        throw new Error("EVENT_NOT_OPEN");
      }
      if (event.joiningPermission !== "CODE") {
        throw new Error("APPROVAL_NOT_AVAILABLE");
      }
      if (event.accessCodeHash !== accessCodeHash) {
        throw new Error("INVALID_EVENT_CODE");
      }

      const existing = await tx.eventParticipation.findUnique({
        where: { eventId_userId: { eventId, userId: user.id } },
      });
      if (existing?.status === "ACTIVE") return existing;

      if (event.capacity) {
        const activeCount = await tx.eventParticipation.count({
          where: { eventId, status: "ACTIVE" },
        });
        if (activeCount >= event.capacity) throw new Error("EVENT_FULL");
      }

      return tx.eventParticipation.upsert({
        where: { eventId_userId: { eventId, userId: user.id } },
        update: { status: "ACTIVE" },
        create: { eventId, userId: user.id },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    return NextResponse.json({ participation }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Enter a valid event code." }, { status: 400 });
    }
    if (error instanceof Error) {
      if (error.message === "EVENT_NOT_OPEN") return NextResponse.json({ error: "This event is not open for joining." }, { status: 404 });
      if (error.message === "APPROVAL_NOT_AVAILABLE") return NextResponse.json({ error: "This event requires organiser approval, which is not enabled yet." }, { status: 409 });
      if (error.message === "INVALID_EVENT_CODE") return NextResponse.json({ error: "Invalid event code." }, { status: 403 });
      if (error.message === "EVENT_FULL") return NextResponse.json({ error: "This event has reached capacity." }, { status: 409 });
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
        return NextResponse.json({ error: "The event reached its capacity while you were joining. Please try again." }, { status: 409 });
      }
    }
    return NextResponse.json({ error: "Unable to join event." }, { status: 500 });
  }
}
