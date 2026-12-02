"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowUpRight, Award, BriefcaseBusiness, Check, Code2, Compass, Handshake, MapPin, Sparkles, Users } from "lucide-react";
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

function WorkCard({ item, kind }: { item: string; kind: "work" | "achievement" }) {
  const parts = item.split(" | ");
  const candidate = parts.length > 1 ? parts[parts.length - 1] : "";
  const validUrl = /^https?:\\/\\//i.test(candidate);
  const title = validUrl ? parts.slice(0, -1).join(" | ") : item;
  const Icon = kind === "work" ? Code2 : Award;
  return <article className="public-profile-feature">
    <span className="public-profile-feature-icon"><Icon size={17}/></span>
    <div className="public-profile-feature-copy">
      <strong>{title}</strong>
      <small>{kind === "work" ? "Featured work" : "Achievement"}</small>
    </div>
    {validUrl && <a className="public-profile-feature-link" href={candidate} target="_blank" rel="noopener noreferrer" aria-label={"View " + title}><ArrowUpRight size={16}/></a>}
  </article>;
}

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

  const works = profile.recentWorks || [];
  const achievements = profile.achievements || [];
  const skills = profile.skills || [];
  const interests = profile.interests || [];
  const links = profile.links || [];
  const initials = profile.displayName.trim().split(/\\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  return <main className="journey-shell public-profile-shell">
    <div className="journey-top"><Link href="/dashboard">← Dashboard</Link><span>Community member · {profile.event.name}</span></div>
    <section className="public-profile-hero">
      <div className="public-profile-hero-glow" aria-hidden="true"/>
      <div className="public-profile-hero-main">
        <div className="avatar profile-avatar public-profile-avatar">{profile.avatarUrl ? <img src={profile.avatarUrl} alt={profile.displayName + " profile"}/> : initials || "U"}</div>
        <div className="public-profile-identity">
          <div className="journey-eyebrow">CONNECT.DEV MEMBER</div>
          <h1>{profile.displayName}</h1>
          <p className="public-profile-headline">{profile.headline || "Professional community member"}{profile.organisation && <><span> at </span><strong>{profile.organisation}</strong></>}</p>
          {profile.location && <span className="public-profile-location"><MapPin size={14}/>{profile.location}</span>}
        </div>
      </div>
      <div className="public-profile-hero-footer">
        <div className="public-profile-context">
          <span className="public-profile-event-tag"><Sparkles size={13}/> Met at {profile.event.name}</span>
          {profile.mutualMatch && <span className="pill public-mutual-pill"><Sparkles size={12}/> Mutual match</span>}
        </div>
        <div className="public-profile-connect">
          {profile.connectionStatus === "NONE" && <button className="btn btn-primary" type="button" disabled={busy} onClick={()=>setConfirmOpen(true)}>{busy ? <><span className="loading-spinner" aria-hidden="true"/> Sending request…</> : <><Handshake size={15}/> Connect</>}</button>}
          {profile.connectionStatus === "REQUEST_SENT" && <span className="pill"><Check size={12}/> Request sent</span>}
          {profile.connectionStatus === "REQUEST_RECEIVED" && <span className="pill">They sent you a request · Review in Connection requests</span>}
          {profile.connectionStatus === "CONNECTED" && <span className="public-connected-label"><Check size={13}/> Connected</span>}
        </div>
      </div>
    </section>

    {error && <div className="journey-alert error" role="alert">{error}</div>}
    {notice && <div className="journey-alert success" role="status">{notice}</div>}

    <section className="public-profile-stat-grid" aria-label="Professional network snapshot">
      <article className="public-profile-stat-card"><span className="public-profile-stat-icon"><Users size={17}/></span><strong>{profile.totalConnections}</strong><small>Connections</small></article>
      <article className="public-profile-stat-card"><span className="public-profile-stat-icon"><Sparkles size={17}/></span><strong>{profile.popularityScore}<small className="public-profile-out-of">/100</small></strong><small>Profile momentum</small></article>
      <article className="public-profile-stat-card"><span className="public-profile-stat-icon"><BriefcaseBusiness size={17}/></span><strong>{works.length}</strong><small>Featured works</small></article>
      <article className="public-profile-stat-card"><span className="public-profile-stat-icon"><Award size={17}/></span><strong>{achievements.length}</strong><small>Achievements</small></article>
    </section>
    <p className="public-profile-score-note">Profile momentum is a platform estimate based on network size and profile completeness, not a measure of professional ability.</p>

    <div className="public-profile-content-grid">
      <div className="public-profile-main-column">
        <section className="public-profile-section">
          <div className="public-profile-section-heading"><span className="public-profile-section-icon"><Compass size={17}/></span><div><h2>My story</h2><p>A little context beyond the headline</p></div></div>
          <p className="public-profile-about">{profile.about || "This member hasn’t added an introduction yet."}</p>
        </section>
        <section className="public-profile-section">
          <div className="public-profile-section-heading"><span className="public-profile-section-icon"><Code2 size={17}/></span><div><h2>Skills & strengths</h2><p>What this member brings to the table</p></div></div>
          {skills.length ? <div className="public-profile-tags">{skills.map(skill => <span className="public-profile-skill-tag" key={skill}>{skill}</span>)}</div> : <p className="public-profile-empty">No skills added yet.</p>}
        </section>
        <section className="public-profile-section">
          <div className="public-profile-section-heading"><span className="public-profile-section-icon"><Sparkles size={17}/></span><div><h2>Curious about</h2><p>Topics and areas of interest</p></div></div>
          {interests.length ? <div className="public-profile-tags public-profile-interest-tags">{interests.map(interest => <span className="public-profile-interest-tag" key={interest}>{interest}</span>)}</div> : <p className="public-profile-empty">No interests added yet.</p>}
        </section>
        <section className="public-profile-section">
          <div className="public-profile-section-heading"><span className="public-profile-section-icon"><Code2 size={17}/></span><div><h2>Selected work</h2><p>Projects and things built along the way</p></div></div>
          {works.length ? <div className="public-profile-feature-list">{works.map((item,index)=><WorkCard item={item} kind="work" key={"work-"+index}/>)}</div> : <p className="public-profile-empty">No projects showcased yet.</p>}
        </section>
        <section className="public-profile-section">
          <div className="public-profile-section-heading"><span className="public-profile-section-icon"><Award size={17}/></span><div><h2>Milestones & recognition</h2><p>Highlights worth celebrating</p></div></div>
          {achievements.length ? <div className="public-profile-feature-list">{achievements.map((item,index)=><WorkCard item={item} kind="achievement" key={"achievement-"+index}/>)}</div> : <p className="public-profile-empty">No achievements added yet.</p>}
        </section>
      </div>
      <aside className="public-profile-side-column">
        <section className="public-profile-side-card">
          <div className="public-profile-section-heading"><span className="public-profile-section-icon"><Users size={17}/></span><div><h2>Networking context</h2><p>Your shared starting point</p></div></div>
          <div className="public-profile-event-context"><span>DISCOVERED AT</span><strong>{profile.event.name}</strong>{profile.mutualMatch ? <small><Sparkles size={12}/> You’re a mutual match for this event</small> : <small>Connected through the same event community</small>}</div>
        </section>
        <section className="public-profile-side-card">
          <div className="public-profile-section-heading"><span className="public-profile-section-icon"><ArrowUpRight size={17}/></span><div><h2>Find me elsewhere</h2><p>Social and professional spaces</p></div></div>
          {links.length ? <ProfileLinkButtons links={links}/> : <p className="public-profile-empty">No social or professional links added yet.</p>}
        </section>
      </aside>
    </div>

    {confirmOpen&&<div className="profile-confirm-backdrop" role="presentation"><section className="profile-confirm-sheet" role="dialog" aria-modal="true" aria-labelledby="connect-confirm-title"><div className="journey-eyebrow">CONNECTION REQUEST</div><h2 id="connect-confirm-title">Connect with {profile.displayName}?</h2><p>This request will be associated with <strong>{profile.event.name}</strong>. A mutual match is only a relevance signal; it does not create a connection automatically.</p><div className="profile-confirm-actions"><button className="btn btn-outline" type="button" disabled={busy} onClick={()=>setConfirmOpen(false)}>Cancel</button><button className="btn btn-primary" type="button" disabled={busy} onClick={async()=>{if(await sendRequest())setConfirmOpen(false);}}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Sending…</>:<><Handshake size={14}/> Send request</>}</button></div></section></div>}
  </main>;
}
