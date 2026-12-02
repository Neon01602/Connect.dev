/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import type { Route } from "next";
import { Download } from "lucide-react";
import LoadingState from "@/components/loading-state";
export default function ManageEvent({eventId}:{eventId:string}){
 const [data,setData]=useState<any>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[removingParticipantId,setRemovingParticipantId]=useState<string|null>(null);const router=useRouter();
 const load=async()=>{const r=await fetch("/api/events/"+eventId+"/manage",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load event.");setData(d)};
 useEffect(()=>{load().catch(e=>setError(e.message))},[eventId]);
 const act=async(action:string)=>{setBusy(true);setError("");try{const r=await fetch("/api/events/"+eventId+"/manage",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})});const d=await r.json();if(!r.ok)throw new Error(d.error);await load()}catch(e){setError(e instanceof Error?e.message:"Action failed")}finally{setBusy(false)}};
 const removeParticipant=async(participationId:string,displayName:string)=>{
  if(!window.confirm("Remove "+displayName+" from this event? Their event participation and pending event requests will be closed."))return;
  setRemovingParticipantId(participationId);setError("");
  try{const r=await fetch("/api/events/"+eventId+"/manage/participants/"+participationId,{method:"DELETE"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to remove participant.");await load();}
  catch(e){setError(e instanceof Error?e.message:"Unable to remove participant.");}
  finally{setRemovingParticipantId(null);}
 };
 const exportReport=()=>{
  if(!data?.event)return;
  const rows=[["Event","Participant","Designation","Organisation","Joined at","Questionnaire completed","Intentions completed"]];
  for(const p of data.event.participations||[]){
   rows.push([data.event.name,p.user.profile?.displayName||"Connect.dev member",p.user.profile?.headline||"",p.user.profile?.organisation||"",new Date(p.joinedAt).toISOString(),p.questionnaireCompletedAt?"Yes":"No",p.intentionsCompletedAt?"Yes":"No"]);
  }
  const csv=rows.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="connectdev-"+eventId+"-networking-report.csv";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
 };
 if(!data)return <main className="journey-shell">{error?<div className="card" role="alert">{error}</div>:<LoadingState label="Loading event management" variant="card"/>}</main>;
 const e=data.event;
 return <main className="journey-shell"><div className="journey-top"><Link href="/dashboard">← Dashboard</Link><Link href={("/dashboard/events/"+eventId+"/welcome") as Route}>Participant view →</Link></div><section className="card journey-card"><div className="journey-eyebrow">EVENT MANAGEMENT</div><h1>{e.name}</h1><p className="journey-description">{e.status} · {e.joiningStatus}</p>{error&&<div className="journey-alert error">{error}</div>}
 <div className="manage-stats">{Object.entries(data.stats).map(([key,value])=><div key={key}><strong>{String(value)}</strong><span>{key.replace(/[A-Z]/g,x=>" "+x.toLowerCase())}</span></div>)}</div>
 <div className="manage-actions"><button className="btn btn-outline" type="button" onClick={exportReport}><Download size={14}/> Export networking report</button>{busy&&<LoadingState label="Updating event" variant="inline"/>}{e.status==="DRAFT"&&<button className="btn btn-primary" onClick={()=>router.push(("/dashboard/events/"+eventId+"/edit") as Route)}>Resume setup</button>}<button className="btn btn-outline" disabled={busy} onClick={()=>act(e.joiningStatus==="OPEN"?"CLOSE_JOINING":"OPEN_JOINING")}>{e.joiningStatus==="OPEN"?"Close joining":"Open joining"}</button>{e.status==="PUBLISHED"&&<button className="btn btn-primary" disabled={busy} onClick={()=>act("MARK_LIVE")}>Mark live</button>}{["PUBLISHED","LIVE"].includes(e.status)&&<button className="btn btn-outline" disabled={busy} onClick={()=>act("COMPLETE")}>Mark completed</button>}{!["COMPLETED","CANCELLED"].includes(e.status)&&<button className="btn btn-danger" disabled={busy} onClick={()=>{if(confirm("Cancel this event?"))act("CANCEL")}}>Cancel event</button>}</div>
 <h2 className="manage-heading">Participants ({e.participations.length})</h2><div className="manage-participants">{e.participations.map((p:any)=><div className="manage-participant" key={p.id}><span className="journey-person-avatar">{p.user.profile?.avatarUrl?<img src={p.user.profile.avatarUrl} alt=""/>:(p.user.profile?.displayName||"U").slice(0,1)}</span><span><strong>{p.user.profile?.displayName||"Connect.dev member"}</strong><small>{p.user.profile?.headline||p.user.profile?.organisation||"Participant"}</small></span><span className="manage-completion">{p.questionnaireCompletedAt?"Questionnaire ✓":"Questionnaire —"}<br/>{p.intentionsCompletedAt?"Intentions ✓":"Intentions —"}</span>{p.user.id!==e.createdById&&<button className="btn btn-danger" type="button" disabled={removingParticipantId===p.id} onClick={()=>removeParticipant(p.id,p.user.profile?.displayName||"this participant")}>{removingParticipantId===p.id?<><span className="loading-spinner" aria-hidden="true"/>Removing…</>:"Remove"}</button>}</div>)}</div>
 <div className="journey-footer"><Link href="/dashboard">Back to dashboard</Link><span>Participant answers are not displayed in this management list.</span></div></section></main>
}
