import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema=z.object({questions:z.array(z.object({
  prompt:z.string().trim().min(3).max(500),
  type:z.enum(["SINGLE_CHOICE","MULTIPLE_CHOICE","DROPDOWN","TEXT","LONG_TEXT"]),
  required:z.boolean().default(false),allowOther:z.boolean().default(false),
  placeholder:z.string().max(180).optional(),
  options:z.array(z.string().trim().min(1).max(120)).max(30).default([]),
})).max(20)});
export async function GET(_request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 const [event,participation]=await Promise.all([
  prisma.event.findUnique({where:{id:eventId},select:{createdById:true}}),
  prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId,userId:user.id}}}),
 ]);
 if(!event)return NextResponse.json({error:"Event not found."},{status:404});
 if(event.createdById!==user.id&&(!participation||participation.status!=="ACTIVE"))return NextResponse.json({error:"Active event participation required."},{status:403});
 const questionnaire=await prisma.questionnaire.findFirst({where:{eventId,status:"PUBLISHED"},orderBy:{version:"desc"},include:{questions:{orderBy:{sortOrder:"asc"},include:{options:{orderBy:{sortOrder:"asc"}}}}}});
 return NextResponse.json({questionnaire});
}
export async function PUT(request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 const event=await prisma.event.findUnique({where:{id:eventId},select:{createdById:true,status:true}});
 if(!event)return NextResponse.json({error:"Event not found."},{status:404});
 if(event.createdById!==user.id)return NextResponse.json({error:"Only the creator can edit the questionnaire."},{status:403});
 if(event.status!=="DRAFT")return NextResponse.json({error:"Questionnaire is locked after publishing."},{status:409});
 try{
  const input=schema.parse(await request.json());
  for(const q of input.questions)if(["SINGLE_CHOICE","MULTIPLE_CHOICE","DROPDOWN"].includes(q.type)&&q.options.length<2)return NextResponse.json({error:"Choice questions need at least two options."},{status:400});
  const result=await prisma.$transaction(async tx=>{
   const latest=await tx.questionnaire.findFirst({where:{eventId},orderBy:{version:"desc"}});
   const version=(latest?.version||0)+1;
   const questionnaire=await tx.questionnaire.create({data:{eventId,version,status:"PUBLISHED",publishedAt:new Date(),questions:{create:input.questions.map((q,index)=>({
    prompt:q.prompt,type:q.type,required:q.required,allowOther:q.allowOther,placeholder:q.placeholder||null,sortOrder:index,
    options:{create:[
     ...q.options.map((label,optionIndex)=>({label,sortOrder:optionIndex})),
     ...(q.allowOther?[{label:"Other",isOther:true,sortOrder:q.options.length}]:[]),
    ]},
   }))}},include:{questions:{include:{options:true}}}});
   return questionnaire;
  });
  return NextResponse.json({questionnaire:result},{status:201});
 }catch(error){if(error instanceof z.ZodError)return NextResponse.json({error:error.issues[0]?.message||"Invalid questionnaire."},{status:400});return NextResponse.json({error:"Unable to save questionnaire."},{status:500});}
}
