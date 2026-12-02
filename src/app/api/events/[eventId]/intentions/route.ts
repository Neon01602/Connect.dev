import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 const participation=await prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId,userId:user.id}},include:{intentions:{include:{intention:true}}}});
 if(!participation||participation.status!=="ACTIVE")return NextResponse.json({error:"Active event participation required."},{status:403});
 const available=await prisma.eventIntention.findMany({where:{eventId},include:{intention:true}});
 return NextResponse.json({available:available.map(x=>x.intention),selected:participation.intentions.map(x=>x.intentionId),completedAt:participation.intentionsCompletedAt});
}
export async function PUT(request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 try{
  const {intentionIds}=z.object({intentionIds:z.array(z.string().uuid()).min(1).max(10)}).parse(await request.json());
  const participation=await prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId,userId:user.id}}});
  if(!participation||participation.status!=="ACTIVE")return NextResponse.json({error:"Active event participation required."},{status:403});
  const configured=await prisma.eventIntention.findMany({where:{eventId,intentionId:{in:intentionIds}},select:{intentionId:true}});
  if(configured.length!==new Set(intentionIds).size)return NextResponse.json({error:"One or more intentions are not enabled for this event."},{status:400});
  await prisma.$transaction(async tx=>{
   await tx.participationIntention.deleteMany({where:{participationId:participation.id}});
   await tx.participationIntention.createMany({data:[...new Set(intentionIds)].map(intentionId=>({participationId:participation.id,intentionId}))});
   await tx.eventParticipation.update({where:{id:participation.id},data:{intentionsCompletedAt:new Date()}});
  });
  return NextResponse.json({message:"Networking intentions saved."});
 }catch(error){if(error instanceof z.ZodError)return NextResponse.json({error:"Select at least one intention."},{status:400});return NextResponse.json({error:"Unable to save intentions."},{status:500});}
}
