import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const notifications=await prisma.notification.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:100});
 return NextResponse.json({notifications,unreadCount:notifications.filter(x=>!x.readAt).length});
}
export async function PATCH(request:Request){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 try{
  const body=await request.json() as {notificationId?:string;all?:boolean};
  if(body.all){await prisma.notification.updateMany({where:{userId:user.id,readAt:null},data:{readAt:new Date()}});}
  else if(body.notificationId){await prisma.notification.updateMany({where:{id:body.notificationId,userId:user.id,readAt:null},data:{readAt:new Date()}});}
  else return NextResponse.json({error:"Select a notification to mark as read."},{status:400});
  return NextResponse.json({message:"Notifications updated."});
 }catch{return NextResponse.json({error:"Unable to update notifications."},{status:500});}
}

export async function DELETE(request:Request){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 try{
  const body=await request.json() as {notificationId?:string};
  if(!body.notificationId)return NextResponse.json({error:"Select a notification to delete."},{status:400});
  const result=await prisma.notification.deleteMany({where:{id:body.notificationId,userId:user.id}});
  if(!result.count)return NextResponse.json({error:"Notification not found."},{status:404});
  return NextResponse.json({message:"Notification deleted."});
 }catch{return NextResponse.json({error:"Unable to delete notification."},{status:500});}
}
