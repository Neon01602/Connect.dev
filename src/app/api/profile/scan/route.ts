import { NextResponse } from "next/server";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

function isPrivateAddress(address: string) {
  const value = address.toLowerCase();
  if (value === "::1" || value.startsWith("fe80:") || value.startsWith("fc") || value.startsWith("fd")) return true;
  if (value.includes(":")) return false;
  const parts = value.split(".").map(Number);
  return parts.length !== 4 || parts[0] === 10 || parts[0] === 127 || parts[0] === 0 ||
    (parts[0] === 169 && parts[1] === 254) || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) || parts[0] >= 224;
}

function decode(value: string) {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function safeImage(value: string, base: URL) {
  try { const url = new URL(value, base); return url.protocol === "https:" ? url.toString() : ""; }
  catch { return ""; }
}

async function fetchPortfolio(url: URL) {
  if (url.protocol !== "https:" || url.username || url.password || isIP(url.hostname)) {
    throw new Error("Use a public HTTPS portfolio URL.");
  }
  const records = await lookup(url.hostname, { all: true, verbatim: true });
  if (!records.length || records.some(record => isPrivateAddress(record.address))) {
    throw new Error("This website address is not allowed.");
  }
  const response = await fetch(url.toString(), {
    redirect: "manual", signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": "Connect.dev-ProfileImporter/1.0", Accept: "text/html" },
  });
  if (response.status >= 300 && response.status < 400) throw new Error("This website redirects. Enter its final HTTPS URL.");
  if (!response.ok) throw new Error("The portfolio website could not be read.");
  if (!(response.headers.get("content-type") || "").includes("text/html")) throw new Error("The URL must point to a public HTML portfolio page.");
  const html = (await response.text()).slice(0, 500_000);
  const meta = (name: string) => {
    for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
      const attributes: Record<string, string> = {};
      for (const match of tag.matchAll(/([a-z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
        attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? "";
      }
      if ((attributes.name || attributes.property || "").toLowerCase() === name.toLowerCase() && attributes.content) {
        return decode(attributes.content);
      }
    }
    return "";
  };
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
  const description = meta("description") || meta("og:description");
  return {
    platform: "Portfolio", url: url.toString(), title: title.slice(0, 120),
    description: description.slice(0, 500), siteName: meta("og:site_name"),
    imageUrl: safeImage(meta("og:image"), url),
  };
}

type GitHubRepo = {
  name?: string; description?: string | null; html_url?: string; language?: string | null;
  topics?: string[]; stargazers_count?: number; fork?: boolean;
};
async function fetchGitHub(username: string) {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  const profileResponse = await fetch("https://api.github.com/users/" + encodeURIComponent(username), {
    headers, signal: AbortSignal.timeout(8000), cache: "no-store",
  });
  if (!profileResponse.ok) throw new Error(profileResponse.status === 404 ? "GitHub user not found." : "GitHub profile could not be fetched.");
  const profile = await profileResponse.json();
  const reposResponse = await fetch("https://api.github.com/users/" + encodeURIComponent(username) + "/repos?sort=updated&per_page=8&type=owner", {
    headers, signal: AbortSignal.timeout(8000), cache: "no-store",
  });
  const repos: GitHubRepo[] = reposResponse.ok ? await reposResponse.json() : [];
  const projects = repos.filter(repo => !repo.fork).slice(0, 6).map(repo => ({
    name: String(repo.name || "").slice(0, 100),
    description: String(repo.description || "Public GitHub repository").slice(0, 220),
    url: String(repo.html_url || ""), language: String(repo.language || ""),
    topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 8).map(String) : [],
    stars: Number(repo.stargazers_count || 0),
  }));
  const skills = [...new Set(projects.flatMap(repo => [repo.language, ...repo.topics]).filter((item): item is string => Boolean(item)))].slice(0, 20);
  return {
    platform: "GitHub", url: profile.html_url, username: profile.login,
    name: profile.name || "", bio: profile.bio || "", company: profile.company || "",
    location: profile.location || "", avatarUrl: profile.avatar_url || "",
    blog: profile.blog || "", publicRepos: Number(profile.public_repos || 0),
    followers: Number(profile.followers || 0), following: Number(profile.following || 0),
    skills, projects,
  };
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const body = await request.json() as { url?: string };
    if (typeof body.url !== "string" || body.url.length > 500) {
      return NextResponse.json({ error: "Enter a valid profile or portfolio URL." }, { status: 400 });
    }
    const url = new URL(body.url.trim());
    if (url.protocol !== "https:") return NextResponse.json({ error: "Only HTTPS links are supported." }, { status: 400 });
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "github.com" || host === "api.github.com") {
      const username = url.pathname.split("/").filter(Boolean)[0];
      if (!username || ["features", "topics", "collections", "marketplace", "settings"].includes(username.toLowerCase())) {
        return NextResponse.json({ error: "Enter a GitHub user profile URL, not a repository or site page." }, { status: 400 });
      }
      return NextResponse.json({ result: await fetchGitHub(username) });
    }
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
      return NextResponse.json({
        result: { platform: "LinkedIn", url: "https://www.linkedin.com" + url.pathname.replace(/\/$/, ""), manualOnly: true },
        notice: "LinkedIn does not provide unrestricted public-profile scraping. We saved the profile link for display; add LinkedIn details manually or use an approved LinkedIn OAuth integration.",
      });
    }
    return NextResponse.json({ result: await fetchPortfolio(url) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to scan this link." }, { status: 400 });
  }
}
