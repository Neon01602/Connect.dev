"use client";

import { ExternalLink, Github, Globe, Linkedin } from "lucide-react";

type ProfileLink = { platform: string; url: string };
function safeHref(value: string) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.toString() : null; }
  catch { return null; }
}
function PlatformIcon({ platform }: { platform: string }) {
  const value = platform.toLowerCase();
  if (value.includes("linkedin")) return <Linkedin size={15}/>;
  if (value.includes("github")) return <Github size={15}/>;
  if (value.includes("portfolio") || value.includes("website") || value.includes("web")) return <Globe size={15}/>;
  return <ExternalLink size={15}/>;
}
export default function ProfileLinkButtons({ links }: { links: ProfileLink[] }) {
  const valid = links.map(link => ({ ...link, href: safeHref(link.url) })).filter((link): link is ProfileLink & { href: string } => Boolean(link.href));
  if (!valid.length) return <p className="section-note">No social or professional links added yet.</p>;
  return <div className="profile-link-buttons" aria-label="Professional and social links">
    {valid.map((link, index) => <a className="profile-link-button" key={link.platform + link.href + index} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={"Open " + link.platform + " profile in a new tab"}>
      <PlatformIcon platform={link.platform}/><span>{link.platform}</span><ExternalLink className="profile-link-external" size={12}/>
    </a>)}
  </div>;
}
