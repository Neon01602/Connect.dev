import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const intentions = [
    ["CO_FOUNDERS", "Find co-founders"], ["COLLABORATORS", "Find collaborators"],
    ["FRIENDS", "Make friends"], ["MENTORS", "Find mentors"],
    ["OPPORTUNITIES", "Explore opportunities"]
  ];
  for (const [code, label] of intentions) await prisma.networkingIntention.upsert({ where: { code }, update: { label, active: true }, create: { code, label } });
  const criteria = [
    ["SHARED_INTERESTS", "Shared interests", 25],
    ["COMPLEMENTARY_SKILLS", "Complementary skills", 25],
    ["NETWORKING_GOALS", "Networking goals", 30],
    ["QUESTIONNAIRE_COMPATIBILITY", "Questionnaire compatibility", 20]
  ] as const;
  for (const [code, label, weight] of criteria) await prisma.matchingCriterion.upsert({ where: { code }, update: { label, defaultWeight: weight }, create: { code, label, defaultWeight: weight } });
  console.log("Connect.dev reference data seeded.");
}
main().catch(error => { console.error(error); process.exit(1); }).finally(() => prisma.$disconnect());
