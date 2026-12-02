import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  designation: z.string().trim().max(120).default(""),
  organisation: z.string().trim().max(120).default(""),
  location: z.string().trim().max(120).default(""),
  about: z.string().trim().max(500).default(""),
  avatarUrl: z.union([z.url(), z.literal("")]).default(""),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  interests: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  recentWorks: z.array(z.string().trim().min(1).max(180)).max(20).default([]),
  achievements: z.array(z.string().trim().min(1).max(180)).max(20).default([]),
  discoverable: z.boolean().optional(),
  emailVisible: z.boolean().optional(),
  links: z.array(z.object({
    platform: z.string().trim().min(1).max(40),
    url: z.url().refine(value => { try { return ["https:", "http:"].includes(new URL(value).protocol); } catch { return false; } }, "Link must use HTTP or HTTPS."),
  })).max(10).default([]),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const [profile, connections, eventsAttended] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId: user.id },
      include: { skills: true, interests: true, links: true },
    }),
    prisma.connection.count({ where: { status: "ACTIVE", OR: [{ userLowId: user.id }, { userHighId: user.id }] } }),
    prisma.eventParticipation.count({ where: { userId: user.id, status: "ACTIVE" } }),
  ]);
  return NextResponse.json({
    profile: profile ? {
      displayName: profile.displayName,
      designation: profile.headline || "",
      organisation: profile.organisation || "",
      location: profile.location || "",
      about: profile.about || "",
      avatarUrl: profile.avatarUrl || "",
      discoverable: profile.discoverable,
      emailVisible: profile.emailVisible,
      recentWorks: profile.recentWorks,
      achievements: profile.achievements,
      skills: profile.skills.map(item => item.name),
      interests: profile.interests.map(item => item.name),
      links: profile.links.map(({ platform, url }) => ({ platform, url })),
      networkOverview: { connections, eventsAttended },
    } : null,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const input = profileSchema.parse(await request.json());
    const profile = await prisma.profile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        displayName: input.displayName,
        headline: input.designation || null,
        organisation: input.organisation || null,
        location: input.location || null,
        about: input.about || null,
        avatarUrl: input.avatarUrl || null,
        recentWorks: input.recentWorks,
        achievements: input.achievements,
        ...(input.discoverable !== undefined ? { discoverable: input.discoverable } : {}),
        ...(input.emailVisible !== undefined ? { emailVisible: input.emailVisible } : {}),
      },
      update: {
        displayName: input.displayName,
        headline: input.designation || null,
        organisation: input.organisation || null,
        location: input.location || null,
        about: input.about || null,
        avatarUrl: input.avatarUrl || null,
        recentWorks: input.recentWorks,
        achievements: input.achievements,
        ...(input.discoverable !== undefined ? { discoverable: input.discoverable } : {}),
        ...(input.emailVisible !== undefined ? { emailVisible: input.emailVisible } : {}),
      },
      select: { id: true },
    });
    await prisma.$transaction([
      prisma.profileSkill.deleteMany({ where: { profileId: profile.id } }),
      prisma.profileInterest.deleteMany({ where: { profileId: profile.id } }),
      prisma.socialLink.deleteMany({ where: { profileId: profile.id } }),
      ...(input.skills.length ? [prisma.profileSkill.createMany({ data: [...new Set(input.skills)].map(name => ({ profileId: profile.id, name })) })] : []),
      ...(input.interests.length ? [prisma.profileInterest.createMany({ data: [...new Set(input.interests)].map(name => ({ profileId: profile.id, name })) })] : []),
      ...(input.links.length ? [prisma.socialLink.createMany({ data: input.links.map(link => ({ profileId: profile.id, platform: link.platform, url: link.url })) })] : []),
    ]);
    return NextResponse.json({ message: "Profile updated successfully." });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid profile details." }, { status: 400 });
    return NextResponse.json({ error: "Unable to update your profile." }, { status: 500 });
  }
}
