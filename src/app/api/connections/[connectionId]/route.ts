import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_request:Request,context:{params:Promise<{connectionId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {connectionId}=await context.params;
 const connection=await prisma.connection.findUnique({where:{id:connectionId}});
 if(!connection)return NextResponse.json({error:"Connection not found."},{status:404});
 if(connection.userLowId!==user.id&&connection.userHighId!==user.id)return NextResponse.json({error:"You cannot remove this connection."},{status:403});
 await prisma.connection.update({where:{id:connectionId},data:{status:"REMOVED",removedAt:new Date()}});
 return NextResponse.json({message:"Connection removed."});
}
