import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, context: { params: Promise<{ requestId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { requestId } = await context.params;
  try {
    const { action } = z.object({ action: z.enum(["ACCEPT", "DECLINE", "WITHDRAW", "DISMISS"]) }).parse(await request.json());
    const item = await prisma.connectionRequest.findUnique({ where: { id: requestId } });
    if (!item || item.status !== "PENDING") return NextResponse.json({ error: "This request is no longer pending." }, { status: 404 });
    if (action === "WITHDRAW" ? item.senderId !== user.id : item.receiverId !== user.id) {
      return NextResponse.json({ error: "You are not allowed to update this request." }, { status: 403 });
    }

    if (action === "DISMISS") {
      await prisma.requestDismissal.upsert({
        where: { requestId: item.id },
        create: { requestId: item.id, userId: user.id },
        update: { dismissedAt: new Date() },
      });
      return NextResponse.json({ message: "Request hidden from your inbox. It remains pending." });
    }

    await prisma.$transaction(async tx => {
      const status = action === "ACCEPT" ? "ACCEPTED" : action === "DECLINE" ? "DECLINED" : "WITHDRAWN";
      await tx.connectionRequest.update({ where: { id: item.id }, data: { status, respondedAt: new Date() } });
      if (action === "ACCEPT") {
        const [userLowId, userHighId] = [item.senderId, item.receiverId].sort();
        await tx.connection.upsert({
          where: { userLowId_userHighId: { userLowId, userHighId } },
          create: { userLowId, userHighId, originatingEventId: item.eventId, requestId: item.id, status: "ACTIVE" },
          update: { originatingEventId: item.eventId, requestId: item.id, status: "ACTIVE", removedAt: null, connectedAt: new Date() },
        });
      }
      const notifyUserId = action === "WITHDRAW" ? item.receiverId : item.senderId;
      const title = action === "ACCEPT" ? "Connection request accepted" :
        action === "DECLINE" ? "Connection request declined" : "Connection request withdrawn";
      await tx.notification.create({
        data: { userId: notifyUserId, type: "CONNECTION_REQUEST_UPDATE", title,
          body: action === "ACCEPT" ? "Your connection request was accepted." :
            action === "DECLINE" ? "Your connection request was declined." : "A connection request was withdrawn.",
          entityType: "CONNECTION_REQUEST", entityId: item.id },
      });
    });
    return NextResponse.json({ message: action === "ACCEPT" ? "You are now connected." : "Request updated." });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Choose a valid request action." }, { status: 400 });
    return NextResponse.json({ error: "Unable to update this request." }, { status: 500 });
  }
}
