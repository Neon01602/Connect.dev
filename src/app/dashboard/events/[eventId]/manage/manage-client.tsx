/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import type { Route } from "next";
import LoadingState from "@/components/loading-state";
export default function ManageEvent({eventId}:{eventId:string}){
 const [data,setData]=useState<any>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);const router=useRouter();
 const load=async()=>{const r=await fetch("/api/events/"+eventId+"/manage",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load event.");setData(d)};
 useEffect(()=>{load().catch(e=>setError(e.message))},[eventId]);
 const act=async(action:string)=>{setBusy(true);setError("");try{const r=await fetch("/api/events/"+eventId+"/manage",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})});const d=await r.json();if(!r.ok)throw new Error(d.error);await load()}catch(e){setError(e instanceof Error?e.message:"Action failed")}finally{setBusy(false)}};
 if(!data)return <main className="journey-shell">{error?<div className="card" role="alert">{error}</div>:<LoadingState label="Loading event management" variant="card"/>}</main>;
 const e=data.event;
 return <main className="journey-shell"><div className="journey-top"><Link href="/dashboard">← Dashboard</Link><Link href={("/dashboard/events/"+eventId+"/welcome") as Route}>Participant view →</Link></div><section className="card journey-card"><div className="journey-eyebrow">EVENT MANAGEMENT</div><h1>{e.name}</h1><p className="journey-description">{e.status} · {e.joiningStatus}</p>{error&&<div className="journey-alert error">{error}</div>}
 <div className="manage-stats">{Object.entries(data.stats).map(([key,value])=><div key={key}><strong>{String(value)}</strong><span>{key.replace(/[A-Z]/g,x=>" "+x.toLowerCase())}</span></div>)}</div>
 <div className="manage-actions">{e.status==="DRAFT"&&<button className="btn btn-primary" onClick={()=>router.push(("/dashboard/events/"+eventId+"/edit") as Route)}>Resume setup</button>}<button className="btn btn-outline" disabled={busy} onClick={()=>act(e.joiningStatus==="OPEN"?"CLOSE_JOINING":"OPEN_JOINING")}>{e.joiningStatus==="OPEN"?"Close joining":"Open joining"}</button>{e.status==="PUBLISHED"&&<button className="btn btn-primary" disabled={busy} onClick={()=>act("MARK_LIVE")}>Mark live</button>}{["PUBLISHED","LIVE"].includes(e.status)&&<button className="btn btn-outline" disabled={busy} onClick={()=>act("COMPLETE")}>Mark completed</button>}{!["COMPLETED","CANCELLED"].includes(e.status)&&<button className="btn btn-danger" disabled={busy} onClick={()=>{if(confirm("Cancel this event?"))act("CANCEL")}}>Cancel event</button>}</div>
 <h2 className="manage-heading">Participants ({e.participations.length})</h2><div className="manage-participants">{e.participations.map((p:any)=><div className="manage-participant" key={p.id}><span className="journey-person-avatar">{p.user.profile?.avatarUrl?<img src={p.user.profile.avatarUrl} alt=""/>:(p.user.profile?.displayName||"U").slice(0,1)}</span><span><strong>{p.user.profile?.displayName||"Connect.dev member"}</strong><small>{p.user.profile?.headline||p.user.profile?.organisation||"Participant"}</small></span><span className="manage-completion">{p.questionnaireCompletedAt?"Questionnaire ✓":"Questionnaire —"}<br/>{p.intentionsCompletedAt?"Intentions ✓":"Intentions —"}</span></div>)}</div>
 <div className="journey-footer"><Link href="/dashboard">Back to dashboard</Link><span>Participant answers are not displayed in this management list.</span></div></section></main>
}
