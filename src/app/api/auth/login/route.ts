import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";
export async function POST(request: Request) {
  try {
    const input = z.object({ email: z.email(), password: z.string().min(1) }).parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || user.status !== "ACTIVE" || !verifyPassword(input.password, user.passwordHash)) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, email: user.email } });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
