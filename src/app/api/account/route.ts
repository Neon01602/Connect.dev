import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(request:Request){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 try{
  const input=z.object({password:z.string().min(1),confirmation:z.literal("DELETE")}).parse(await request.json());
  if(!verifyPassword(input.password,user.passwordHash))return NextResponse.json({error:"Your password is incorrect."},{status:403});
  const activeHostedEvents=await prisma.event.count({where:{createdById:user.id,status:{in:["PUBLISHED","LIVE"]},endsAt:{gt:new Date()}}});
  if(activeHostedEvents)return NextResponse.json({error:"You have an upcoming or live event. Complete or cancel it before deleting your account."},{status:409});
  const replacementEmail="deleted+"+user.id+"@invalid.connect.dev";
  await prisma.$transaction(async tx=>{
   await tx.connectionRequest.updateMany({where:{senderId:user.id,status:"PENDING"},data:{status:"WITHDRAWN",respondedAt:new Date()}});
   await tx.connectionRequest.updateMany({where:{receiverId:user.id,status:"PENDING"},data:{status:"DECLINED",respondedAt:new Date()}});
   await tx.connection.updateMany({where:{OR:[{userLowId:user.id},{userHighId:user.id}],status:"ACTIVE"},data:{status:"REMOVED",removedAt:new Date()}});
   await tx.eventParticipation.updateMany({where:{userId:user.id,status:"ACTIVE"},data:{status:"LEFT"}});
   await tx.notification.deleteMany({where:{userId:user.id}});
   await tx.userSession.updateMany({where:{userId:user.id,revokedAt:null},data:{revokedAt:new Date()}});
   await tx.profile.updateMany({where:{userId:user.id},data:{displayName:"Deleted member",headline:null,organisation:null,location:null,about:null,avatarUrl:null,recentWorks:[],achievements:[],discoverable:false,emailVisible:false}});
   const profile=await tx.profile.findUnique({where:{userId:user.id},select:{id:true}});
   if(profile){await tx.profileSkill.deleteMany({where:{profileId:profile.id}});await tx.profileInterest.deleteMany({where:{profileId:profile.id}});await tx.socialLink.deleteMany({where:{profileId:profile.id}});}
   await tx.user.update({where:{id:user.id},data:{status:"DELETED",email:replacementEmail,passwordHash:hashPassword(randomBytes(32).toString("hex")),emailVerifiedAt:null}});
  });
  const response=NextResponse.json({message:"Your account has been deactivated and your profile details anonymised."});
  response.cookies.set("connect_session","",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});
  return response;
 }catch(error){if(error instanceof z.ZodError)return NextResponse.json({error:"Enter your password and type DELETE to confirm."},{status:400});return NextResponse.json({error:"Unable to delete account."},{status:500});}
}
