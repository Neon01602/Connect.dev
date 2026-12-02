"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import LoadingState from "@/components/loading-state";
import { Trash2 } from "lucide-react";

type NotificationItem = { id: string; title: string; body: string; createdAt: string; readAt: string | null; type: string; entityType: string | null; entityId: string | null };
type Filter = "ALL" | "UNREAD" | "READ";

export default function NotificationInbox() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");

  const load = async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load notifications.");
      setItems(data.notifications || []); setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load notifications."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const read = async (id?: string) => {
    const key = id || "all";
    setBusy(key); setError("");
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { notificationId: id } : { all: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update notifications.");
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update notifications."); }
    finally { setBusy(null); }
  };

  const remove = async (id: string) => {
    setBusy(id); setError("");
    try {
      const response = await fetch("/api/notifications", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ notificationId: id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete notification.");
      setItems(old => old.filter(item => item.id !== id));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete notification."); }
    finally { setBusy(null); }
  };

  const visible = useMemo(() => items.filter(item => filter === "ALL" || (filter === "UNREAD" ? !item.readAt : Boolean(item.readAt))), [items, filter]);
  const notificationHref = (item: NotificationItem): Route => {
    if (item.type.includes("REQUEST") || item.entityType === "CONNECTION_REQUEST") return "/dashboard?section=requests" as Route;
    if (item.type.includes("MUTUAL")) return "/dashboard?section=matches" as Route;
    if (item.type.includes("EVENT") && item.entityId) return ("/dashboard/events/" + item.entityId + "/welcome") as Route;
    return "/dashboard" as Route;
  };
  const groups = useMemo(() => visible.reduce<Record<string, NotificationItem[]>>((result, item) => {
    const date = new Date(item.createdAt); const today = new Date();
    const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
    const key = date.toDateString() === today.toDateString() ? "Today" : date.toDateString() === yesterday.toDateString() ? "Yesterday" : date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    (result[key] ||= []).push(item); return result;
  }, {}), [visible]);

  return <main className="journey-shell">
    <div className="journey-top"><Link href="/dashboard">← Dashboard</Link><span>Notifications</span></div>
    <section className="card journey-card">
      <div className="section-head"><div><h1>Notifications</h1><p className="section-note">Recent activity and updates from your events and network.</p></div><button className="btn btn-outline" disabled={loading || busy==="all" || !items.some(item=>!item.readAt)} onClick={() => read()}>{busy==="all"?<><span className="loading-spinner" aria-hidden="true"/>Marking…</>:"Mark all read"}</button></div>
      <div className="notification-filters" role="group" aria-label="Filter notifications">
        {(["ALL","UNREAD","READ"] as Filter[]).map(value=><button key={value} type="button" className={filter===value?"notification-filter active":"notification-filter"} onClick={()=>setFilter(value)}>{value==="ALL"?"All":value==="UNREAD"?"Unread":"Read"} <span>{value==="ALL"?items.length:value==="UNREAD"?items.filter(item=>!item.readAt).length:items.filter(item=>item.readAt).length}</span></button>)}
      </div>
      {error && <p role="alert">{error}</p>}
      {loading ? <LoadingState label="Loading notifications" variant="inline"/> : visible.length ? Object.entries(groups).map(([day,dayItems])=><section className="notification-day" key={day}><h2>{day}</h2>{dayItems.map(item=><article className={item.readAt?"notification-row":"notification-row unread"} key={item.id}>
        <div className="notification-copy"><strong><Link href={notificationHref(item)} onClick={()=>{if(!item.readAt)void read(item.id);}}>{item.title}</Link></strong><p>{item.body}</p><small>{new Date(item.createdAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small></div>
        <div className="notification-actions">{!item.readAt&&<button className="btn btn-light" disabled={Boolean(busy)} onClick={()=>read(item.id)}>{busy===item.id?<><span className="loading-spinner" aria-hidden="true"/>Saving…</>:"Mark read"}</button>}<button className="btn btn-outline" aria-label="Delete notification" title="Delete notification" disabled={Boolean(busy)} onClick={()=>remove(item.id)}>{busy===item.id?<span className="loading-spinner" aria-hidden="true"/>:<Trash2 size={14}/>}</button></div>
      </article>)}</section>) : <p className="section-note">{filter==="ALL"?"You’re all caught up. Notifications will appear here when there is activity on your account.":filter==="UNREAD"?"No unread notifications.":"No read notifications yet."}</p>}
    </section>
  </main>;
}
