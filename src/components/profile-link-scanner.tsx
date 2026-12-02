"use client";

import { useState } from "react";
import { Github, Linkedin, Globe, ScanSearch, CheckCircle2 } from "lucide-react";

type Profile = {
  displayName: string; designation: string; organisation: string; location: string;
  about: string; avatarUrl: string; discoverable: boolean; emailVisible: boolean;
  recentWorks: string[]; achievements: string[]; skills: string[]; interests: string[];
  links: { platform: string; url: string }[];
  networkOverview: { connections: number; eventsAttended: number };
};
type ScanResult = {
  platform: string; url: string; manualOnly?: boolean; notice?: string;
  title?: string; description?: string; siteName?: string; imageUrl?: string;
  username?: string; name?: string; bio?: string; company?: string; location?: string;
  avatarUrl?: string; blog?: string; publicRepos?: number; followers?: number;
  following?: number; skills?: string[];
  projects?: { name: string; description: string; url: string; language: string; topics: string[]; stars: number }[];
};

export default function ProfileLinkScanner({ profile, onApplied }: { profile: Profile; onApplied: (profile: Profile) => void }) {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);

  const scan = async () => {
    setScanning(true); setError(""); setNotice(""); setResult(null);
    try {
      const response = await fetch("/api/profile/scan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to scan this link.");
      setResult(data.result); setNotice(data.notice || "");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to scan this link."); }
    finally { setScanning(false); }
  };

  const apply = async () => {
    if (!result || saving) return;
    setSaving(true); setError("");
    const links = [...profile.links];
    if (!links.some(link => link.url.replace(/\/$/, "") === result.url.replace(/\/$/, ""))) {
      links.push({ platform: result.platform, url: result.url });
    }
    if (result.blog && /^https:\/\//i.test(result.blog) && !links.some(link => link.url === result.blog)) {
      links.push({ platform: "Website", url: result.blog });
    }
    const projectLines = (result.projects || []).map(project =>
      project.name + " — " + (project.description || "Public GitHub project") + " | " + project.url
    );
    if (result.title && result.description) projectLines.push(result.title + " — " + result.description);
    const updated: Profile = {
      ...profile,
      designation: profile.designation || "",
      organisation: profile.organisation || result.company || result.siteName || "",
      location: profile.location || result.location || "",
      about: profile.about || result.bio || result.description || "",
      avatarUrl: profile.avatarUrl || result.avatarUrl || "",
      skills: [...new Set([...profile.skills, ...(result.skills || [])])].slice(0, 30),
      recentWorks: [...new Set([...profile.recentWorks, ...projectLines])].slice(0, 20),
      links: links.slice(0, 10),
    };
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: updated.displayName, designation: updated.designation,
          organisation: updated.organisation, location: updated.location,
          about: updated.about, avatarUrl: updated.avatarUrl, skills: updated.skills,
          interests: updated.interests, recentWorks: updated.recentWorks,
          achievements: updated.achievements, links: updated.links,
          discoverable: updated.discoverable, emailVisible: updated.emailVisible,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save imported profile data.");
      onApplied(updated); setResult(null); setUrl("");
      setNotice("Imported information has been added to your profile.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save imported profile data."); }
    finally { setSaving(false); }
  };

  return <section className="card profile-link-scanner">
    <div className="section-head"><div><div className="section-title"><ScanSearch size={17} style={{verticalAlign:"-3px",marginRight:7}}/> Link scanner</div><p className="section-note">Import public professional details from GitHub or your portfolio. Review before adding them to your profile.</p></div></div>
    <div className="profile-scanner-input"><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="Paste a GitHub, LinkedIn or portfolio URL" aria-label="Profile or portfolio URL"/><button className="btn btn-primary" type="button" onClick={scan} disabled={scanning || !url.trim()}>{scanning ? <><span className="loading-spinner" aria-hidden="true"/>Scanning…</> : "Scan link"}</button></div>
    <p className="section-note">GitHub: public profile and repositories · Portfolio: public page title and description · LinkedIn: link only (details must be added manually).</p>
    {error && <p role="alert" className="scanner-error">{error}</p>}
    {notice && <p className="scanner-notice">{notice}</p>}
    {result && <div className="scanner-preview">
      <div className="scanner-preview-title">{result.platform === "GitHub" ? <Github size={16}/> : result.platform === "LinkedIn" ? <Linkedin size={16}/> : <Globe size={16}/>} <strong>{result.name || result.title || result.username || result.platform}</strong></div>
      {result.manualOnly ? <p>We can add your LinkedIn profile link, but cannot automatically extract profile details without an approved LinkedIn integration.</p> : <>
        {(result.bio || result.description) && <p>{result.bio || result.description}</p>}
        {result.location && <p><strong>Location:</strong> {result.location}</p>}
        {result.company && <p><strong>Organisation:</strong> {result.company}</p>}
        {result.skills?.length ? <p><strong>Skills detected:</strong> {result.skills.join(", ")}</p> : null}
        {result.projects?.length ? <div><strong>Public projects found</strong><ul>{result.projects.map(project=><li key={project.url}><a href={project.url} target="_blank" rel="noreferrer">{project.name}</a> — {project.description} {project.language && <small>({project.language})</small>}</li>)}</ul></div> : null}
        {result.publicRepos !== undefined && <p><strong>GitHub activity:</strong> {result.publicRepos} public repositories · {result.followers} followers</p>}
      </>}
      <div className="scanner-preview-actions"><button className="btn btn-primary" type="button" onClick={apply} disabled={saving}>{saving ? <><span className="loading-spinner" aria-hidden="true"/>Adding…</> : <><CheckCircle2 size={14}/> Add to my profile</>}</button><button className="btn btn-light" type="button" onClick={()=>setResult(null)}>Discard</button></div>
    </div>}
  </section>;
}
