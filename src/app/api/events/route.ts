import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";
const schema = z.object({
  name: z.string().trim().min(3).max(120),
  category: z.string().min(2).max(60),
  description: z.string().max(3000).default(""),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  format: z.enum(["ONLINE","OFFLINE","HYBRID"]),
  venue: z.string().max(180).optional(),
  capacity: z.number().int().min(1).max(10000).optional()
}).refine(v => new Date(v.endsAt) > new Date(v.startsAt), { message: "Event end must be after its start." });
export async function GET() {
  const events = await prisma.event.findMany({ where: { status: { in: ["PUBLISHED","LIVE"] }, visibility: "PUBLIC" }, include: { _count: { select: { participations: true } } }, orderBy: { startsAt: "asc" }, take: 50 });
  return NextResponse.json({ events });
}
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const input = schema.parse(await request.json());
    const base = slugify(input.name) || "event";
    const slug = base + "-" + crypto.randomUUID().slice(0,8);
    const event = await prisma.event.create({ data: { ...input, startsAt: new Date(input.startsAt), endsAt: new Date(input.endsAt), slug, createdById: user.id, status: "DRAFT" } });
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid event." }, { status: 400 });
    return NextResponse.json({ error: "Unable to create event." }, { status: 500 });
  }
}
