"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import LoadingState from "@/components/loading-state";

export default function NotificationInbox() {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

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

  return <main className="journey-shell">
    <div className="journey-top"><Link href="/dashboard">← Dashboard</Link><span>Notifications</span></div>
    <section className="card journey-card">
      <div className="section-head"><h1>Notifications</h1><button className="btn btn-outline" disabled={loading || busy==="all"} onClick={() => read()}>{busy==="all"?<><span className="loading-spinner" aria-hidden="true"/>Marking…</>:"Mark all read"}</button></div>
      {error && <p role="alert">{error}</p>}
      {loading ? <LoadingState label="Loading notifications" variant="inline"/> : items.length ? items.map(item =>
        <article className={item.readAt ? "notification-row" : "notification-row unread"} key={item.id}>
          <div><strong>{item.title}</strong><p>{item.body}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>
          {!item.readAt && <button className="btn btn-light" disabled={Boolean(busy)} onClick={() => read(item.id)}>{busy===item.id?<><span className="loading-spinner" aria-hidden="true"/>Saving…</>:"Mark read"}</button>}
        </article>
      ) : <p className="section-note">You’re all caught up. Notifications will appear here when there is activity on your account.</p>}
    </section>
  </main>;
}
