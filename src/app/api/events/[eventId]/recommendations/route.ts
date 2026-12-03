import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MAX_SYNCHRONOUS_CANDIDATES = 500;
const norm = (value: string) => value.trim().toLocaleLowerCase();
const similarity = (leftValues: string[], rightValues: string[]) => {
  const left = new Set(leftValues.map(norm).filter(Boolean));
  const right = new Set(rightValues.map(norm).filter(Boolean));
  if (!left.size || !right.size) return { score: 0, shared: [] as string[] };
  const shared = [...left].filter(value => right.has(value));
  return { score: shared.length / Math.max(left.size, right.size), shared };
};

export async function POST(_request: Request, context: { params: Promise<{ eventId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { eventId } = await context.params;

  const own = await prisma.eventParticipation.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
    include: {
      intentions: { include: { intention: true } },
      responses: {
        include: {
          answers: {
            include: { selections: { include: { option: true } } },
          },
        },
      },
    },
  });
  if (!own || own.status !== "ACTIVE") return NextResponse.json({ error: "Join this event first." }, { status: 403 });
  if (!own.intentionsCompletedAt) return NextResponse.json({ error: "Complete your networking intentions first." }, { status: 409 });

  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });

  const [ownProfile, participants] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id }, include: { skills: true, interests: true } }),
    prisma.eventParticipation.findMany({
      where: { eventId, status: "ACTIVE", userId: { not: user.id }, intentionsCompletedAt: { not: null } },
      take: MAX_SYNCHRONOUS_CANDIDATES + 1,
      include: {
        user: { include: { profile: { include: { skills: true, interests: true } } } },
        intentions: { include: { intention: true } },
        responses: {
          include: {
            answers: {
              include: { selections: { include: { option: true } } },
            },
          },
        },
      },
    }),
  ]);

  if (participants.length > MAX_SYNCHRONOUS_CANDIDATES) {
    return NextResponse.json({
      error: "This event has more participants than the synchronous matching limit. Matching needs to run as a background job.",
      maximumCandidates: MAX_SYNCHRONOUS_CANDIDATES,
    }, { status: 409 });
  }

  const eligible = participants.filter(participant => participant.user.profile?.discoverable);
  const ownIntentions = own.intentions.map(item => item.intention.code);
  const ownAnswers = own.responses.flatMap(response =>
    response.answers.flatMap(answer => [answer.textValue || "", ...answer.selections.map(selection => selection.option.label)])
  );
  const criteria = await prisma.matchingCriterion.findMany();
  const configuration = await prisma.matchingConfiguration.upsert({
    where: { eventId_version: { eventId, version: 1 } },
    create: { eventId, version: 1, criteria: { create: criteria.map(item => ({
      criterionId: item.id, weight: item.defaultWeight, enabled: true,
    })) } },
    update: {},
    include: { criteria: { include: { criterion: true } } },
  });
  const configuredWeights = new Map(configuration.criteria.map(item => [
    item.criterion.code, { weight: Number(item.weight), enabled: item.enabled },
  ]));
  const weights = [
    { code: "COMPLEMENTARY_SKILLS", fallback: 25 },
    { code: "SHARED_INTERESTS", fallback: 25 },
    { code: "NETWORKING_GOALS", fallback: 30 },
    { code: "QUESTIONNAIRE_COMPATIBILITY", fallback: 20 },
  ];

  const scored = eligible.map(target => {
    const profile = target.user.profile!;
    const skill = similarity(ownProfile?.skills.map(item => item.name) ?? [], profile.skills.map(item => item.name));
    const interest = similarity(ownProfile?.interests.map(item => item.name) ?? [], profile.interests.map(item => item.name));
    const goals = similarity(ownIntentions, target.intentions.map(item => item.intention.code));
    const targetAnswers = target.responses.flatMap(response =>
      response.answers.flatMap(answer => [answer.textValue || "", ...answer.selections.map(selection => selection.option.label)])
    );
    const questionnaire = similarity(ownAnswers, targetAnswers);
    const rawScores: Record<string, number> = {
      COMPLEMENTARY_SKILLS: skill.score,
      SHARED_INTERESTS: interest.score,
      NETWORKING_GOALS: goals.score,
      QUESTIONNAIRE_COMPATIBILITY: questionnaire.score,
    };
    const enabledParts = weights.flatMap(item => {
      const configured = configuredWeights.get(item.code);
      const enabled = configured?.enabled ?? true;
      const weight = configured?.weight ?? item.fallback;
      return enabled && weight > 0 ? [{ score: rawScores[item.code], weight }] : [];
    });
    const totalWeight = enabledParts.reduce((sum, item) => sum + item.weight, 0);
    const score = totalWeight
      ? Math.round(enabledParts.reduce((sum, item) => sum + item.score * item.weight, 0) / totalWeight * 100)
      : 0;
    const reasons = [
      ...skill.shared.slice(0, 2).map(value => "Shared skill: " + value),
      ...interest.shared.slice(0, 2).map(value => "Shared interest: " + value),
      ...goals.shared.slice(0, 2).map(value => "Shared networking goal: " + value),
      ...(questionnaire.shared.length ? ["Compatible questionnaire responses"] : []),
    ];
    return {
      participationId: target.id, userId: target.userId, score,
      reasons: reasons.slice(0, 5), profile,
    };
  }).filter(item => item.score >= 15).sort((left, right) => right.score - left.score);

  const run = await prisma.matchingRun.create({
    data: { eventId, configurationId: configuration.id, algorithmVersion: "v2", status: "COMPLETED", completedAt: new Date() },
  });
  if (scored.length) {
    await prisma.recommendation.createMany({
      data: scored.map((item, index) => ({
        matchingRunId: run.id, sourceParticipationId: own.id,
        targetParticipationId: item.participationId, score: item.score,
        rank: index + 1, reasonSummary: item.reasons.join(" · "),
      })),
    });
  }

  return NextResponse.json({
    runId: run.id, count: scored.length,
    recommendations: scored.map((item, index) => ({
      userId: item.userId, rank: index + 1, score: item.score, reasons: item.reasons,
      displayName: item.profile.displayName, headline: item.profile.headline || "",
      organisation: item.profile.organisation || "", location: item.profile.location || "",
      avatarUrl: item.profile.avatarUrl,
    })),
  });
}

export async function GET(_request: Request, context: { params: Promise<{ eventId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { eventId } = await context.params;
  const participation = await prisma.eventParticipation.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
    select: { id: true, status: true },
  });
  if (!participation || participation.status !== "ACTIVE") {
    return NextResponse.json({ error: "Join this event first." }, { status: 403 });
  }
  const latest = await prisma.matchingRun.findFirst({
    where: { eventId, recommendations: { some: { sourceParticipationId: participation.id } } },
    orderBy: { startedAt: "desc" },
  });
  if (!latest) return NextResponse.json({ recommendations: [] });

  const rows = await prisma.recommendation.findMany({
    where: { matchingRunId: latest.id, sourceParticipationId: participation.id },
    orderBy: { rank: "asc" },
    include: { target: { include: { user: { include: { profile: true } } } } },
  });
  return NextResponse.json({
    recommendations: rows.map(row => ({
      userId: row.target.userId, rank: row.rank, score: Number(row.score),
      reasons: row.reasonSummary?.split(" · ") || [],
      displayName: row.target.user.profile?.displayName || "Connect.dev member",
      headline: row.target.user.profile?.headline || "",
      organisation: row.target.user.profile?.organisation || "",
      location: row.target.user.profile?.location || "",
      avatarUrl: row.target.user.profile?.avatarUrl || null,
    })),
  });
}
