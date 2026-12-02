import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const norm=(v:string)=>v.trim().toLocaleLowerCase();
const similarity=(a:string[],b:string[])=>{
 const left=new Set(a.map(norm).filter(Boolean)),right=new Set(b.map(norm).filter(Boolean));
 if(!left.size||!right.size)return {score:0,shared:[] as string[]};
 const shared=[...left].filter(x=>right.has(x));
 return {score:shared.length/Math.max(left.size,right.size),shared};
};

export async function POST(_request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 const own=await prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId,userId:user.id}},include:{intentions:{include:{intention:true}},responses:{include:{answers:{include:{selections:{include:{option:true}}}}}}}});
 if(!own||own.status!=="ACTIVE")return NextResponse.json({error:"Join this event first."},{status:403});
 if(!own.intentionsCompletedAt)return NextResponse.json({error:"Complete your networking intentions first."},{status:409});
 const event=await prisma.event.findUnique({where:{id:eventId},select:{name:true,createdById:true}});
 if(!event)return NextResponse.json({error:"Event not found."},{status:404});
 const ownProfile=await prisma.profile.findUnique({where:{userId:user.id},include:{skills:true,interests:true}});
 const ownIntentions=own.intentions.map(x=>x.intention.code);
 const ownAnswers=own.responses.flatMap(r=>r.answers.flatMap(a=>[a.textValue||"",...a.selections.map(s=>s.option.label)]));
 const participants=await prisma.eventParticipation.findMany({
  where:{eventId,status:"ACTIVE",userId:{not:user.id},questionnaireCompletedAt:{not:null},intentionsCompletedAt:{not:null}},
  include:{user:{include:{profile:{include:{skills:true,interests:true}}}},intentions:{include:{intention:true}},responses:{include:{answers:{include:{selections:{include:{option:true}}}}}}},
 });
 const eligible=participants.filter(p=>p.user.profile?.discoverable);
 const criteria=await prisma.matchingCriterion.findMany();
 const configuration=await prisma.matchingConfiguration.upsert({
  where:{eventId_version:{eventId,version:1}},
  create:{eventId,version:1,criteria:{create:criteria.map(c=>({criterionId:c.id,weight:c.defaultWeight,enabled:true}))}},
  update:{},
  include:{criteria:{include:{criterion:true}}},
 });
 const weights=new Map(configuration.criteria.map(c=>[c.criterion.code,Number(c.weight)]));
 const run=await prisma.matchingRun.create({data:{eventId,configurationId:configuration.id,algorithmVersion:"v2",status:"COMPLETED",completedAt:new Date()}});
 const scored=eligible.map(target=>{
  const profile=target.user.profile!;
  const skill=similarity(ownProfile?.skills.map(x=>x.name)||[],profile.skills.map(x=>x.name));
  const interest=similarity(ownProfile?.interests.map(x=>x.name)||[],profile.interests.map(x=>x.name));
  const goals=similarity(ownIntentions,target.intentions.map(x=>x.intention.code));
  const targetAnswers=target.responses.flatMap(r=>r.answers.flatMap(a=>[a.textValue||"",...a.selections.map(s=>s.option.label)]));
  const questionnaire=similarity(ownAnswers,targetAnswers);
  const parts=[
   {code:"COMPLEMENTARY_SKILLS",score:skill.score,weight:weights.get("COMPLEMENTARY_SKILLS")??25,shared:skill.shared},
   {code:"SHARED_INTERESTS",score:interest.score,weight:weights.get("SHARED_INTERESTS")??25,shared:interest.shared},
   {code:"NETWORKING_GOALS",score:goals.score,weight:weights.get("NETWORKING_GOALS")??30,shared:goals.shared},
   {code:"QUESTIONNAIRE_COMPATIBILITY",score:questionnaire.score,weight:weights.get("QUESTIONNAIRE_COMPATIBILITY")??20,shared:questionnaire.shared},
  ];
  const enabledWeight=parts.reduce((s,p)=>s+p.weight,0);
  const score=enabledWeight?Math.round(parts.reduce((s,p)=>s+p.score*p.weight,0)/enabledWeight*100):0;
  const reasons=[
   ...skill.shared.slice(0,2).map(x=>"Shared skill: "+x),
   ...interest.shared.slice(0,2).map(x=>"Shared interest: "+x),
   ...goals.shared.slice(0,2).map(x=>"Shared networking goal: "+x),
   ...(questionnaire.shared.length?["Compatible questionnaire responses"]:[]),
  ];
  return {participationId:target.id,userId:target.userId,score,reasons:reasons.slice(0,5),profile};
 }).filter(x=>x.score>=15).sort((a,b)=>b.score-a.score);
 await prisma.$transaction(scored.map((item,index)=>prisma.recommendation.upsert({
  where:{matchingRunId_sourceParticipationId_targetParticipationId:{matchingRunId:run.id,sourceParticipationId:own.id,targetParticipationId:item.participationId}},
  create:{matchingRunId:run.id,sourceParticipationId:own.id,targetParticipationId:item.participationId,score:item.score,rank:index+1,reasonSummary:item.reasons.join(" · ")},
  update:{score:item.score,rank:index+1,reasonSummary:item.reasons.join(" · ")},
 })));
 return NextResponse.json({runId:run.id,count:scored.length,recommendations:scored.map((x,index)=>({
  userId:x.userId,rank:index+1,score:x.score,reasons:x.reasons,
  displayName:x.profile.displayName,headline:x.profile.headline||"",organisation:x.profile.organisation||"",
  location:x.profile.location||"",avatarUrl:x.profile.avatarUrl,
 } ))});
}

export async function GET(_request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 const participation=await prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId,userId:user.id}}});
 if(!participation)return NextResponse.json({error:"Join this event first."},{status:403});
 const latest=await prisma.matchingRun.findFirst({where:{eventId,recommendations:{some:{sourceParticipationId:participation.id}}},orderBy:{startedAt:"desc"}});
 if(!latest)return NextResponse.json({recommendations:[]});
 const rows=await prisma.recommendation.findMany({where:{matchingRunId:latest.id,sourceParticipationId:participation.id},orderBy:{rank:"asc"},include:{target:{include:{user:{include:{profile:true}}}}}});
 return NextResponse.json({recommendations:rows.map(r=>({
  userId:r.target.userId,rank:r.rank,score:Number(r.score),reasons:r.reasonSummary?.split(" · ")||[],
  displayName:r.target.user.profile?.displayName||"Connect.dev member",
  headline:r.target.user.profile?.headline||"",organisation:r.target.user.profile?.organisation||"",
  location:r.target.user.profile?.location||"",avatarUrl:r.target.user.profile?.avatarUrl||null,
 }))});
}
