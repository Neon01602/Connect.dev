"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { EventQrGenerator, EventQrScanner } from "@/components/event-qr-tools";
import ProfileLinkScanner from "@/components/profile-link-scanner";
import ProfileLinkButtons from "@/components/profile-link-buttons";
import LoadingState from "@/components/loading-state";
import EventBrandingPreview from "@/components/event-branding-preview";
import {
  ArrowRight, Bell, CalendarDays, ChevronLeft, ChevronRight, Compass,
  ContactRound, Handshake, HelpCircle, LayoutDashboard, MapPin, Menu, Plus,
  Search, Settings, Sparkles, Ticket, Users, X, LogOut, ScanLine
} from "lucide-react";

type EventItem = {
  id: string; name: string; category: string; date: string; place: string;
  people: number; color: string; description: string; status: string;
  logoUrl: string | null; bannerUrl: string | null; primary: string; secondary: string;
  accessCode?: string | null; isOwner: boolean;
};

type EventApiRecord = {
  id: string; name: string; category: string; description: string; startsAt: string;
  venue: string | null; format: string; status: string; createdById: string;
  branding?: { logoUrl: string | null; bannerUrl: string | null; primary: string; secondary: string } | null;
  accessCode?: string | null; _count?: { participations: number };
};

type ProfileData = {
  displayName: string; designation: string; organisation: string; location: string;
  about: string; avatarUrl: string; discoverable: boolean; emailVisible: boolean; recentWorks: string[]; achievements: string[];
  skills: string[]; interests: string[]; links: { platform: string; url: string }[];
  networkOverview: { connections: number; eventsAttended: number };
};
type ProfileForm = {
  displayName: string; designation: string; organisation: string; location: string;
  about: string; avatarUrl: string; recentWorks: string; achievements: string;
  skills: string; interests: string; links: string;
};
type NetworkMutual = {
  userId: string; displayName: string; headline: string; organisation: string;
  location: string; avatarUrl: string | null; skills: string[]; interests: string[];
  score: number; reasons: string[]; eventId: string; eventName: string;
};
type NetworkPerson = { id: string; displayName: string; headline: string; organisation?: string; location?: string; avatarUrl: string | null };
type NetworkRequest = { id: string; message: string | null; createdAt: string; person: NetworkPerson; event: { id: string; name: string } };
type NetworkConnection = { id: string; connectedAt: string; person: NetworkPerson; event: { id: string; name: string } };
type NetworkData = { mutuals: NetworkMutual[]; incomingRequests: NetworkRequest[]; outgoingRequests: NetworkRequest[]; connections: NetworkConnection[] };
const emptyProfile: ProfileData = {
  displayName: "", designation: "", organisation: "", location: "", about: "",
  avatarUrl: "", discoverable: true, emailVisible: false, recentWorks: [], achievements: [], skills: [], interests: [], links: [],
  networkOverview: { connections: 0, eventsAttended: 0 },
};
const profileToForm = (profile: ProfileData): ProfileForm => ({
  displayName: profile.displayName, designation: profile.designation, organisation: profile.organisation,
  location: profile.location, about: profile.about, avatarUrl: profile.avatarUrl,
  recentWorks: profile.recentWorks.join("\\n"), achievements: profile.achievements.join("\\n"),
  skills: profile.skills.join(", "), interests: profile.interests.join(", "),
  links: profile.links.map(link => link.platform + "|" + link.url).join("\\n"),
});

const navigation = [
  { label: "Home", icon: LayoutDashboard, group: "OVERVIEW" },
  { label: "Events", icon: CalendarDays, group: "OVERVIEW" },
  { label: "Discover people", icon: Compass, group: "OVERVIEW" },
  { label: "Connection requests", icon: ContactRound, group: "YOUR NETWORK" },
  { label: "Mutual matches", icon: Sparkles, group: "YOUR NETWORK" },
  { label: "Connections", icon: Handshake, group: "YOUR NETWORK" },
  { label: "My profile", icon: Users, group: "ACCOUNT" },
  { label: "Settings", icon: Settings, group: "ACCOUNT" },
];

const guideSteps = [
  { section: "Home", title: "Welcome to your Connect.dev workspace", body: "This is your personal starting point. Your account is intentionally empty: we do not add sample events, people, matches or connections. Your activity will appear here as you use the platform.", action: "Start exploring" },
  { section: "Events", title: "Events are where networking begins", body: "Open Events to see events you have joined and events available to discover. Use Create event to organise an event, or Join event to enter an event code shared with you.", action: "Show me Events" },
  { section: "Discover people", title: "Discover people through shared context", body: "After joining an event and completing its questionnaire and networking intentions, recommendations can help you find relevant participants. A new account has no recommendations yet.", action: "Show me Discover people" },
  { section: "Connection requests", title: "You stay in control of connections", body: "When someone sends you a connection request, it appears here. Accepting establishes a connection; declining or dismissing a notification are different actions.", action: "Show me requests" },
  { section: "Mutual matches", title: "A match is a signal, not a connection", body: "Mutual matches indicate that two participants may be relevant to each other. You still need to send and accept a connection request before becoming connected.", action: "Show me matches" },
  { section: "Connections", title: "Your accepted connections stay with you", body: "This is your ongoing network. Connections can remain available after the event where you first met has ended.", action: "Show me Connections" },
  { section: "My profile", title: "Your profile is universal", body: "This page displays your professional identity, work, achievements, interests, skills and links. To change these details, open Settings and choose Edit profile. Event questionnaire answers stay separate.", action: "Show me My profile" },
  { section: "Settings", title: "Manage your account and profile", body: "Use Edit profile here to update your universal profile. Account, privacy, notification and security preferences also belong in Settings.", action: "Show me Settings" },
];

