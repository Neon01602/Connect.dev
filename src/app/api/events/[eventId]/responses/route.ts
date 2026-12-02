import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema=z.object({answers:z.array(z.object({
 questionId:z.string().uuid(),textValue:z.string().max(3000).optional(),
 optionIds:z.array(z.string().uuid()).max(30).default([]),otherText:z.string().max(500).optional(),
})).max(20)});
export async function GET(_request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 const participation=await prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId,userId:user.id}},include:{responses:{include:{answers:{include:{selections:{include:{option:true}}}}}}}});
 if(!participation||participation.status!=="ACTIVE")return NextResponse.json({error:"Active event participation required."},{status:403});
 return NextResponse.json({responses:participation.responses});
}
export async function PUT(request:Request,context:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {eventId}=await context.params;
 try{
  const input=schema.parse(await request.json());
  const participation=await prisma.eventParticipation.findUnique({where:{eventId_userId:{eventId,userId:user.id}}});
  if(!participation||participation.status!=="ACTIVE")return NextResponse.json({error:"Active event participation required."},{status:403});
  const questionnaire=await prisma.questionnaire.findFirst({where:{eventId,status:"PUBLISHED"},orderBy:{version:"desc"},include:{questions:{include:{options:true}}}});
  if(!questionnaire)return NextResponse.json({error:"This event has no published questionnaire."},{status:404});
  const submitted=new Map(input.answers.map(a=>[a.questionId,a]));
  for(const question of questionnaire.questions){
   const answer=submitted.get(question.id);
   if(question.required&&(!answer||(!answer.textValue?.trim()&&!answer.otherText?.trim()&&!answer.optionIds.length)))return NextResponse.json({error:"Please answer: "+question.prompt},{status:400});
   if(!answer)continue;
   if(answer.optionIds.some(id=>!question.options.some(o=>o.id===id&&!o.isOther)))return NextResponse.json({error:"An answer contains an invalid option."},{status:400});
   if(answer.otherText?.trim()&&!question.allowOther)return NextResponse.json({error:"Other text is not allowed for this question."},{status:400});
   if(["SINGLE_CHOICE","DROPDOWN"].includes(question.type)&&answer.optionIds.length>1)return NextResponse.json({error:"Select only one option."},{status:400});
  }
  const response=await prisma.$transaction(async tx=>{
   const record=await tx.questionnaireResponse.upsert({
    where:{participationId_questionnaireId:{participationId:participation.id,questionnaireId:questionnaire.id}},
    create:{participationId:participation.id,questionnaireId:questionnaire.id},
    update:{submittedAt:null},
   });
   await tx.questionAnswer.deleteMany({where:{responseId:record.id}});
   for(const question of questionnaire.questions){
    const answer=submitted.get(question.id);if(!answer)continue;
    const selections=[...answer.optionIds];
    if(answer.otherText?.trim()){
      const other=question.options.find(o=>o.isOther);
      if(other)selections.push(other.id);
    }
    await tx.questionAnswer.create({data:{
      responseId:record.id,questionId:question.id,textValue:answer.otherText?.trim()||answer.textValue?.trim()||null,
      selections:{create:selections.map(optionId=>({optionId}))},
    }});
   }
   await tx.questionnaireResponse.update({where:{id:record.id},data:{submittedAt:new Date()}});
   await tx.eventParticipation.update({where:{id:participation.id},data:{questionnaireCompletedAt:new Date()}});
   return record;
  });
  return NextResponse.json({responseId:response.id,message:"Your answers are saved for this event."});
 }catch(error){if(error instanceof z.ZodError)return NextResponse.json({error:"Invalid questionnaire answers."},{status:400});return NextResponse.json({error:"Unable to save your answers."},{status:500});}
}
