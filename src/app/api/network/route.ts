import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const normalise = (value: string) => value.trim().toLocaleLowerCase();
const overlapScore = (left: string[], right: string[]) => {
  const a = new Set(left.map(normalise).filter(Boolean));
  const b = new Set(right.map(normalise).filter(Boolean));
  if (!a.size || !b.size) return 0;
  const shared = [...a].filter(item => b.has(item));
  return { count: shared.length, ratio: shared.length / Math.max(a.size, b.size), shared };
};

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const participations = await prisma.eventParticipation.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: {
      event: {
        include: {
          participations: {
            where: { status: "ACTIVE" },
            include: {
              user: { include: { profile: { include: { skills: true, interests: true } } } },
              intentions: { include: { intention: true } },
              responses: { include: { answers: { include: { selections: { include: { option: true } } } } } },
            },
          },
        },
      },
    },
  });

  const ownProfile = await prisma.profile.findUnique({
    where: { userId: user.id }, include: { skills: true, interests: true },
  });
  const ownSkills = ownProfile?.skills.map(item => item.name) ?? [];
  const ownInterests = ownProfile?.interests.map(item => item.name) ?? [];
  const ownParticipationDetails = await prisma.eventParticipation.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: { intentions: { include: { intention: true } }, responses: { include: { answers: { include: { selections: { include: { option: true } } } } } } },
  });
  const ownByEvent = new Map(ownParticipationDetails.map(item => [item.eventId, item]));

  const mutuals = new Map<string, {
    userId: string; displayName: string; headline: string; organisation: string;
    location: string; avatarUrl: string | null; skills: string[]; interests: string[];
    score: number; reasons: string[]; eventId: string; eventName: string;
  }>();

  for (const ownParticipation of participations) {
    for (const other of ownParticipation.event.participations) {
      if (other.userId === user.id) continue;
      const profile = other.user.profile;
      if (!profile || !profile.discoverable) continue;
      const skills = profile.skills.map(item => item.name);
      const interests = profile.interests.map(item => item.name);
      const skillMatch = overlapScore(ownSkills, skills);
      const interestMatch = overlapScore(ownInterests, interests);
      const sameOrganisation = Boolean(ownProfile?.organisation && profile.organisation &&
        normalise(ownProfile.organisation) === normalise(profile.organisation));
      const skillPoints = typeof skillMatch === "object" ? skillMatch.ratio * 50 : 0;
      const interestPoints = typeof interestMatch === "object" ? interestMatch.ratio * 40 : 0;
      const ownEventParticipation = ownByEvent.get(ownParticipation.eventId);
      const ownGoals = ownEventParticipation?.intentions.map(item => item.intention.code) ?? [];
      const otherGoals = other.intentions.map(item => item.intention.code);
      const goalMatch = overlapScore(ownGoals, otherGoals);
      const ownAnswers = ownEventParticipation?.responses.flatMap(r => r.answers.flatMap(a => [a.textValue || "", ...a.selections.map(s => s.option.label)])) ?? [];
      const otherAnswers = other.responses.flatMap(r => r.answers.flatMap(a => [a.textValue || "", ...a.selections.map(s => s.option.label)]));
      const answerMatch = overlapScore(ownAnswers, otherAnswers);
      const score = Math.round(skillPoints * 0.4 + interestPoints * 0.3 +
        (typeof goalMatch === "object" ? goalMatch.ratio * 20 : 0) +
        (typeof answerMatch === "object" ? answerMatch.ratio * 10 : 0) +
        (sameOrganisation ? 5 : 0));
      if (score < 15) continue;

      const low = [ownParticipation.id, other.id].sort()[0];
      const high = [ownParticipation.id, other.id].sort()[1];
      await prisma.mutualMatch.upsert({
        where: { eventId_participantLow_participantHigh: {
          eventId: ownParticipation.eventId, participantLow: low, participantHigh: high,
        } },
        create: { eventId: ownParticipation.eventId, participantLow: low, participantHigh: high, score },
        update: { score, detectedAt: new Date() },
      });

      const reasons = [
        ...(typeof skillMatch === "object" ? skillMatch.shared.map(item => "Shared skill: " + item) : []),
        ...(typeof interestMatch === "object" ? interestMatch.shared.map(item => "Shared interest: " + item) : []),
        ...(typeof goalMatch === "object" ? goalMatch.shared.map(item => "Shared networking goal: " + item) : []),
        ...(typeof answerMatch === "object" && answerMatch.shared.length ? ["Compatible questionnaire answers"] : []),
        ...(sameOrganisation ? ["Same organisation"] : []),
      ].slice(0, 4);
      const previous = mutuals.get(other.userId);
      if (!previous || score > previous.score) {
        mutuals.set(other.userId, {
          userId: other.userId, displayName: profile.displayName,
          headline: profile.headline || "", organisation: profile.organisation || "",
          location: profile.location || "", avatarUrl: profile.avatarUrl,
          skills, interests, score, reasons,
          eventId: ownParticipation.eventId, eventName: ownParticipation.event.name,
        });
      }
    }
  }

  const [incomingRequests, outgoingRequests, connections] = await Promise.all([
    prisma.connectionRequest.findMany({
      where: { receiverId: user.id, status: "PENDING" },
      include: { sender: { include: { profile: true } }, event: { select: { id: true, name: true } }, dismissal: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.connectionRequest.findMany({
      where: { senderId: user.id, status: "PENDING" },
      include: { receiver: { include: { profile: true } }, event: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.connection.findMany({
      where: { status: "ACTIVE", OR: [{ userLowId: user.id }, { userHighId: user.id }] },
      include: { request: { include: { event: { select: { id: true, name: true } } } } },
      orderBy: { connectedAt: "desc" },
    }),
  ]);

  const connectedIds = new Set(connections.map(item => item.userLowId === user.id ? item.userHighId : item.userLowId));
  return NextResponse.json({
    mutuals: [...mutuals.values()].filter(item => !connectedIds.has(item.userId)),
    incomingRequests: incomingRequests.filter(item => !item.dismissal).map(item => ({
      id: item.id, message: item.message, createdAt: item.createdAt,
      person: { id: item.sender.id, displayName: item.sender.profile?.displayName || "Connect.dev member",
        headline: item.sender.profile?.headline || "", avatarUrl: item.sender.profile?.avatarUrl || null },
      event: item.event,
    })),
    outgoingRequests: outgoingRequests.map(item => ({
      id: item.id, message: item.message, createdAt: item.createdAt,
      person: { id: item.receiver.id, displayName: item.receiver.profile?.displayName || "Connect.dev member",
        headline: item.receiver.profile?.headline || "", avatarUrl: item.receiver.profile?.avatarUrl || null },
      event: item.event,
    })),
    connections: await Promise.all(connections.map(async item => {
      const otherId = item.userLowId === user.id ? item.userHighId : item.userLowId;
      const other = await prisma.user.findUnique({ where: { id: otherId }, include: { profile: true } });
      return {
        id: item.id, connectedAt: item.connectedAt,
        person: { id: otherId, displayName: other?.profile?.displayName || "Connect.dev member",
          headline: other?.profile?.headline || "", organisation: other?.profile?.organisation || "",
          location: other?.profile?.location || "", avatarUrl: other?.profile?.avatarUrl || null },
        event: { id: item.request.event.id, name: item.request.event.name },
      };
    })),
  });
}
