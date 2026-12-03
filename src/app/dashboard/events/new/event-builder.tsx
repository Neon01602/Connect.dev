/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import LoadingState from "@/components/loading-state";
import EventBrandingPreview from "@/components/event-branding-preview";

type Q={prompt:string;type:"SINGLE_CHOICE"|"MULTIPLE_CHOICE"|"DROPDOWN"|"TEXT"|"LONG_TEXT";required:boolean;allowOther:boolean;options:string[]};
type Session={title:string;description:string;speaker:string;startsAt:string;endsAt:string};
const localIso=(v:string)=>new Date(v).toISOString();
const initialQ=():Q=>({prompt:"",type:"SINGLE_CHOICE",required:false,allowOther:false,options:["",""]});
const initialSession=():Session=>({title:"",description:"",speaker:"",startsAt:"",endsAt:""});
const defaults={SHARED_INTERESTS:25,COMPLEMENTARY_SKILLS:25,NETWORKING_GOALS:30,QUESTIONNAIRE_COMPATIBILITY:20};

export default function EventBuilder({initialEventId}:{initialEventId?:string}){
 const router=useRouter();
 const [step,setStep]=useState(0),[eventId,setEventId]=useState(""),[eventCode,setEventCode]=useState("");
 const [name,setName]=useState(""),[category,setCategory]=useState("Community"),[description,setDescription]=useState("");
 const [theme,setTheme]=useState(""),[motto,setMotto]=useState(""),[objectives,setObjectives]=useState("");
 const [startsAt,setStartsAt]=useState(""),[endsAt,setEndsAt]=useState(""),[format,setFormat]=useState("OFFLINE"),[venue,setVenue]=useState(""),[attendanceUrl,setAttendanceUrl]=useState(""),[capacity,setCapacity]=useState("");
 const [visibility,setVisibility]=useState("PUBLIC"),[joiningPermission,setJoiningPermission]=useState("CODE"),[joiningStatus,setJoiningStatus]=useState("OPEN");
 const [primary,setPrimary]=useState("#C8FF00"),[secondary,setSecondary]=useState("#090B08"),[logoUrl,setLogoUrl]=useState(""),[bannerUrl,setBannerUrl]=useState("");
 const [sessions,setSessions]=useState<Session[]>([initialSession()]);
 const [questions,setQuestions]=useState<Q[]>([initialQ()]);
 const [availableIntentions,setAvailableIntentions]=useState<{id:string;label:string}[]>([]),[selectedIntentions,setSelectedIntentions]=useState<string[]>([]);
 const [weights,setWeights]=useState(defaults);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[loadingDraft,setLoadingDraft]=useState(Boolean(initialEventId));
 useEffect(()=>{if(!initialEventId)return;let active=true;(async()=>{
  try{
   const res=await fetch("/api/events/"+initialEventId);const data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to load draft.");
   const e=data.event;if(e.status!=="DRAFT")throw new Error("Only draft events can be resumed.");
   if(!active)return;
   setEventId(e.id);setEventCode(e.accessCode||"");setName(e.name);setCategory(e.category);setDescription(e.description||"");
   setTheme(e.theme||"");setMotto(e.motto||"");setObjectives(e.objectives||"");
   setStartsAt(e.startsAt?new Date(e.startsAt).toISOString().slice(0,16):"");setEndsAt(e.endsAt?new Date(e.endsAt).toISOString().slice(0,16):"");
   setFormat(e.format);setVenue(e.venue||"");setAttendanceUrl(e.attendanceUrl||"");setCapacity(e.capacity?String(e.capacity):"");
   setVisibility(e.visibility);setJoiningPermission(e.joiningPermission);setJoiningStatus(e.joiningStatus);
   setPrimary(e.branding?.primary||"#C8FF00");setSecondary(e.branding?.secondary||"#090B08");
   setLogoUrl(e.branding?.logoUrl||"");setBannerUrl(e.branding?.bannerUrl||"");
   setSessions(e.sessions.length?e.sessions.map((s:any)=>({...s,startsAt:new Date(s.startsAt).toISOString().slice(0,16),endsAt:new Date(s.endsAt).toISOString().slice(0,16)})):[initialSession()]);
   setAvailableIntentions(data.availableIntentions||[]);setSelectedIntentions(e.intentions.map((x:any)=>x.intentionId));
   const qRes=await fetch("/api/events/"+initialEventId+"/questionnaire");const qData=await qRes.json();
   if(qRes.ok&&qData.questionnaire?.questions?.length)setQuestions(qData.questionnaire.questions.map((q:any)=>({prompt:q.prompt,type:q.type,required:q.required,allowOther:q.allowOther,options:q.options.filter((o:any)=>!o.isOther).map((o:any)=>o.label)})));
  }catch(e){if(active)setError(e instanceof Error?e.message:"Unable to load draft.");}
  finally{if(active)setLoadingDraft(false);}
 })();return()=>{active=false}},[initialEventId]);
 const steps=["Basic info","Branding","Event details","Agenda","Joining settings","Questionnaire","Matching","Preview & publish"];
 const createDraft=async()=>{
  const res=await fetch("/api/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
   name,category,description,startsAt:localIso(startsAt),endsAt:localIso(endsAt),format,venue,capacity:capacity?Number(capacity):undefined,
  })});
  const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not create draft.");
  setEventId(data.event.id);setEventCode(data.event.accessCode||"");
  const details=await fetch("/api/events/"+data.event.id);const detailData=await details.json();
  setAvailableIntentions(detailData.availableIntentions||[]);
  setSelectedIntentions((detailData.availableIntentions||[]).map((x:any)=>x.id));
  return data.event.id as string;
 };
 const saveSetup=async(id:string,intentionIds=selectedIntentions)=>{
  const res=await fetch("/api/events/"+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({
   name,category,description,theme,motto,objectives,startsAt:localIso(startsAt),endsAt:localIso(endsAt),format,venue,attendanceUrl,
   capacity:capacity?Number(capacity):null,visibility,joiningPermission,joiningStatus,
   branding:{logoUrl,bannerUrl,primary,secondary},
   sessions:sessions.filter(s=>s.title.trim()&&s.startsAt&&s.endsAt).map(s=>({...s,startsAt:localIso(s.startsAt),endsAt:localIso(s.endsAt)})),
   intentions:intentionIds,matchingWeights:weights,
  })});
  const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not save event setup.");
 };
 const saveQuestionnaire=async(id:string)=>{
  const res=await fetch("/api/events/"+id+"/questionnaire",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({
   questions:questions.filter(q=>q.prompt.trim()).map(q=>({...q,options:["SINGLE_CHOICE","MULTIPLE_CHOICE","DROPDOWN"].includes(q.type)?q.options.filter(o=>o.trim()):[]})),
  })});
  const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not save questionnaire.");
 };
 const next=async()=>{
  setError("");setBusy(true);
  try{
   if(step===0){
    if(!name.trim()||!startsAt||!endsAt)throw new Error("Enter an event name, start and end date/time.");
    if(new Date(endsAt)<=new Date(startsAt))throw new Error("End date/time must be after start.");
    if(!eventId)await createDraft();
   }
   if(step===6){
    if(!selectedIntentions.length)throw new Error("Select at least one networking intention.");
    const total=Object.values(weights).reduce((a,b)=>a+b,0);if(total===0)throw new Error("At least one matching criterion must have a weight.");
   }
   if(eventId&&step>0)await saveSetup(eventId);
   if(step===5&&eventId)await saveQuestionnaire(eventId);
   if(step<7)setStep(x=>x+1);
   else{
    const id=eventId||await createDraft();
    await saveSetup(id);await saveQuestionnaire(id);
    const response=await fetch("/api/events/"+id+"/publish",{method:"POST"});const data=await response.json();
    if(!response.ok)throw new Error(data.error||"Unable to publish event.");
    router.push("/dashboard");
   }
  }catch(e){setError(e instanceof Error?e.message:"Unable to continue.");}
  finally{setBusy(false);}
 };
 const saveDraft=async()=>{
  setError("");setBusy(true);
  try{
   const id=eventId||await createDraft();
   let intentionIds=selectedIntentions;
   if(!eventId&&!intentionIds.length){const detail=await fetch("/api/events/"+id);const payload=await detail.json();intentionIds=(payload.availableIntentions||[]).map((x:any)=>x.id);setAvailableIntentions(payload.availableIntentions||[]);setSelectedIntentions(intentionIds);}
   await saveSetup(id,intentionIds);
   if(questions.some(q=>q.prompt.trim()))await saveQuestionnaire(id);
   router.push("/dashboard");
  }catch(e){setError(e instanceof Error?e.message:"Unable to save draft.");}
  finally{setBusy(false);}
 };
 const updateQ=(index:number,patch:Partial<Q>)=>setQuestions(old=>old.map((q,i)=>i===index?{...q,...patch}:q));
 const updateSession=(index:number,patch:Partial<Session>)=>setSessions(old=>old.map((s,i)=>i===index?{...s,...patch}:s));
 if(loadingDraft)return <main className="builder-shell"><LoadingState label="Loading saved event draft" variant="card"/></main>;
 return <main className="builder-shell"><header className="builder-header"><Link href="/dashboard">← Dashboard</Link><div><span>CONNECT.DEV EVENT STUDIO</span><h1>{initialEventId?"Resume event setup":"Create an event"}</h1><p>Build your event, publish it and invite the right people.</p></div><button className="btn btn-outline" onClick={saveDraft} disabled={busy}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Saving…</>:"Save draft"}</button></header>
  <div className="builder-progress"><div style={{width:((step+1)/steps.length*100)+"%"}}/></div>
  <div className="builder-layout"><aside className="builder-steps">{steps.map((label,index)=><button key={label} className={step===index?"active":index<step?"complete":""} onClick={()=>{if(index<step)setStep(index)}}><span>{index<step?"✓":index+1}</span>{label}</button>)}</aside>
   <section className="card builder-panel"><div className="builder-step-label">STEP {step+1} OF {steps.length}</div><h2>{steps[step]}</h2>
    {error&&<div className="journey-alert error">{error}</div>}
    {step===0&&<div className="builder-fields"><label>Event name *<input className="input" value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Future of AI Summit"/></label><label>Category<input className="input" value={category} onChange={e=>setCategory(e.target.value)}/></label><label className="wide">Description<textarea className="input" value={description} onChange={e=>setDescription(e.target.value)} placeholder="What is this event about?"/></label><label>Start date & time<input className="input" type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)}/></label><label>End date & time<input className="input" type="datetime-local" value={endsAt} onChange={e=>setEndsAt(e.target.value)}/></label><label>Format<select className="input" value={format} onChange={e=>setFormat(e.target.value)}><option value="OFFLINE">In person</option><option value="ONLINE">Online</option><option value="HYBRID">Hybrid</option></select></label></div>}
    {step===1&&<div className="builder-fields"><label>Event motto<input className="input" value={motto} onChange={e=>setMotto(e.target.value)} placeholder="A short memorable line"/></label><label>Theme / focus<input className="input" value={theme} onChange={e=>setTheme(e.target.value)} placeholder="AI, entrepreneurship, community…"/></label><label>Primary colour<input className="input" type="color" value={primary} onChange={e=>setPrimary(e.target.value)}/></label><label>Secondary colour<input className="input" type="color" value={secondary} onChange={e=>setSecondary(e.target.value)}/></label><label className="wide">Logo URL<input className="input" type="url" value={logoUrl} onChange={e=>setLogoUrl(e.target.value)} placeholder="https://…"/></label><label className="wide">Banner image URL<input className="input" type="url" value={bannerUrl} onChange={e=>setBannerUrl(e.target.value)} placeholder="https://…"/></label><div className="builder-preview wide"><small>EVENT BRAND PREVIEW</small><EventBrandingPreview name={name} logoUrl={logoUrl} bannerUrl={bannerUrl} primary={primary} secondary={secondary}/><span>{motto||"Your event motto"}</span></div></div>}
    {step===2&&<div className="builder-fields"><label>Venue / location<input className="input" value={venue} onChange={e=>setVenue(e.target.value)} placeholder="Venue, city or online"/></label><label>Maximum participants<input className="input" type="number" min="1" max="10000" value={capacity} onChange={e=>setCapacity(e.target.value)} placeholder="No limit"/></label><label className="wide">Online attendance URL<input className="input" type="url" value={attendanceUrl} onChange={e=>setAttendanceUrl(e.target.value)} placeholder="https://…"/></label><label className="wide">Objectives<textarea className="input" value={objectives} onChange={e=>setObjectives(e.target.value)} placeholder="What should attendees achieve?"/></label></div>}
    {step===3&&<div className="builder-stack">{sessions.map((s,i)=><div className="builder-subcard" key={i}><div className="builder-subhead"><strong>Agenda session {i+1}</strong><button className="btn btn-light" onClick={()=>setSessions(old=>old.filter((_,index)=>index!==i))}>Remove</button></div><div className="builder-fields"><label>Session title<input className="input" value={s.title} onChange={e=>updateSession(i,{title:e.target.value})}/></label><label>Speaker<input className="input" value={s.speaker} onChange={e=>updateSession(i,{speaker:e.target.value})}/></label><label>Starts<input className="input" type="datetime-local" value={s.startsAt} onChange={e=>updateSession(i,{startsAt:e.target.value})}/></label><label>Ends<input className="input" type="datetime-local" value={s.endsAt} onChange={e=>updateSession(i,{endsAt:e.target.value})}/></label><label className="wide">Description<textarea className="input" value={s.description} onChange={e=>updateSession(i,{description:e.target.value})}/></label></div></div>)}<button className="btn btn-outline" onClick={()=>setSessions(old=>[...old,initialSession()])}>+ Add agenda session</button></div>}
    {step===4&&<div className="builder-fields"><label>Event visibility<select className="input" value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="PUBLIC">Public - discoverable</option><option value="PRIVATE">Private - invitation/code only</option></select></label><label>Joining method<select className="input" value={joiningPermission} onChange={e=>setJoiningPermission(e.target.value)}><option value="CODE">Unique event code</option><option value="APPROVAL" disabled>Organiser approval (coming in a later release)</option></select></label><label>Joining availability<select className="input" value={joiningStatus} onChange={e=>setJoiningStatus(e.target.value)}><option value="OPEN">Open when published</option><option value="NOT_YET_OPEN">Open later</option><option value="CLOSED">Closed</option></select></label><div className="builder-note wide">A unique code and QR are generated for the draft. Participants can join only after publication and while joining is open. Approval-based joining still needs its review workflow before production.</div></div>}
    {step===5&&<div className="builder-stack"><p className="section-note">Add up to 20 questions. Answers are saved separately for each event participation.</p>{questions.map((q,i)=><div className="builder-subcard" key={i}><div className="builder-subhead"><strong>Question {i+1}</strong><button className="btn btn-light" onClick={()=>setQuestions(old=>old.filter((_,index)=>index!==i))}>Remove</button></div><div className="builder-fields"><label className="wide">Question prompt<input className="input" value={q.prompt} onChange={e=>updateQ(i,{prompt:e.target.value})} placeholder="What are you hoping to achieve?"/></label><label>Answer type<select className="input" value={q.type} onChange={e=>updateQ(i,{type:e.target.value as Q["type"]})}><option value="SINGLE_CHOICE">Single choice</option><option value="MULTIPLE_CHOICE">Multiple choice</option><option value="DROPDOWN">Dropdown</option><option value="TEXT">Short text</option><option value="LONG_TEXT">Long text</option></select></label><label className="builder-check"><input type="checkbox" checked={q.required} onChange={e=>updateQ(i,{required:e.target.checked})}/> Required</label><label className="builder-check"><input type="checkbox" checked={q.allowOther} onChange={e=>updateQ(i,{allowOther:e.target.checked})}/> Allow Other text</label>{["SINGLE_CHOICE","MULTIPLE_CHOICE","DROPDOWN"].includes(q.type)&&<div className="wide builder-options">{q.options.map((option,index)=><div key={index}><input className="input" value={option} onChange={e=>updateQ(i,{options:q.options.map((v,j)=>j===index?e.target.value:v)})} placeholder={"Option "+(index+1)}/><button className="btn btn-light" onClick={()=>updateQ(i,{options:q.options.filter((_,j)=>j!==index)})}>×</button></div>)}<button className="btn btn-light" onClick={()=>updateQ(i,{options:[...q.options,""]})}>+ Add option</button></div>}</div></div>)}<button className="btn btn-outline" disabled={questions.length>=20} onClick={()=>setQuestions(old=>[...old,initialQ()])}>+ Add question</button></div>}
    {step===6&&<div className="builder-stack"><h3>Networking intentions</h3><p className="section-note">Choose the goals participants can select when they join.</p><div className="builder-intentions">{availableIntentions.map(item=><label key={item.id}><input type="checkbox" checked={selectedIntentions.includes(item.id)} onChange={()=>setSelectedIntentions(old=>old.includes(item.id)?old.filter(x=>x!==item.id):[...old,item.id])}/>{item.label}</label>)}</div><h3>Matching weights</h3><p className="section-note">Weights determine how much each signal contributes to the recommendation score.</p>{Object.entries(weights).map(([key,value])=><label className="weight-row" key={key}><span>{key.replaceAll("_"," ").toLowerCase()}</span><input type="range" min="0" max="100" value={value} onChange={e=>setWeights(old=>({...old,[key]:Number(e.target.value)}))}/><b>{value}%</b></label>)}</div>}
    {step===7&&<div className="builder-stack"><div className="builder-preview"><small>{category.toUpperCase()}</small><EventBrandingPreview name={name} logoUrl={logoUrl} bannerUrl={bannerUrl} primary={primary} secondary={secondary}/><p>{motto}</p><span>{startsAt?new Date(startsAt).toLocaleString():"Start time"} · {format}</span></div><div className="builder-review"><div><strong>Agenda sessions</strong><span>{sessions.filter(s=>s.title.trim()).length}</span></div><div><strong>Questionnaire questions</strong><span>{questions.filter(q=>q.prompt.trim()).length}</span></div><div><strong>Networking intentions</strong><span>{selectedIntentions.length}</span></div><div><strong>Joining method</strong><span>{joiningPermission}</span></div></div><div className="builder-note">Publishing makes the event discoverable according to its visibility and joining settings. The creator is enrolled as a participant. The event QR is shown on the published event card.</div>{eventCode&&<div className="builder-note">Reserved event code: <strong>{eventCode}</strong></div>}</div>}
    <div className="builder-actions"><button className="btn btn-outline" disabled={step===0||busy} onClick={()=>setStep(x=>x-1)}>← Back</button><button className="btn btn-primary" disabled={busy} onClick={next}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Saving…</>:step===7?"Publish event":"Save & continue →"}</button></div>
   </section>
  </div>
 </main>
}
