import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(3).max(120),
  category: z.string().trim().min(2).max(60),
  description: z.string().max(3000),
  theme: z.string().max(120).optional(),
  motto: z.string().max(180).optional(),
  objectives: z.string().max(1500).optional(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  format: z.enum(["ONLINE","OFFLINE","HYBRID"]),
  venue: z.string().max(180).optional(),
  attendanceUrl: z.union([z.url(),z.literal("")]).optional(),
  capacity: z.number().int().min(1).max(10000).nullable().optional(),
  visibility: z.enum(["PUBLIC","PRIVATE"]),
  joiningPermission: z.enum(["CODE","APPROVAL"]),
  joiningStatus: z.enum(["NOT_YET_OPEN","OPEN","CLOSED"]),
  branding: z.object({
    logoUrl: z.union([z.url(),z.literal("")]).optional(),
    bannerUrl: z.union([z.url(),z.literal("")]).optional(),
    primary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }).optional(),
  sessions: z.array(z.object({
    title: z.string().trim().min(2).max(120),
    description: z.string().max(1000).optional(),
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime(),
    speaker: z.string().max(120).optional(),
  })).max(50).default([]),
  intentions: z.array(z.string().uuid()).max(10).default([]),
  matchingWeights: z.object({
    SHARED_INTERESTS:z.number().min(0).max(100),
    COMPLEMENTARY_SKILLS:z.number().min(0).max(100),
    NETWORKING_GOALS:z.number().min(0).max(100),
    QUESTIONNAIRE_COMPATIBILITY:z.number().min(0).max(100),
  }).optional(),
}).refine(v => new Date(v.endsAt)>new Date(v.startsAt),{message:"Event end must be after its start."});

export async function GET(_request:Request,context:{params:Promise<{eventId:string}>}) {
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
  const {eventId}=await context.params;
  const event=await prisma.event.findUnique({
    where:{id:eventId},
    include:{branding:true,sessions:{orderBy:{sortOrder:"asc"}},intentions:{include:{intention:true}},questionnaires:{where:{status:"PUBLISHED"},orderBy:{version:"desc"},take:1,include:{questions:{orderBy:{sortOrder:"asc"},include:{options:{orderBy:{sortOrder:"asc"}}}}}},_count:{select:{participations:true}}},
  });
  if(!event)return NextResponse.json({error:"Event not found."},{status:404});
  if(event.status==="DRAFT"&&event.createdById!==user.id)return NextResponse.json({error:"Event not found."},{status:404});
  const participation=await prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId,userId:user.id}}});
  if(event.createdById!==user.id && (!participation || participation.status!=="ACTIVE") && event.visibility==="PRIVATE")return NextResponse.json({error:"You do not have access to this event."},{status:403});
  const availableIntentions=await prisma.networkingIntention.findMany({where:{active:true},orderBy:{label:"asc"}});
  const {accessCodeHash: _hash, qrPayload, ...safeEvent}=event;
  return NextResponse.json({event:{...safeEvent,accessCode:event.createdById===user.id?qrPayload:null,participation},availableIntentions});
}

export async function PATCH(request:Request,context:{params:Promise<{eventId:string}>}) {
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
  const {eventId}=await context.params;
  const event=await prisma.event.findUnique({where:{id:eventId},select:{createdById:true,status:true}});
  if(!event)return NextResponse.json({error:"Event not found."},{status:404});
  if(event.createdById!==user.id)return NextResponse.json({error:"Only the event creator can edit this event."},{status:403});
  if(event.status!=="DRAFT")return NextResponse.json({error:"Published events cannot be edited from the setup wizard."},{status:409});
  try{
    const input=schema.parse(await request.json());
    if(input.sessions.some(s=>new Date(s.endsAt)<=new Date(s.startsAt)))return NextResponse.json({error:"Every agenda session must end after it starts."},{status:400});
    await prisma.$transaction(async tx=>{
      await tx.event.update({where:{id:eventId},data:{
        name:input.name,category:input.category,description:input.description,theme:input.theme||null,
        motto:input.motto||null,objectives:input.objectives||null,startsAt:new Date(input.startsAt),
        endsAt:new Date(input.endsAt),format:input.format,venue:input.venue||null,
        attendanceUrl:input.attendanceUrl||null,capacity:input.capacity??null,visibility:input.visibility,
        joiningPermission:input.joiningPermission,joiningStatus:input.joiningStatus,
      }});
      await tx.eventBranding.upsert({where:{eventId},create:{eventId,...input.branding},update:{...input.branding}});
      await tx.agendaSession.deleteMany({where:{eventId}});
      if(input.sessions.length)await tx.agendaSession.createMany({data:input.sessions.map((s,index)=>({
        eventId,title:s.title,description:s.description||null,startsAt:new Date(s.startsAt),
        endsAt:new Date(s.endsAt),speaker:s.speaker||null,sortOrder:index,
      }))});
      await tx.eventIntention.deleteMany({where:{eventId}});
      if(input.intentions.length)await tx.eventIntention.createMany({data:[...new Set(input.intentions)].map(intentionId=>({eventId,intentionId}))});
      const configuredWeights=input.matchingWeights;
      if(configuredWeights){
        const criteria=await tx.matchingCriterion.findMany({where:{code:{in:Object.keys(configuredWeights)}}});
        const configuration=await tx.matchingConfiguration.upsert({
          where:{eventId_version:{eventId,version:1}},
          create:{eventId,version:1,criteria:{create:criteria.map(item=>({criterionId:item.id,weight:configuredWeights[item.code as keyof typeof configuredWeights]??0,enabled:(configuredWeights[item.code as keyof typeof configuredWeights]??0)>0}))}},
          update:{},
        });
        for(const item of criteria){
          const weight=configuredWeights[item.code as keyof typeof configuredWeights]??0;
          await tx.configurationCriterion.upsert({
            where:{configurationId_criterionId:{configurationId:configuration.id,criterionId:item.id}},
            create:{configurationId:configuration.id,criterionId:item.id,weight,enabled:weight>0},
            update:{weight,enabled:weight>0},
          });
        }
      }
    }, { maxWait: 10000, timeout: 20000 });
    return NextResponse.json({message:"Event setup saved."});
  }catch(error){
    if(error instanceof z.ZodError)return NextResponse.json({error:error.issues[0]?.message||"Invalid event setup."},{status:400});
    return NextResponse.json({error:"Unable to save event setup."},{status:500});
  }
}
