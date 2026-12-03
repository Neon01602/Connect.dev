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

  const [participations, ownProfile] = await Promise.all([
    prisma.eventParticipation.findMany({
      where: { userId: user.id, status: "ACTIVE" },
      select: {
        id: true, eventId: true,
        intentions: { select: { intention: { select: { code: true } } } },
        responses: {
          select: {
            answers: {
              select: {
                textValue: true,
                selections: { select: { option: { select: { label: true } } } },
              },
            },
          },
        },
        event: {
          select: {
            name: true,
            participations: {
              where: { status: "ACTIVE" },
              select: {
                id: true, userId: true,
                user: { select: { profile: { select: {
                  displayName: true, headline: true, organisation: true, location: true,
                  avatarUrl: true, discoverable: true, skills: { select: { name: true } },
                  interests: { select: { name: true } },
                } } } },
                intentions: { select: { intention: { select: { code: true } } } },
                responses: {
                  select: {
                    answers: {
                      select: {
                        textValue: true,
                        selections: { select: { option: { select: { label: true } } } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.profile.findUnique({
      where: { userId: user.id },
      select: { organisation: true, skills: { select: { name: true } }, interests: { select: { name: true } } },
    }),
  ]);

  const ownSkills = ownProfile?.skills.map(item => item.name) ?? [];
  const ownInterests = ownProfile?.interests.map(item => item.name) ?? [];
  const mutuals = new Map<string, {
    userId: string; displayName: string; headline: string; organisation: string;
    location: string; avatarUrl: string | null; skills: string[]; interests: string[];
    score: number; reasons: string[]; eventId: string; eventName: string;
  }>();
  const mutualMatchRows = new Map<string, { eventId: string; participantLow: string; participantHigh: string; score: number }>();

  for (const ownParticipation of participations) {
    const ownGoals = ownParticipation.intentions.map(item => item.intention.code);
    const ownAnswers = ownParticipation.responses.flatMap(response =>
      response.answers.flatMap(answer => [answer.textValue || "", ...answer.selections.map(selection => selection.option.label)])
    );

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
      const goalMatch = overlapScore(ownGoals, other.intentions.map(item => item.intention.code));
      const otherAnswers = other.responses.flatMap(response =>
        response.answers.flatMap(answer => [answer.textValue || "", ...answer.selections.map(selection => selection.option.label)])
      );
      const answerMatch = overlapScore(ownAnswers, otherAnswers);
      const score = Math.round(
        (typeof skillMatch === "object" ? skillMatch.ratio * 25 : 0) +
        (typeof interestMatch === "object" ? interestMatch.ratio * 25 : 0) +
        (typeof goalMatch === "object" ? goalMatch.ratio * 30 : 0) +
        (typeof answerMatch === "object" ? answerMatch.ratio * 15 : 0) +
        (sameOrganisation ? 5 : 0)
      );
      if (score < 15) continue;

      const [participantLow, participantHigh] = [ownParticipation.id, other.id].sort();
      const mutualKey = ownParticipation.eventId + ":" + participantLow + ":" + participantHigh;
      mutualMatchRows.set(mutualKey, {
        eventId: ownParticipation.eventId, participantLow, participantHigh, score,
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

  // One bulk insert replaces a serial database upsert for every matched pair.
  // Existing rows are retained; they are used as a mutual-match existence signal.
  if (mutualMatchRows.size) {
    await prisma.mutualMatch.createMany({
      data: [...mutualMatchRows.values()],
      skipDuplicates: true,
    });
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

  // Fetch the other side of every connection in one query instead of N+1 lookups.
  const otherUserIds = [...new Set(connections.map(item =>
    item.userLowId === user.id ? item.userHighId : item.userLowId
  ))];
  const otherUsers = otherUserIds.length ? await prisma.user.findMany({
    where: { id: { in: otherUserIds } },
    select: { id: true, profile: { select: { displayName: true, headline: true, organisation: true, location: true, avatarUrl: true } } },
  }) : [];
  const otherUserById = new Map(otherUsers.map(item => [item.id, item]));
  const connectedIds = new Set(otherUserIds);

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
    connections: connections.map(item => {
      const otherId = item.userLowId === user.id ? item.userHighId : item.userLowId;
      const other = otherUserById.get(otherId);
      return {
        id: item.id, connectedAt: item.connectedAt,
        person: { id: otherId, displayName: other?.profile?.displayName || "Connect.dev member",
          headline: other?.profile?.headline || "", organisation: other?.profile?.organisation || "",
          location: other?.profile?.location || "", avatarUrl: other?.profile?.avatarUrl || null },
        event: { id: item.request.event.id, name: item.request.event.name },
      };
    }),
  });
}
