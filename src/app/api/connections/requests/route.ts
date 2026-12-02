import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  receiverId: z.string().uuid(),
  eventId: z.string().uuid(),
  message: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const input = schema.parse(await request.json());
    if (input.receiverId === user.id) return NextResponse.json({ error: "You cannot connect with yourself." }, { status: 400 });
    const [senderParticipation, receiverParticipation, existingConnection, existingRequest] = await Promise.all([
      prisma.eventParticipation.findUnique({ where: { eventId_userId: { eventId: input.eventId, userId: user.id } } }),
      prisma.eventParticipation.findUnique({ where: { eventId_userId: { eventId: input.eventId, userId: input.receiverId } } }),
      prisma.connection.findFirst({ where: { status: "ACTIVE", OR: [
        { userLowId: user.id, userHighId: input.receiverId },
        { userLowId: input.receiverId, userHighId: user.id },
      ] } }),
      prisma.connectionRequest.findFirst({ where: {
        eventId: input.eventId, status: "PENDING",
        OR: [
          { senderId: user.id, receiverId: input.receiverId },
          { senderId: input.receiverId, receiverId: user.id },
        ],
      } }),
    ]);
    if (!senderParticipation || senderParticipation.status !== "ACTIVE" ||
        !receiverParticipation || receiverParticipation.status !== "ACTIVE") {
      return NextResponse.json({ error: "You can request a connection only with someone in the same active event." }, { status: 403 });
    }
    if (existingConnection) return NextResponse.json({ error: "You are already connected." }, { status: 409 });
    if (existingRequest) return NextResponse.json({
      error: existingRequest.senderId === user.id
        ? "Your request is already pending."
        : "This person has already sent you a request. Review it in Connection requests.",
    }, { status: 409 });

    const created = await prisma.$transaction(async tx => {
      const item = await tx.connectionRequest.create({
        data: { senderId: user.id, receiverId: input.receiverId, eventId: input.eventId, message: input.message || null },
      });
      await tx.notification.create({
        data: { userId: input.receiverId, type: "CONNECTION_REQUEST", title: "New connection request",
          body: "Someone from " + (await tx.event.findUnique({ where: { id: input.eventId }, select: { name: true } }))?.name + " wants to connect.",
          entityType: "CONNECTION_REQUEST", entityId: item.id },
      });
      return item;
    });
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Invalid connection request." }, { status: 400 });
    return NextResponse.json({ error: "Unable to send the connection request." }, { status: 500 });
  }
}