export default function DashboardClient({ userName, userId }: { userName: string; userId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initials = userName.split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase() || "U";
  const [active, setActive] = useState("Home");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [create, setCreate] = useState(false);
  const [join, setJoin] = useState(false);
  const [mobileMore, setMobileMore] = useState(false);
  const [query, setQuery] = useState("");
  const [connectionQuery, setConnectionQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [tourOpen, setTourOpen] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [place, setPlace] = useState("");
  const [code, setCode] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [eventBusy, setEventBusy] = useState(false);
  const [profile, setProfile] = useState<ProfileData>(emptyProfile);
  const [profileForm, setProfileForm] = useState<ProfileForm>(profileToForm(emptyProfile));
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [network, setNetwork] = useState<NetworkData>({ mutuals: [], incomingRequests: [], outgoingRequests: [], connections: [] });
  const [networkLoading, setNetworkLoading] = useState(true);
  const [networkBusy, setNetworkBusy] = useState(false);
  const [requestOverlayDismissed,setRequestOverlayDismissed]=useState(false);
  const [privacyBusy,setPrivacyBusy]=useState(false);
  const [deleteAccountOpen,setDeleteAccountOpen]=useState(false);
  const [deletePassword,setDeletePassword]=useState("");
  const [deleteConfirmation,setDeleteConfirmation]=useState("");
  const [deleteBusy,setDeleteBusy]=useState(false);

  const mapEvent = useCallback((event: EventApiRecord): EventItem => ({
    id: event.id, name: event.name, category: event.category,
    date: new Date(event.startsAt).toLocaleDateString(),
    place: event.venue || event.format, people: event._count?.participations ?? 0,
    color: "linear-gradient(120deg,#263212,#11150d)", description: event.description,
    logoUrl: event.branding?.logoUrl ?? null, bannerUrl: event.branding?.bannerUrl ?? null,
    primary: event.branding?.primary ?? "#C8FF00", secondary: event.branding?.secondary ?? "#090B08",
    status: event.status, accessCode: event.accessCode ?? null, isOwner: event.createdById === userId,
  }), [userId]);

  const refreshEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const response = await fetch("/api/events?scope=mine", { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load your events.");
      const data = await response.json() as { events: EventApiRecord[] };
      setEvents(data.events.map(mapEvent));
    } finally { setEventsLoading(false); }
  }, [mapEvent]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/events?scope=mine", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load your events.");
        return response.json() as Promise<{ events: EventApiRecord[] }>;
      })
      .then(data => { if (!cancelled) setEvents(data.events.map(mapEvent)); })
      .catch(() => { if (!cancelled) setNotice("Your events could not be loaded. Please refresh the page."); })
      .finally(() => { if (!cancelled) setEventsLoading(false); });
    return () => { cancelled = true; };
  }, [mapEvent]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/profile", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load your profile.");
        return response.json() as Promise<{ profile: ProfileData | null }>;
      })
      .then(data => {
        if (cancelled) return;
        const loaded = data.profile || { ...emptyProfile, displayName: userName };
        setProfile(loaded);
        setProfileForm(profileToForm(loaded));
      })
      .catch(() => { if (!cancelled) setNotice("Your profile could not be loaded. Please refresh the page."); })
      .finally(() => { if (!cancelled) setProfileLoading(false); });
    return () => { cancelled = true; };
  }, [userName]);

  const refreshNetwork = useCallback(async () => {
    const response = await fetch("/api/network", { cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load your network.");
    const data = await response.json() as NetworkData;
    setNetwork(data);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/network", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load your network.");
        return response.json() as Promise<NetworkData>;
      })
      .then(data => { if (!cancelled) setNetwork(data); })
      .catch(() => { if (!cancelled) setNotice("Your network could not be loaded. Please refresh the page."); })
      .finally(() => { if (!cancelled) setNetworkLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const incomingCode = searchParams.get("join");
    if (incomingCode) { setCode(incomingCode.toUpperCase()); setJoin(true); }
    const section = searchParams.get("section");
    const sectionMap: Record<string,string> = { requests: "Connection requests", matches: "Mutual matches", connections: "Connections", profile: "My profile", events: "Events", home: "Home" };
    if (section && sectionMap[section]) setActive(sectionMap[section]);
  }, [searchParams]);

  useEffect(() => {
    const key = "connectdev-guide-seen-" + userId;
    if (!window.localStorage.getItem(key)) setTourOpen(true);
  }, [userId]);

  const filtered = useMemo(
    () => events.filter(event => event.name.toLowerCase().includes(query.toLowerCase()) || event.category.toLowerCase().includes(query.toLowerCase())),
    [events, query]
  );
  const filteredConnections = useMemo(
    () => network.connections.filter(item => (item.person.displayName + " " + (item.person.headline || "") + " " + (item.person.organisation || "")).toLowerCase().includes(connectionQuery.toLowerCase())),
    [network.connections, connectionQuery]
  );

  const toast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const openGuide = (section = active) => {
    const index = guideSteps.findIndex(step => step.section === section);
    setTourIndex(index < 0 ? 0 : index);
    setTourOpen(true);
    setMobileMore(false);
  };

  const finishGuide = () => {
    window.localStorage.setItem("connectdev-guide-seen-" + userId, "true");
    setTourOpen(false);
  };

  const nextGuideStep = () => {
    const next = tourIndex + 1;
    if (next >= guideSteps.length) {
      finishGuide();
      return;
    }
    setTourIndex(next);
    setActive(guideSteps[next].section);
  };

  const createEvent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !date || eventBusy) return;
    setEventBusy(true);
    try {
      const startsAt = new Date(date + "T09:00:00").toISOString();
      const endsAt = new Date(new Date(startsAt).getTime() + 2 * 60 * 60 * 1000).toISOString();
      const response = await fetch("/api/events", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(), category: "Community", description: description.trim(),
          startsAt, endsAt, format: "OFFLINE", venue: place.trim() || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save the event.");
      await refreshEvents();
      setCreate(false); setActive("Events");
      setName(""); setDescription(""); setDate(""); setPlace("");
      toast("Draft saved to your account. Event code: " + data.event.accessCode);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Unable to save the event.");
    } finally { setEventBusy(false); }
  };

  const joinEvent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!code.trim() || eventBusy) return;
    setEventBusy(true);
    try {
      const response = await fetch("/api/events/join", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to join this event.");
      setJoin(false); setScannerOpen(false); setCode(""); setActive("Events");
      await refreshEvents();
      await refreshNetwork();
      toast("You joined " + data.event.name + ".");
      router.push(("/dashboard/events/" + data.event.id + "/welcome") as Route);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Unable to join this event.");
    } finally { setEventBusy(false); }
  };

  const savePrivacy = async (discoverable:boolean) => {
    setPrivacyBusy(true);
    try {
      const response=await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        displayName:profile.displayName||userName,designation:profile.designation,organisation:profile.organisation,
        location:profile.location,about:profile.about,avatarUrl:profile.avatarUrl,skills:profile.skills,
        interests:profile.interests,recentWorks:profile.recentWorks,achievements:profile.achievements,
        links:profile.links,discoverable,emailVisible:profile.emailVisible,
      })});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to update privacy.");
      setProfile(current=>({...current,discoverable}));toast("Privacy preference updated.");
    } catch(error){toast(error instanceof Error?error.message:"Unable to update privacy.");}
    finally{setPrivacyBusy(false);}
  };

  const deleteAccount = async () => {
    if(deleteBusy)return;setDeleteBusy(true);
    try{
      const response=await fetch("/api/account",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:deletePassword,confirmation:deleteConfirmation})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to delete account.");
      router.replace("/login");
    }catch(error){toast(error instanceof Error?error.message:"Unable to delete account.");}
    finally{setDeleteBusy(false);}
  };

  const removeConnection = async (connectionId:string) => {
    if(!confirm("Remove this connection?"))return;
    try{const response=await fetch("/api/connections/"+connectionId,{method:"DELETE"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to remove connection.");await refreshNetwork();toast("Connection removed.");}
    catch(error){toast(error instanceof Error?error.message:"Unable to remove connection.");}
  };

  const sendConnectionRequest = async (receiverId: string, eventId: string) => {
    if (networkBusy) return;
    setNetworkBusy(true);
    try {
      const response = await fetch("/api/connections/requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId, eventId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send request.");
      await refreshNetwork();
      toast("Connection request sent.");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Unable to send request.");
    } finally { setNetworkBusy(false); }
  };

  const updateConnectionRequest = async (requestId: string, action: "ACCEPT" | "DECLINE" | "WITHDRAW" | "DISMISS") => {
    if (networkBusy) return;
    setNetworkBusy(true);
    try {
      const response = await fetch("/api/connections/requests/" + requestId, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update request.");
      await refreshNetwork();
      toast(action === "ACCEPT" ? "Connection established." : "Request updated.");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Unable to update request.");
    } finally { setNetworkBusy(false); }
  };

  const openProfileEditor = () => {
    setProfileForm(profileToForm(profile));
    setProfileEditorOpen(true);
  };

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (profileSaving) return;
    const parseLines = (value: string) => value.split(/\r?\n/).map(item => item.trim()).filter(Boolean);
    const parseList = (value: string) => value.split(",").map(item => item.trim()).filter(Boolean);
    const links = parseLines(profileForm.links).map(line => {
      const separator = line.indexOf("|");
      return { platform: separator >= 0 ? line.slice(0, separator).trim() : "Website", url: separator >= 0 ? line.slice(separator + 1).trim() : line.trim() };
    });
    setProfileSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: profileForm.displayName, designation: profileForm.designation,
          organisation: profileForm.organisation, location: profileForm.location,
          about: profileForm.about, avatarUrl: profileForm.avatarUrl,
          recentWorks: parseLines(profileForm.recentWorks), achievements: parseLines(profileForm.achievements),
          skills: parseList(profileForm.skills), interests: parseList(profileForm.interests), links,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save your profile.");
      const refreshed = await fetch("/api/profile", { cache: "no-store" });
      if (!refreshed.ok) throw new Error("Profile saved, but could not reload it. Refresh the page.");
      const result = await refreshed.json() as { profile: ProfileData };
      setProfile(result.profile);
      setProfileForm(profileToForm(result.profile));
      await refreshNetwork();
      setProfileEditorOpen(false);
      router.refresh();
      toast("Profile updated successfully.");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally { setProfileSaving(false); }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to end the session.");
      router.replace("/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
      toast("Could not log out. Please try again.");
    }
  };

  const handleScannedCode = (detectedCode: string) => {
    setCode(detectedCode);
    setScannerOpen(false);
    toast("QR code detected. Review the event code and continue.");
  };

  const selectSection = (section: string) => {
    setActive(section);
    setMobileMore(false);
  };

  const primaryMobile = ["Home", "Events", "Mutual matches", "Connection requests", "My profile"];
  const activeGuide = guideSteps[tourIndex];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="dashboard-sidebar-logo-link" href="/dashboard" aria-label="Connect.dev dashboard"><img className="dashboard-sidebar-logo" src="/connect-dev-logo.png" alt="Connect.dev logo"/></a>
        {["OVERVIEW", "YOUR NETWORK", "ACCOUNT"].map(group => (
          <div key={group}>
            <div className="nav-label">{group}</div>
            {navigation.filter(item => item.group === group).map(({ label, icon: Icon }) => (
              <button key={label} className={"nav-link " + (active === label ? "active" : "")} onClick={() => selectSection(label)}>
                <Icon size={17} />{label}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar-bottom">
          <button className="nav-link" onClick={() => openGuide("Home")}><HelpCircle size={17}/> Guided tour & help</button>
          <div className="account-mini"><div className="avatar">{initials}</div><div><div className="account-mini-name">{userName}</div><div className="account-mini-type">Personal account</div></div></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          
          <div className="search"><Search size={15} className="search-icon"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search your events..."/></div>
          <div className="top-actions">
            <button className="icon-button help-icon" aria-label="Open guided tour" onClick={() => openGuide()}><HelpCircle size={17}/></button>\n            <button className="icon-button mobile-menu-button" aria-label="Open more sections" aria-expanded={mobileMore} onClick={() => setMobileMore(value => !value)}><Menu size={17}/></button>
            <button className="icon-button" aria-label="Notifications" onClick={() => router.push("/dashboard/notifications" as Route)}><Bell size={16}/></button>
            <div className="avatar">{initials}</div>
          </div>
        </header>

        <div className="page">
          <div className="page-heading-row">
            <div><div className="eyebrow">YOUR PERSONAL WORKSPACE</div><h1 className="page-title">{active === "Home" ? "Welcome, " + userName.split(" ")[0] : active}</h1><p className="page-subtitle">{active === "Home" ? "Your network starts with the people and events you choose." : sectionSubtitle(active)}</p></div>
            <button className="btn btn-outline guide-page-button" onClick={() => openGuide(active)}><HelpCircle size={14}/> How this works</button>
          </div>

          {active === "Home" && (
            <>
              <section className="welcome-card">
                <div className="welcome-copy"><div className="welcome-kicker">A FRESH START</div><h2>Your space. Your people. Your connections.</h2><p>There is nothing pre-filled here. Join an event or create one to start building your network at your own pace.</p><div className="welcome-actions"><button className="btn btn-primary" onClick={() => setActive("Events")}><CalendarDays size={14}/> Explore events</button><button className="btn btn-white" onClick={() => setJoin(true)}><Ticket size={14}/> Join with code</button></div></div>
                <div className="welcome-art"><div className="welcome-orbit orbit-one"/><div className="welcome-orbit orbit-two"/><div className="welcome-center"><Users size={31}/></div><span className="welcome-dot dot-one"/><span className="welcome-dot dot-two"/><span className="welcome-dot dot-three"/></div>
              </section>
              {events.filter(event=>event.status==="LIVE").map(event=><section className="live-now-card" key={event.id}><div className="live-now-copy"><span className="live-now-tag"><span/> LIVE NOW</span><h2>{event.name}</h2><p>{event.date} · {event.place}</p><div className="live-now-stats"><span><strong>{event.people}</strong> participants</span><span><strong>{network.mutuals.filter(match=>match.eventId===event.id).length}</strong> mutual matches</span></div></div><button className="btn btn-primary" onClick={()=>router.push((event.isOwner?"/dashboard/events/"+event.id+"/manage":"/dashboard/events/"+event.id+"/welcome") as Route)}>Open event space <ArrowRight size={14}/></button></section>)}
              <div className="home-columns">
                <section className="card home-panel">
                  <div className="section-head section-head-tight"><div><div className="section-title">Your events</div><div className="section-note">{events.length} event{events.length === 1 ? "" : "s"} created or joined</div></div><button className="btn btn-light" onClick={() => setActive("Events")}>View all <ArrowRight size={13}/></button></div>
                  {eventsLoading ? <LoadingState label="Loading your events" variant="inline"/> : events.length ? <div className="home-event-list">{events.slice(0, 3).map(event => <button key={event.id} className="home-event-row" onClick={() => setActive("Events")}><span className="home-event-icon"><CalendarDays size={16}/></span><span className="home-event-copy"><strong>{event.name}</strong><small>{event.date} · {event.people} participants</small></span><ArrowRight size={14}/></button>)}</div> : <EmptyState icon={<CalendarDays size={22}/>} title="You haven’t joined any events yet" body="Find an event and join using its QR code or unique event code." action={<><button className="btn btn-primary" onClick={() => setJoin(true)}><ScanLine size={13}/> Find & join an event</button><button className="btn btn-outline" onClick={() => setJoin(true)}><Ticket size={13}/> Enter unique event code</button></>}/>}
                </section>
                <section className="card home-panel">
                  <div className="section-head section-head-tight"><div><div className="section-title">Your network</div><div className="section-note">{network.connections.length} accepted connection{network.connections.length === 1 ? "" : "s"}</div></div><button className="btn btn-light" onClick={() => setActive("Connections")}>View <ArrowRight size={13}/></button></div>
                  {network.connections.length ? <div className="home-network-list">{network.connections.slice(0, 3).map(item => <PersonRow key={item.id} person={item.person} detail={item.event.name}/>)}</div> : <EmptyState icon={<Handshake size={22}/>} title="Your network is waiting" body="Find relevant event participants and send a request. Connections appear here after acceptance." action={<button className="btn btn-outline" onClick={() => setActive("Discover people")}>Discover people</button>}/>}
                </section>
              </div>
              <div className="guide-nudge"><div className="guide-nudge-icon"><HelpCircle size={18}/></div><div><strong>New to Connect.dev?</strong><p>Take a short guided tour to learn what each section does and where to start.</p></div><button className="btn btn-light" onClick={() => openGuide("Home")}>Start guide <ArrowRight size={13}/></button></div>
            </>
          )}

          {active === "Events" && (
            <>
              <div className="section-head events-toolbar"><div><div className="section-title">Your events</div><div className="section-note">Events you have created or joined. Your event activity starts empty.</div></div><div className="toolbar-actions"><button className="btn btn-outline" onClick={() => setJoin(true)}><ScanLine size={14}/> Scan / Join</button><button className="btn btn-primary" onClick={() => router.push("/dashboard/events/new")}><Plus size={14}/> Create event</button></div></div>
              {eventsLoading ? <div className="card"><LoadingState label="Loading your events" variant="inline"/></div> : filtered.length ? <div className="event-grid">{filtered.map(event => <EventCard key={event.id} event={event} onOpen={() => router.push((event.isOwner ? "/dashboard/events/" + event.id + "/manage" : "/dashboard/events/" + event.id + "/welcome") as Route)} onPublish={() => router.push(("/dashboard/events/" + event.id + "/edit") as Route)}/>)}</div> : <div className="card"><EmptyState icon={<CalendarDays size={24}/>} title={query ? "No matching events" : "No events to show yet"} body={query ? "Try a different search term." : "When you create an event or join one with an event code, it will appear here. Nothing is added automatically."} action={<><button className="btn btn-primary" onClick={() => router.push("/dashboard/events/new")}><Plus size={13}/> Create your first event</button><button className="btn btn-outline" onClick={() => setJoin(true)}><Ticket size={13}/> Join with code</button></>}/></div>}
            </>
          )}

          {active === "Discover people" && <section className="network-section">
            <div className="section-head"><div><div className="section-title">People relevant to you</div><div className="section-note">Matches are calculated from shared active events, skills, interests and organisation.</div></div><span className="pill">{network.mutuals.length} matches</span></div>
            {networkLoading ? <div className="card"><LoadingState label="Loading recommendations" variant="inline"/></div> : network.mutuals.length ? <div className="people-grid">{network.mutuals.map(person => <article className="card person-card" key={person.userId}><div className="person-card-top"><button className="person-avatar-button" onClick={() => router.push(("/dashboard/people/"+person.userId) as Route)} aria-label={"View "+person.displayName+" profile"}><PersonAvatar person={person}/></button><div className="person-card-identity"><strong>{person.displayName}</strong><small>{person.headline || person.organisation || person.location || "Connect.dev participant"}</small></div><span className="match-score">{person.score}%</span></div><div className="match-context"><span className="match-event">{person.eventName}</span>{person.reasons.map(reason => <span key={reason} className="match-reason">{reason}</span>)}</div><button className="btn btn-primary" disabled={networkBusy} onClick={() => sendConnectionRequest(person.userId, person.eventId)}> <Handshake size={14}/> Send connection request</button></article>)}</div> : <div className="card"><EmptyState icon={<Compass size={24}/>} title="No relevant matches yet" body="Join an event with other active participants and add skills or interests to your profile. Matching signals appear when there is meaningful overlap." action={<button className="btn btn-primary" onClick={() => setActive("My profile")}>Complete your profile</button>}/></div>}
          </section>}
          {active === "Connection requests" && <div className="network-section">
            <section className="card"><div className="section-title">Received requests</div><div className="section-note">Accepting a request creates a persistent connection.</div>{networkLoading ? <LoadingState label="Loading connection requests" variant="inline"/> : network.incomingRequests.length ? network.incomingRequests.map(item => <div className="request-row" key={item.id}><PersonRow person={item.person} detail={"From " + item.event.name}/><div className="request-actions"><button className="btn btn-primary" disabled={networkBusy} onClick={() => updateConnectionRequest(item.id,"ACCEPT")}>{networkBusy?<><span className="loading-spinner" aria-hidden="true"/>Accepting…</>:"Accept"}</button><button className="btn btn-outline" disabled={networkBusy} onClick={() => updateConnectionRequest(item.id,"DECLINE")}>{networkBusy?<><span className="loading-spinner" aria-hidden="true"/>Declining…</>:"Decline"}</button><button className="btn btn-light" disabled={networkBusy} onClick={() => updateConnectionRequest(item.id,"DISMISS")}>{networkBusy?<><span className="loading-spinner" aria-hidden="true"/>Dismissing…</>:"Dismiss"}</button></div></div>) : <EmptyState icon={<ContactRound size={22}/>} title="No incoming requests" body="New requests from event participants will appear here."/>}</section>
            <section className="card"><div className="section-title">Sent requests</div>{network.outgoingRequests.length ? network.outgoingRequests.map(item => <div className="request-row" key={item.id}><PersonRow person={item.person} detail={"Waiting for response · " + item.event.name}/><button className="btn btn-outline" disabled={networkBusy} onClick={() => updateConnectionRequest(item.id,"WITHDRAW")}>{networkBusy?<><span className="loading-spinner" aria-hidden="true"/>Withdrawing…</>:"Withdraw"}</button></div>) : <p className="section-note">You have no pending outgoing requests.</p>}</section>
          </div>}
          {active === "Mutual matches" && <div className="card"><div className="section-head"><div><div className="section-title">Mutual matches</div><div className="section-note">A relevance signal, not a confirmed connection. Send a request to connect.</div></div><span className="pill">{network.mutuals.length}</span></div>{network.mutuals.length ? <div className="people-grid">{network.mutuals.map(person => <article className="person-card person-card-compact" key={person.userId}><div className="person-card-top"><PersonAvatar person={person}/><div className="person-card-identity"><strong>{person.displayName}</strong><small>{person.headline || person.organisation || "Event participant"}</small></div><span className="match-score">{person.score}%</span></div><div className="match-context"><span className="match-event">{person.eventName}</span>{person.reasons.slice(0,3).map(reason=><span className="match-reason" key={reason}>{reason}</span>)}</div><button className="btn btn-primary" disabled={networkBusy} onClick={() => sendConnectionRequest(person.userId,person.eventId)}>{networkBusy?<><span className="loading-spinner" aria-hidden="true"/>Sending…</>:"Send request"}</button></article>)}</div> : <EmptyState icon={<Sparkles size={24}/>} title="No mutual matches yet" body="Add skills and interests, then join an event with other participants to discover relevant people."/>}</div>}
          {active === "Connections" && <div className="card"><div className="section-head"><div><div className="section-title">Your connections</div><div className="section-note">Accepted connections stay in your network after an event ends.</div></div><span className="pill">{network.connections.length}</span></div><div className="connection-search"><input className="input" value={connectionQuery} onChange={event=>setConnectionQuery(event.target.value)} placeholder="Search connections by name, role or organisation" aria-label="Search connections"/></div>{networkLoading?<LoadingState label="Loading connections" variant="inline"/>:filteredConnections.length ? <div className="connections-list">{filteredConnections.map(item => <div className="connection-row" key={item.id}><button className="connection-person-button" onClick={() => router.push(("/dashboard/people/"+item.person.id) as Route)}><PersonRow person={item.person} detail={"Connected via " + item.event.name}/></button><div className="connection-controls"><span className="connection-date">{new Date(item.connectedAt).toLocaleDateString()}</span><button className="btn btn-light" onClick={() => removeConnection(item.id)}>{networkBusy?<><span className="loading-spinner" aria-hidden="true"/>Removing…</>:"Remove"}</button></div></div>)}</div> : <EmptyState icon={<Handshake size={24}/>} title={connectionQuery?"No matching connections":"Your connections will appear here"} body={connectionQuery?"Try another name or organisation.":"When a recipient accepts your connection request, the connection is saved here."}/>}</div>}

          {active === "My profile" && <>{network.mutuals.length>0&&<div className="profile-mutual-banner"><Sparkles size={18}/><span><strong>{network.mutuals.length} mutual match{network.mutuals.length===1?"":"es"} waiting</strong><small>These people may be relevant to your goals. A match is not a connection until a request is accepted.</small></span><button className="btn btn-light" onClick={()=>setActive("Mutual matches")}>View matches <ArrowRight size={13}/></button></div>}<div className="profile-layout">
            <section className="card">
              <div className="profile-header">
                <div className="avatar profile-avatar" role={profile.avatarUrl ? "img" : undefined} aria-label={profile.avatarUrl ? profile.displayName + " profile picture" : undefined} style={profile.avatarUrl ? { backgroundImage: "url(" + JSON.stringify(profile.avatarUrl) + ")", backgroundSize: "cover", backgroundPosition: "center" } : undefined}>{!profile.avatarUrl && (profile.displayName || userName).split(/\s+/).map(part => part[0]).slice(0,2).join("").toUpperCase()}</div>
                <div><div className="section-title">{profile.displayName || userName}</div><div className="section-note">{profile.designation || "Add a professional designation"}{profile.organisation ? " · " + profile.organisation : ""}</div><div className="section-note">{profile.location || "Location not added"}</div></div>
              </div>
              {profileLoading ? <LoadingState variant="inline" label="Loading your profile"/> : <>
                <div className="profile-section"><div className="section-title">About</div><p>{profile.about || "No About information added yet."}</p></div>
                <div className="profile-section"><div className="section-title">Recent Works</div>{profile.recentWorks.length ? <ul>{profile.recentWorks.map((item,index)=><li key={index}>{item}</li>)}</ul> : <p className="section-note">No recent works added yet.</p>}</div>
                <div className="profile-section"><div className="section-title">Achievements</div>{profile.achievements.length ? <ul>{profile.achievements.map((item,index)=><li key={index}>{item}</li>)}</ul> : <p className="section-note">No achievements added yet.</p>}</div>
                <div className="profile-section"><div className="section-title">Interests & Skills</div><div className="toolbar-actions">{[...profile.interests,...profile.skills].map((item,index)=><span className="pill" key={item + index}>{item}</span>)}</div>{!profile.interests.length && !profile.skills.length && <p className="section-note">No interests or skills added yet.</p>}</div>
                <div className="profile-section"><div className="section-title">Social & Code Links</div><ProfileLinkButtons links={profile.links}/></div>
              </>}
            </section>
            <section className="card"><div className="section-title">Network Overview</div><div className="settings-row"><div><strong>Connections</strong><p>Your accepted connections</p></div><span className="pill">{profile.networkOverview.connections}</span></div><div className="settings-row"><div><strong>Events attended</strong><p>Events you have joined</p></div><span className="pill">{profile.networkOverview.eventsAttended}</span></div><div className="profile-empty-note">This is your universal profile. Event questionnaire answers and networking intentions remain separate for each event.</div></section>
          </div></>}
          {active === "My profile" && <ProfileLinkScanner profile={profile} onApplied={updated => { setProfile(updated); setProfileForm(profileToForm(updated)); toast("Profile imported and refreshed."); }} />}
          {active === "Settings" && <div className="settings-layout">
            <section className="card"><div className="section-head"><div><div className="section-title">My profile</div><p className="section-note">Edit the professional identity displayed on your Profile page.</p></div><button className="btn btn-primary" type="button" onClick={openProfileEditor}><Users size={14}/> Edit profile</button></div><div className="settings-row"><div><strong>{profile.displayName || userName}</strong><p>{profile.designation || "No designation added"}</p></div><span className="pill">Universal profile</span></div></section>
            <section className="card"><div className="section-title">Account & security</div><p className="section-note">Manage the account you use across all Connect.dev events.</p><div className="settings-row"><div><strong>Signed in as</strong><p>{userName}</p></div><span className="pill">Personal account</span></div><div className="settings-row"><div><strong>Password & email</strong><p>Update credentials and verification status.</p></div><span className="section-note">Account controls coming next</span></div></section>
            <section className="card"><div className="section-title">Privacy & visibility</div><p className="section-note">Your email and private information are not shown to other participants by default.</p><div className="settings-row"><div><strong>Profile discoverability</strong><p>Allow active participants in your events to find your profile and receive recommendations.</p></div><label className="privacy-toggle"><input type="checkbox" checked={profile.discoverable} disabled={privacyBusy} onChange={event=>savePrivacy(event.target.checked)}/><span>{profile.discoverable?"Discoverable":"Hidden"}</span></label></div><div className="settings-row"><div><strong>Email visibility</strong><p>Your email remains private and is never shown on participant profiles in this release.</p></div><span className="section-note">Private by default</span></div></section>
            <section className="card settings-danger"><div><div className="section-title">Delete account</div><p className="section-note">Deactivate your account and anonymise your universal profile. Your created event records remain for event history.</p></div><button className="btn btn-danger" onClick={()=>setDeleteAccountOpen(true)}>Delete account</button></section>
            <section className="card settings-danger"><div><div className="section-title">Session</div><p className="section-note">End your current Connect.dev session on this device.</p></div><button className="btn btn-danger" onClick={handleLogout} disabled={loggingOut}><LogOut size={14}/>{loggingOut ? <><span className="loading-spinner" aria-hidden="true"/>Logging out…</> : "Log out"}</button></section>
          </div>}
        </div>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {primaryMobile.map(label => {
          const item = navigation.find(nav => nav.label === label)!;
          const Icon = item.icon;
          return <button key={label} className={active === label ? "mobile-nav-item active" : "mobile-nav-item"} onClick={() => selectSection(label)}><Icon size={19}/><span>{label === "Mutual matches" ? "Matches" : label === "Connection requests" ? "Requests" : label === "My profile" ? "Profile" : label}</span></button>;
        })}
        
      </nav>
      {mobileMore && <div className="mobile-more-backdrop" onClick={() => setMobileMore(false)}><div className="mobile-more-sheet" onClick={event => event.stopPropagation()}><div className="mobile-sheet-heading"><strong>More sections</strong><button className="icon-button" onClick={() => setMobileMore(false)}><X size={16}/></button></div>{navigation.filter(item => !primaryMobile.includes(item.label)).map(({label,icon:Icon}) => <button key={label} className="mobile-more-link" onClick={() => selectSection(label)}><Icon size={17}/>{label}<ChevronRight size={15}/></button>)}<button className="mobile-more-link" onClick={() => openGuide(active)}><HelpCircle size={17}/>Guided tour & help<ChevronRight size={15}/></button></div></div>}

      {deleteAccountOpen && <Modal title="Delete your account" subtitle="This action cannot be undone. Your profile will be anonymised, sessions revoked and active participations ended." close={()=>setDeleteAccountOpen(false)}><form onSubmit={event=>{event.preventDefault();deleteAccount();}}><Field label="Current password"><input className="input" type="password" required value={deletePassword} onChange={event=>setDeletePassword(event.target.value)}/></Field><Field label={'Type DELETE to confirm'}><input className="input" required value={deleteConfirmation} onChange={event=>setDeleteConfirmation(event.target.value)}/></Field><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={()=>setDeleteAccountOpen(false)}>Cancel</button><button type="submit" className="btn btn-danger" disabled={deleteBusy||deleteConfirmation!=="DELETE"}>{deleteBusy?<><span className="loading-spinner" aria-hidden="true"/>Deleting…</>:"Permanently delete account"}</button></div></form></Modal>}
      {profileEditorOpen && <Modal title="Edit profile" subtitle="These details form your universal Connect.dev identity and are separate from event questionnaires." close={() => setProfileEditorOpen(false)}><form onSubmit={saveProfile}>
        <Field label="Display name *"><input className="input" required minLength={2} maxLength={80} value={profileForm.displayName} onChange={event => setProfileForm(form => ({...form,displayName:event.target.value}))}/></Field>
        <Field label="Designation"><input className="input" maxLength={120} value={profileForm.designation} onChange={event => setProfileForm(form => ({...form,designation:event.target.value}))} placeholder="e.g. Cloud Engineer / Student"/></Field>
        <Field label="Organisation"><input className="input" maxLength={120} value={profileForm.organisation} onChange={event => setProfileForm(form => ({...form,organisation:event.target.value}))} placeholder="Company, university or organisation"/></Field>
        <Field label="Location"><input className="input" maxLength={120} value={profileForm.location} onChange={event => setProfileForm(form => ({...form,location:event.target.value}))} placeholder="City, country"/></Field>
        <Field label="Profile picture URL"><input className="input" type="url" value={profileForm.avatarUrl} onChange={event => setProfileForm(form => ({...form,avatarUrl:event.target.value}))} placeholder="https://..."/></Field>
        <Field label={"About (" + profileForm.about.length + "/500)"}><textarea className="input" maxLength={500} value={profileForm.about} onChange={event => setProfileForm(form => ({...form,about:event.target.value}))} placeholder="Tell people about your professional background and goals."/></Field>
        <Field label="Skills (comma separated)"><input className="input" value={profileForm.skills} onChange={event => setProfileForm(form => ({...form,skills:event.target.value}))} placeholder="AWS, Python, Data Engineering"/></Field>
        <Field label="Interests (comma separated)"><input className="input" value={profileForm.interests} onChange={event => setProfileForm(form => ({...form,interests:event.target.value}))} placeholder="Cloud, AI, Startups"/></Field>
        <Field label="Recent works (one per line)"><textarea className="input" value={profileForm.recentWorks} onChange={event => setProfileForm(form => ({...form,recentWorks:event.target.value}))} placeholder="Project or work title — short summary"/></Field>
        <Field label="Achievements (one per line)"><textarea className="input" value={profileForm.achievements} onChange={event => setProfileForm(form => ({...form,achievements:event.target.value}))} placeholder="Award, certification or milestone"/></Field>
        <Field label="Social & code links (one per line: Platform|URL)"><textarea className="input" value={profileForm.links} onChange={event => setProfileForm(form => ({...form,links:event.target.value}))} placeholder={"GitHub|https://github.com/username\\nLinkedIn|https://linkedin.com/in/username"}/></Field>
        <div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setProfileEditorOpen(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={profileSaving}>{profileSaving ? <><span className="loading-spinner" aria-hidden="true"/>Saving…</> : "Save profile"}</button></div>
      </form></Modal>}

      {create && <Modal title="Create an event" subtitle="Start with the basics. You can add branding, agenda, questionnaire and matching preferences as the event builder is completed." close={() => setCreate(false)}><form onSubmit={createEvent}><Field label="Event name *"><input className="input" required value={name} onChange={event => setName(event.target.value)} placeholder="Name your event"/></Field><Field label="Description"><textarea className="input" value={description} onChange={event => setDescription(event.target.value)} placeholder="What is this event about?"/></Field><Field label="Start date"><input className="input" type="date" required value={date} onChange={event => setDate(event.target.value)}/></Field><Field label="Venue / location"><input className="input" value={place} onChange={event => setPlace(event.target.value)} placeholder="City, venue or online"/></Field><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setCreate(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={eventBusy || !date}>{eventBusy ? <><span className="loading-spinner" aria-hidden="true"/>Saving…</> : "Save draft"} <ArrowRight size={13}/></button></div></form></Modal>}
      {join && <Modal title="Join an event" subtitle="Scan the event QR code or enter the unique event code. The code is not submitted until you continue." close={() => { setJoin(false); setScannerOpen(false); }}><div className="toolbar-actions"><button type="button" className="btn btn-outline" onClick={() => setScannerOpen(value => !value)}><ScanLine size={14}/>{scannerOpen ? "Hide scanner" : "Scan QR code"}</button></div>{scannerOpen && <EventQrScanner onDetected={handleScannedCode} onClose={() => setScannerOpen(false)}/>}<form onSubmit={joinEvent}><Field label="Event code"><input className="input" value={code} onChange={event => setCode(event.target.value.toUpperCase())} placeholder="e.g. AIS-2026-X7"/></Field><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => { setJoin(false); setScannerOpen(false); }}>Cancel</button><button className="btn btn-primary" type="submit" disabled={!code.trim() || eventBusy}>{eventBusy ? <><span className="loading-spinner" aria-hidden="true"/>Joining…</> : "Join event"} <ArrowRight size={13}/></button></div></form></Modal>}

      {tourOpen && <div className="tour-backdrop"><section className="tour-dialog" role="dialog" aria-modal="true" aria-labelledby="tour-title"><div className="tour-topline"><span>CONNECT.DEV QUICK START</span><button className="icon-button" aria-label="Close guide" onClick={finishGuide}><X size={16}/></button></div><div className="tour-progress">{guideSteps.map((step,index) => <span key={step.section} className={index <= tourIndex ? "tour-progress-segment done" : "tour-progress-segment"}/>)}</div><div className="tour-step-count">STEP {tourIndex + 1} OF {guideSteps.length}</div><div className="tour-step-icon"><HelpCircle size={23}/></div><h2 id="tour-title">{activeGuide.title}</h2><p>{activeGuide.body}</p><div className="tour-section-label">WHERE TO GO <strong>{activeGuide.section}</strong></div><div className="tour-actions"><button className="btn btn-outline" onClick={finishGuide}>Skip tour</button><div className="tour-next-actions">{tourIndex > 0 && <button className="btn btn-light" onClick={() => { setTourIndex(index => index - 1); setActive(guideSteps[tourIndex - 1].section); }}><ChevronLeft size={14}/> Back</button>}<button className="btn btn-primary" onClick={nextGuideStep}>{tourIndex === guideSteps.length - 1 ? "Finish guide" : "Next step"} <ChevronRight size={14}/></button></div></div></section></div>}

      {!requestOverlayDismissed && network.incomingRequests[0] && <aside className="incoming-request-overlay" role="status"><button className="incoming-request-close" aria-label="Close request card" onClick={()=>setRequestOverlayDismissed(true)}>×</button><div className="journey-eyebrow">NEW CONNECTION REQUEST</div><strong>{network.incomingRequests[0].person.displayName}</strong><p>Wants to connect with you via {network.incomingRequests[0].event.name}.</p><div className="incoming-request-actions"><button className="btn btn-primary" disabled={networkBusy} onClick={()=>updateConnectionRequest(network.incomingRequests[0].id,"ACCEPT")}>{networkBusy?<><span className="loading-spinner" aria-hidden="true"/>Accepting…</>:"Accept"}</button><button className="btn btn-outline" onClick={()=>router.push(("/dashboard/people/"+network.incomingRequests[0].person.id) as Route)}>View profile</button></div></aside>}
      {notice && <div className="toast-message" role="status">{notice}</div>}
    </div>
  );
}

function sectionSubtitle(section: string) {
  const descriptions: Record<string,string> = {
    "Events": "Create events or join communities with an event code.",
    "Discover people": "Explore relevant participants after joining an event.",
    "Connection requests": "Review requests and decide who enters your network.",
    "Mutual matches": "See event-based mutual relevance signals.",
    "Connections": "Keep track of people you have mutually connected with.",
    "My profile": "Manage the professional identity shared across Connect.dev.",
    "Settings": "Manage your account and preferences."
  };
  return descriptions[section] || "Your personal Connect.dev workspace.";
}

function EmptyState({icon,title,body,action}:{icon:React.ReactNode;title:string;body:string;action?:React.ReactNode}) {
  return <div className="empty-state"><div className="empty-state-icon">{icon}</div><strong>{title}</strong><p>{body}</p>{action && <div className="empty-state-actions">{action}</div>}</div>;
}

function EventCard({event,onOpen,onPublish}:{event:EventItem;onOpen:()=>void;onPublish:()=>void}) {
  return <article className="card event-card">
    <div className="event-cover" style={{background:event.color}}><EventBrandingPreview name={event.name} logoUrl={event.logoUrl} bannerUrl={event.bannerUrl} primary={event.primary} secondary={event.secondary} compact/><span className="event-tag">{event.category} · {event.status}</span></div>
    <div className="event-summary">
      <div className="event-meta"><span><CalendarDays size={12}/>{event.date}</span><span><MapPin size={12}/>{event.place}</span></div>
      <div className="event-summary-footer">
        <span className="event-participant-count"><Users size={12}/> {event.people} participants</span>
        <button className="btn btn-light" type="button" onClick={onOpen}>Open event <ArrowRight size={12}/></button>
      </div>
    </div>
    <details className="event-expand">
      <summary><span>Event details</span><span className="event-expand-hint">View description, code & tools</span></summary>
      <div className="event-expanded-content">
        <p className="event-description">{event.description || "No description added."}</p>
        <div className="event-meta"><span><CalendarDays size={12}/>{event.date}</span><span><MapPin size={12}/>{event.place}</span><span><Users size={12}/>{event.people} participants</span></div>
        {event.isOwner && event.accessCode && <div className="event-owner-tools">
          <div className="section-note">Unique event code: <strong>{event.accessCode}</strong></div>
          {event.status === "DRAFT" && <button className="btn btn-primary" type="button" onClick={onPublish}>Resume setup</button>}
          {event.status !== "DRAFT" && <div className="event-qr-section"><div className="section-note">Event QR code · Generated automatically from this event’s unique code</div><EventQrGenerator eventCode={event.accessCode}/></div>}
        </div>}
      </div>
    </details>
  </article>;
}

function PersonAvatar({person}:{person:NetworkPerson | NetworkMutual}) {
  const initials = person.displayName.trim().split(/\s+/).filter(Boolean).slice(0,2).map(part => part[0]).join("").toUpperCase();
  return <span className="person-avatar" role={person.avatarUrl ? "img" : undefined} aria-label={person.avatarUrl ? person.displayName + " profile picture" : undefined} style={person.avatarUrl ? { backgroundImage: "url(" + JSON.stringify(person.avatarUrl) + ")", backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" } : undefined}>{!person.avatarUrl && (initials || "?")}</span>;
}
function PersonRow({person,detail}:{person:NetworkPerson;detail:string}) {
  return <div className="person-row"><PersonAvatar person={person}/><span className="person-row-copy"><strong>{person.displayName}</strong><small>{detail}</small></span></div>;
}

function Field({label,children}:{label:string;children:React.ReactNode}) {
  return <div className="field"><label>{label}</label>{children}</div>;
}

function Modal({title,subtitle,close,children}:{title:string;subtitle:string;close:()=>void;children:React.ReactNode}) {
  return <div className="modal-backdrop" onMouseDown={event => { if(event.target === event.currentTarget) close(); }}><div className="card modal-card"><div className="modal-heading"><div><div className="section-title modal-title">{title}</div><p className="section-note modal-subtitle">{subtitle}</p></div><button className="icon-button" aria-label="Close dialog" onClick={close}><X size={15}/></button></div>{children}</div></div>;
}
