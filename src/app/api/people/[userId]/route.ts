import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request:Request,context:{params:Promise<{userId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {userId}=await context.params;
 if(userId===user.id)return NextResponse.json({error:"Use My Profile to view your own profile."},{status:400});
 const shared=await prisma.eventParticipation.findFirst({where:{userId,status:"ACTIVE",event:{participations:{some:{userId:user.id,status:"ACTIVE"}}}},select:{id:true,eventId:true,event:{select:{name:true}}}});
 if(!shared)return NextResponse.json({error:"You can view profiles of active participants in your events."},{status:403});
 const currentParticipation=await prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId:shared.eventId,userId:user.id}},select:{id:true}});
 const mutualMatch=currentParticipation?await prisma.mutualMatch.findFirst({where:{eventId:shared.eventId,OR:[
  {participantLow:currentParticipation.id,participantHigh:shared.id},
  {participantLow:shared.id,participantHigh:currentParticipation.id},
 ]},select:{id:true}}):null;
 const profile=await prisma.profile.findUnique({where:{userId},include:{skills:true,interests:true,links:true}});
 if(!profile||!profile.discoverable)return NextResponse.json({error:"This profile is unavailable."},{status:404});
 const [connection,request,totalConnections]=await Promise.all([
  prisma.connection.findFirst({where:{status:"ACTIVE",OR:[{userLowId:user.id,userHighId:userId},{userLowId:userId,userHighId:user.id}]} }),
  prisma.connectionRequest.findFirst({where:{eventId:shared.eventId,OR:[{senderId:user.id,receiverId:userId},{senderId:userId,receiverId:user.id}],status:"PENDING"}}),
  prisma.connection.count({where:{status:"ACTIVE",OR:[{userLowId:userId},{userHighId:userId}]}}),
 ]);
 const completeness=[profile.about,profile.headline,profile.organisation,profile.location,profile.avatarUrl,profile.skills.length,profile.interests.length,profile.recentWorks.length,profile.links.length].filter(Boolean).length;
 const popularityScore=Math.round((Math.min(totalConnections,20)/20)*65+(completeness/9)*35);
 return NextResponse.json({profile:{
  userId,displayName:profile.displayName,headline:profile.headline,organisation:profile.organisation,
  location:profile.location,about:profile.about,avatarUrl:profile.avatarUrl,recentWorks:profile.recentWorks,
  achievements:profile.achievements,skills:profile.skills.map(x=>x.name),interests:profile.interests.map(x=>x.name),
  links:profile.links.map(x=>({platform:x.platform,url:x.url})),event:{...shared.event,id:shared.eventId},eventId:shared.eventId,mutualMatch:Boolean(mutualMatch),
  totalConnections,popularityScore,
  connectionStatus:connection?"CONNECTED":request?(request.senderId===user.id?"REQUEST_SENT":"REQUEST_RECEIVED"):"NONE",
 }});
}
