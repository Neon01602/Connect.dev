import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 const event=await prisma.event.findUnique({where:{id:eventId},include:{
  participations:{where:{status:"ACTIVE"},orderBy:{joinedAt:"desc"},include:{user:{select:{id:true,profile:{select:{displayName:true,headline:true,organisation:true,avatarUrl:true}}}},responses:{select:{submittedAt:true}},intentions:{include:{intention:true}}}},
  _count:{select:{participations:true,requests:true}},
 }});
 if(!event)return NextResponse.json({error:"Event not found."},{status:404});
 if(event.createdById!==user.id)return NextResponse.json({error:"Only the event creator can manage it."},{status:403});
 const {accessCodeHash:_hash,qrPayload,...safe}=event;
 const pendingRequests=await prisma.connectionRequest.count({where:{eventId,status:"PENDING"}});
 return NextResponse.json({event:safe,stats:{
  participants:event._count.participations,
  questionnaireCompleted:event.participations.filter(p=>p.questionnaireCompletedAt).length,
  intentionsCompleted:event.participations.filter(p=>p.intentionsCompletedAt).length,
  pendingRequests,
 }});
}
export async function PATCH(request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 const event=await prisma.event.findUnique({where:{id:eventId},select:{createdById:true,status:true}});
 if(!event)return NextResponse.json({error:"Event not found."},{status:404});
 if(event.createdById!==user.id)return NextResponse.json({error:"Only the event creator can manage it."},{status:403});
 try{
  const {action}=z.object({action:z.enum(["OPEN_JOINING","CLOSE_JOINING","MARK_LIVE","COMPLETE","CANCEL"])}).parse(await request.json());
  const data=action==="OPEN_JOINING"?{joiningStatus:"OPEN" as const}:action==="CLOSE_JOINING"?{joiningStatus:"CLOSED" as const}:action==="MARK_LIVE"?{status:"LIVE" as const}:action==="COMPLETE"?{status:"COMPLETED" as const}: {status:"CANCELLED" as const,joiningStatus:"CLOSED" as const};
  const updated=await prisma.event.update({where:{id:eventId},data});
  return NextResponse.json({event:{id:updated.id,status:updated.status,joiningStatus:updated.joiningStatus}});
 }catch(error){if(error instanceof z.ZodError)return NextResponse.json({error:"Invalid management action."},{status:400});return NextResponse.json({error:"Unable to update event."},{status:500});}
}
