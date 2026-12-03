/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import LoadingState from "@/components/loading-state";
import EventBrandingPreview from "@/components/event-branding-preview";

type Question={id:string;prompt:string;type:"SINGLE_CHOICE"|"MULTIPLE_CHOICE"|"DROPDOWN"|"TEXT"|"LONG_TEXT";required:boolean;allowOther:boolean;placeholder:string|null;options:{id:string;label:string;isOther:boolean}[]};
type Recommendation={userId:string;rank:number;score:number;reasons:string[];displayName:string;headline:string;organisation:string;location:string;avatarUrl:string|null};
type Answer={textValue?:string;optionIds:string[];otherText?:string};

export default function EventJourney({eventId,stage}:{eventId:string;stage:"welcome"|"questionnaire"|"intentions"|"recommendations"}){
 const router=useRouter();
 const [event,setEvent]=useState<any>(null),[questions,setQuestions]=useState<Question[]>([]),[answers,setAnswers]=useState<Record<string,Answer>>({});
 const [intentions,setIntentions]=useState<{id:string;label:string}[]>([]),[selected,setSelected]=useState<string[]>([]);
 const [recommendations,setRecommendations]=useState<Recommendation[]>([]);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState(""),[requestSent,setRequestSent]=useState<string[]>([]);
 useEffect(()=>{let active=true;(async()=>{
  try{
   const [eventRes]=await Promise.all([fetch("/api/events/"+eventId,{cache:"no-store"})]);
   const eventData=await eventRes.json();if(!eventRes.ok)throw new Error(eventData.error||"Unable to load event.");
   if(!active)return;setEvent(eventData.event);
   if(stage==="questionnaire"){
    const [qRes,aRes]=await Promise.all([fetch("/api/events/"+eventId+"/questionnaire"),fetch("/api/events/"+eventId+"/responses")]);
    const qData=await qRes.json(),aData=await aRes.json();if(!qRes.ok)throw new Error(qData.error||"Unable to load questionnaire.");
    const qs=(qData.questionnaire?.questions||[]) as Question[];setQuestions(qs);
    const prior=aData.responses?.[0]?.answers||[];const initial:Record<string,Answer>={};
    for(const a of prior)initial[a.questionId]={textValue:a.textValue||"",optionIds:a.selections?.filter((s:any)=>!s.option?.isOther).map((s:any)=>s.optionId)||[],otherText:a.textValue||""};
    setAnswers(initial);
   }
   if(stage==="intentions"){
    const res=await fetch("/api/events/"+eventId+"/intentions"),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to load intentions.");
    setIntentions(data.available||[]);setSelected(data.selected||[]);
   }
   if(stage==="recommendations"){
    const res=await fetch("/api/events/"+eventId+"/recommendations"),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to load recommendations.");
    setRecommendations(data.recommendations||[]);
   }
  }catch(e){if(active)setError(e instanceof Error?e.message:"Something went wrong.");}
  finally{if(active)setLoading(false);}
 })();return()=>{active=false}},[eventId,stage]);
 const submit=async(path:string,method:string,body:any)=>{
  setBusy(true);setError("");setSuccess("");
  try{const res=await fetch(path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to save.");
   setSuccess(data.message||"Saved successfully.");return data;
  }catch(e){setError(e instanceof Error?e.message:"Unable to save.");return null}
  finally{setBusy(false)}
 };
 const saveAnswers=async()=>{const data=await submit("/api/events/"+eventId+"/responses","PUT",{answers:questions.map(q=>({questionId:q.id,...(answers[q.id]||{optionIds:[]})}))});if(data)router.push(("/dashboard/events/"+eventId+"/intentions") as Route)};
 const saveIntentions=async()=>{const data=await submit("/api/events/"+eventId+"/intentions","PUT",{intentionIds:selected});if(data)router.push(("/dashboard/events/"+eventId+"/recommendations") as Route)};
 const generate=async()=>{const data=await submit("/api/events/"+eventId+"/recommendations","POST",{});if(data)setRecommendations(data.recommendations||[])};
 const connect=async(userId:string)=>{const data=await submit("/api/connections/requests","POST",{receiverId:userId,eventId});if(data)setRequestSent(old=>[...old,userId])};
 const toggleOption=(qid:string,oid:string,multi:boolean)=>setAnswers(old=>{const current=old[qid]||{optionIds:[]};return {...old,[qid]:{...current,optionIds:!oid?[]:multi?(current.optionIds.includes(oid)?current.optionIds.filter(x=>x!==oid):[...current.optionIds,oid]):[oid]}}});
 const title=stage==="welcome"?"Welcome to the event":stage==="questionnaire"?"Get to know you":stage==="intentions"?"What are you looking for?":"People you may want to meet";
 if(loading)return <main className="journey-shell"><LoadingState label="Loading event workspace" variant="card"/></main>;
 return <main className="journey-shell"><div className="journey-top"><Link href="/dashboard">← Dashboard</Link><span>{event?.name||"Event workspace"}</span></div>
  <section className="card journey-card">{event&&<EventBrandingPreview name={event.name} logoUrl={event.branding?.logoUrl} bannerUrl={event.branding?.bannerUrl} primary={event.branding?.primary} secondary={event.branding?.secondary}/>}<div className="journey-eyebrow">CONNECT.DEV · EVENT JOURNEY</div><h1>{title}</h1><p className="journey-description">{event?.name}</p>
   <div className="journey-steps">{["welcome","questionnaire","intentions","recommendations"].map((s,i)=><span className={["welcome","questionnaire","intentions","recommendations"].indexOf(stage)>=i?"done":""} key={s}>{i+1}. {["Welcome","Questionnaire","Intentions","People"][i]}</span>)}</div>
   {error&&<div className="journey-alert error">{error}</div>}{success&&<div className="journey-alert success">{success}</div>}
   {stage==="welcome"&&<div className="journey-content">
    <p>{event?.description||"Connect with people who share your interests and goals."}</p>
    <div className="journey-facts"><span><strong>When</strong>{event?.startsAt?new Date(event.startsAt).toLocaleString():"To be announced"}</span><span><strong>Where</strong>{event?.venue||event?.format||"Online"}</span><span><strong>Participants</strong>{event?._count?.participations??"—"}</span></div>
    {event?.sessions?.length>0&&<div><h3>Agenda</h3>{event.sessions.map((s:any)=><div className="journey-agenda" key={s.id}><strong>{s.title}</strong><span>{new Date(s.startsAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})} · {s.speaker||"Session"}</span><p>{s.description}</p></div>)}</div>}
    <p className="journey-privacy">Your questionnaire answers and networking intentions are saved only for this event. They do not change your universal profile.</p>
    <button className="btn btn-primary" onClick={()=>router.push(("/dashboard/events/"+eventId+"/questionnaire") as Route)}>Continue to questionnaire →</button>
   </div>}
   {stage==="questionnaire"&&<div className="journey-content">
    {!questions.length?<div className="journey-empty"><h3>No questionnaire published yet</h3><p>The event creator has not published questions. You can continue to networking intentions.</p><button className="btn btn-primary" onClick={()=>router.push(("/dashboard/events/"+eventId+"/intentions") as Route)}>Continue</button></div>:questions.map((q,index)=><div className="journey-question" key={q.id}><label><strong>{index+1}. {q.prompt}</strong>{q.required&&<em>Required</em>}</label>
      {q.type==="DROPDOWN"?<select className="input" value={answers[q.id]?.optionIds?.[0]||""} onChange={e=>toggleOption(q.id,e.target.value,false)}><option value="">Select an option</option>{q.options.filter(o=>!o.isOther).map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select>:["SINGLE_CHOICE","MULTIPLE_CHOICE"].includes(q.type)?<div className="journey-options">{q.options.filter(o=>!o.isOther).map(o=><label key={o.id}><input type={q.type==="MULTIPLE_CHOICE"?"checkbox":"radio"} name={q.id} checked={(answers[q.id]?.optionIds||[]).includes(o.id)} onChange={()=>toggleOption(q.id,o.id,q.type==="MULTIPLE_CHOICE")}/>{o.label}</label>)}</div>:q.type==="TEXT"?<input className="input" placeholder={q.placeholder||"Your answer"} value={answers[q.id]?.textValue||""} onChange={e=>setAnswers(old=>({...old,[q.id]:{...(old[q.id]||{optionIds:[]}),textValue:e.target.value}}))}/>:<textarea className="input" placeholder={q.placeholder||"Your answer"} value={answers[q.id]?.textValue||""} onChange={e=>setAnswers(old=>({...old,[q.id]:{...(old[q.id]||{optionIds:[]}),textValue:e.target.value}}))}/>}
      {q.allowOther&&<div className="journey-other"><label>Other (optional)</label><input className="input" value={answers[q.id]?.otherText||""} onChange={e=>setAnswers(old=>({...old,[q.id]:{...(old[q.id]||{optionIds:[]}),otherText:e.target.value}}))} placeholder="Please specify"/></div>}
     </div>)}
    <button className="btn btn-primary" disabled={busy} onClick={saveAnswers}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Saving…</>:"Save answers & continue →"}</button>
   </div>}
   {stage==="intentions"&&<div className="journey-content"><p>Select at least one outcome you hope to get from this event.</p><div className="journey-intentions">{intentions.map(item=><label key={item.id} className={selected.includes(item.id)?"selected":""}><input type="checkbox" checked={selected.includes(item.id)} onChange={()=>setSelected(old=>old.includes(item.id)?old.filter(x=>x!==item.id):[...old,item.id])}/><span>{item.label}</span></label>)}</div><button className="btn btn-primary" disabled={busy||!selected.length} onClick={saveIntentions}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Saving…</>:"Save intentions & find people →"}</button></div>}
   {stage==="recommendations"&&<div className="journey-content"><p>Recommendations use this event&apos;s shared intentions, profile skills/interests and compatible questionnaire answers.</p><button className="btn btn-primary" disabled={busy} onClick={generate}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Finding people…</>:"Generate / refresh recommendations"}</button>
    {recommendations.length?<div className="journey-recommendations">{recommendations.map(person=><article key={person.userId} className="journey-person"><div className="journey-person-head"><div className="journey-person-avatar">{person.avatarUrl?<img src={person.avatarUrl} alt=""/>:person.displayName.slice(0,1).toUpperCase()}</div><div><strong>{person.displayName}</strong><small>{person.headline||person.organisation||person.location||"Event participant"}</small></div><b>{person.score}%</b></div><div className="journey-reasons">{person.reasons.map(reason=><span key={reason}>{reason}</span>)}</div><div className="journey-person-actions"><button className="btn btn-outline" onClick={()=>router.push(("/dashboard/people/"+person.userId) as Route)}>View profile</button><button className="btn btn-primary" disabled={busy||requestSent.includes(person.userId)} onClick={()=>connect(person.userId)}>{requestSent.includes(person.userId)?"Request sent":"Connect"}</button></div></article>)}</div>:<div className="journey-empty"><h3>No recommendations yet</h3><p>Complete your intentions and questionnaire. Other participants must complete theirs too before they can be recommended.</p></div>}
   </div>}
   <div className="journey-footer"><Link href="/dashboard">Return to dashboard</Link><span>Event answers stay separate from your profile.</span></div>
  </section>
 </main>
}
