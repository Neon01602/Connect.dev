"use client";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, Handshake, Sparkles, Users } from "lucide-react";

export default function LandingPage() {
  return (
    <main className="landing-shell">
      <header className="landing-nav">
        <Link href="/" className="landing-brand"><img className="connect-logo landing-connect-logo" src="https://raw.githubusercontent.com/Neon01602/Connect.dev/main/connect-dev-logo-transparent.png" alt="Connect.dev"/></Link>
        <nav className="landing-nav-links" aria-label="Main navigation"><a href="#how-it-works">How it works</a></nav>
        <div className="landing-nav-actions"><Link className="landing-signin" href="/login">Sign in</Link><Link className="landing-button landing-button-primary landing-nav-cta" href="/register">Join Connect <ArrowRight size={14}/></Link></div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-grid">
          <div className="landing-hero-copy">
            <div className="landing-eyebrow"><span className="landing-eyebrow-dot"/> NETWORK BEYOND THE EVENT</div>
            <h1>Meet better. <span>Connect beyond.</span></h1>
            <p className="landing-hero-description">Discover people who match your interests and goals at the events you attend.</p>
            <div className="landing-hero-actions"><Link href="/register" className="landing-button landing-button-primary">Create free account <ArrowRight size={15}/></Link></div>
            <div className="landing-assurance"><CheckCircle2 size={14}/> One profile. Connections that last.</div>
          </div>

          <div className="landing-visual" aria-label="Illustration of event networking">
            <div className="landing-visual-glow"/>
            <div className="landing-event-card">
              <div className="landing-event-top"><span className="landing-event-label">EVENT PREVIEW</span><span className="landing-event-status">EXAMPLE</span></div>
              <div className="landing-event-icon"><CalendarDays size={22}/></div>
              <div className="landing-event-title">Tech meetup</div>
              <div className="landing-event-meta">Ideas · People · Opportunities</div>
              <div className="landing-event-divider"/>
              <div className="landing-attendees"><div className="landing-avatar-stack"><span>01</span><span>02</span><span>03</span></div><span>Meet your community</span></div>
            </div>
            <div className="landing-match-card"><div className="landing-match-head"><span className="landing-match-icon"><Sparkles size={13}/></span><span>RECOMMENDED MATCH</span><span className="landing-match-score">Match</span></div><div className="landing-match-person"><div className="landing-match-avatar">P</div><div><strong>Like-minded people</strong><small>Shared interests and goals</small></div></div><p>Find your reason to connect.</p></div>
            <div className="landing-float-chip"><Handshake size={14}/> Build lasting connections</div>
          </div>
        </div>
      </section>

      <section className="landing-value-strip">
        <div><Users size={18}/><span><strong>People first</strong><small>Discover your community</small></span></div>
        <div><Sparkles size={18}/><span><strong>Relevant matches</strong><small>Based on your goals</small></span></div>
        <div><Handshake size={18}/><span><strong>Mutual connections</strong><small>Both sides agree</small></span></div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading"><div className="landing-eyebrow">A BETTER WAY TO NETWORK</div><h2>Turn events into connections.</h2><p>Less random introductions. More conversations with people who share your direction.</p></div>
        <div className="landing-steps">
          <article><span className="landing-step-number">01 / DISCOVER</span><div className="landing-step-icon"><CalendarDays size={20}/></div><h3>Join an event</h3><p>Use an event link, QR or code.</p></article>
          <article><span className="landing-step-number">02 / ALIGN</span><div className="landing-step-icon"><Users size={20}/></div><h3>Share your goals</h3><p>Tell others what matters to you.</p></article>
          <article><span className="landing-step-number">03 / CONNECT</span><div className="landing-step-icon"><Handshake size={20}/></div><h3>Connect</h3><p>Find relevant people and build your network.</p></article>
        </div>
      </section>

      <section className="landing-cta">
        <div><div className="landing-eyebrow landing-eyebrow-light">MAKE IT COUNT</div><h2>Your next connection starts here.</h2><p>Build a network that continues long after the event ends.</p></div>
        <Link href="/register" className="landing-button landing-button-white">Get started <ArrowRight size={15}/></Link>
      </section>

      <footer className="landing-footer"><Link href="/" className="landing-brand"><img className="connect-logo landing-connect-logo" src="https://raw.githubusercontent.com/Neon01602/Connect.dev/main/connect-dev-logo-transparent.png" alt="Connect.dev"/></Link><span>Meaningful connections, beyond events.</span><div><Link href="/login">Sign in</Link><Link href="/register">Join</Link></div></footer>
    </main>
  );
}
