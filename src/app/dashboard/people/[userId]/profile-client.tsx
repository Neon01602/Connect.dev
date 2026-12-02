"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Handshake, Sparkles } from "lucide-react";
import ProfileLinkButtons from "@/components/profile-link-buttons";
import LoadingState from "@/components/loading-state";

type PublicProfileData = {
  userId: string; displayName: string; headline: string | null; organisation: string | null;
  location: string | null; about: string | null; avatarUrl: string | null;
  recentWorks: string[]; achievements: string[]; skills: string[]; interests: string[];
  links: { platform: string; url: string }[]; event: { id: string; name: string };
  eventId: string; mutualMatch: boolean; popularityScore: number; totalConnections: number;
  connectionStatus: "CONNECTED" | "REQUEST_SENT" | "REQUEST_RECEIVED" | "NONE";
};

export default function PublicProfile() {
  const params = useParams<{ userId: string }>();
  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true); setError(""); setProfile(null);
    fetch("/api/people/" + params.userId, { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Profile unavailable.");
        return data.profile as PublicProfileData;
      })
      .then(data => { if (active) setProfile(data); })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Profile unavailable."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.userId]);

  const sendRequest = async (): Promise<boolean> => {
    if (!profile || busy || profile.connectionStatus !== "NONE") return false;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/connections/requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId: profile.userId, eventId: profile.eventId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send request.");
      setProfile(old => old ? { ...old, connectionStatus: "REQUEST_SENT" } : old);
      setNotice("Connection request sent.");
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send request.");
      return false;
    } finally { setBusy(false); }
  };

  if (loading) return <main className="journey-shell"><LoadingState label="Loading participant profile" variant="card"/></main>;
  if (error && !profile) return <main className="journey-shell"><div className="card" role="alert"><h2>Profile unavailable</h2><p>{error}</p><Link href="/dashboard">Back to dashboard</Link></div></main>;
  if (!profile) return null;

  return <main className="journey-shell">
    <div className="journey-top"><Link href="/dashboard">← Dashboard</Link><span>Participant profile · {profile.event.name}</span></div>
    <section className="card journey-card">
      <div className="profile-header">
        <div className="avatar profile-avatar">{profile.avatarUrl ? <img src={profile.avatarUrl} alt={profile.displayName + " profile"}/> : profile.displayName.slice(0,1)}</div>
        <div><h1>{profile.displayName}</h1><p>{profile.headline} {profile.organisation && " · " + profile.organisation}</p><small>{profile.location}</small></div>
        <div className="public-profile-stats">
          <div><strong>{profile.popularityScore}/100</strong><small>Network size + profile completeness</small></div>
          <div><strong>{profile.totalConnections}</strong><small>Total connections</small></div>
        </div>
      </div>
      <div className="public-profile-context">
        <span className="pill">Discovered at {profile.event.name}</span>
        {profile.mutualMatch && <span className="pill public-mutual-pill"><Sparkles size={12}/> Mutual match</span>}
      </div>
      {error && <div className="journey-alert error" role="alert">{error}</div>}
      {notice && <div className="journey-alert success" role="status">{notice}</div>}
      <div className="public-profile-connect">
        {profile.connectionStatus === "NONE" && <button className="btn btn-primary" type="button" disabled={busy} onClick={()=>setConfirmOpen(true)}>{busy ? <><span className="loading-spinner" aria-hidden="true"/> Sending request…</> : <><Handshake size={15}/> Connect</>}</button>}
        {profile.connectionStatus === "REQUEST_SENT" && <span className="pill"><Check size={12}/> Request sent</span>}
        {profile.connectionStatus === "REQUEST_RECEIVED" && <span className="pill">They sent you a request · Review in Connection requests</span>}
        {profile.connectionStatus === "CONNECTED" && <span className="pill"><Check size={12}/> Connected</span>}
      </div>
      <h3>About</h3><p>{profile.about || "No about information added."}</p>
      <h3>Skills</h3><div className="toolbar-actions">{profile.skills.map(skill => <span className="pill" key={skill}>{skill}</span>)}</div>
      <h3>Interests</h3><div className="toolbar-actions">{profile.interests.map(interest => <span className="pill" key={interest}>{interest}</span>)}</div>
      <h3>Recent works & achievements</h3>
      {[...profile.recentWorks, ...profile.achievements].map((item, index) => {
        const parts = item.split(" | "); const candidate = parts.length > 1 ? parts[parts.length - 1] : "";
        const validUrl = /^https?:\/\//i.test(candidate);
        return <p key={index}>{validUrl ? <>{parts.slice(0,-1).join(" | ")} · <a href={candidate} target="_blank" rel="noopener noreferrer">View project</a></> : item}</p>;
      })}
      <h3>Social & professional links</h3><ProfileLinkButtons links={profile.links || []}/>
      {confirmOpen&&<div className="profile-confirm-backdrop" role="presentation"><section className="profile-confirm-sheet" role="dialog" aria-modal="true" aria-labelledby="connect-confirm-title"><div className="journey-eyebrow">CONNECTION REQUEST</div><h2 id="connect-confirm-title">Connect with {profile.displayName}?</h2><p>This request will be associated with <strong>{profile.event.name}</strong>. A mutual match is only a relevance signal; it does not create a connection automatically.</p><div className="profile-confirm-actions"><button className="btn btn-outline" type="button" disabled={busy} onClick={()=>setConfirmOpen(false)}>Cancel</button><button className="btn btn-primary" type="button" disabled={busy} onClick={async()=>{if(await sendRequest())setConfirmOpen(false);}}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Sending…</>:<><Handshake size={14}/> Send request</>}</button></div></section></div>}
      <div className="journey-note">Connection status: {profile.connectionStatus.replaceAll("_"," ")}</div>
    </section>
  </main>;
}
