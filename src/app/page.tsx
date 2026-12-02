"use client";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, Compass, Handshake, Sparkles, Users } from "lucide-react";

export default function LandingPage() {
  return (
    <main className="landing-shell">
      <header className="landing-nav">
        <Link href="/" className="landing-brand"><span className="landing-brand-mark">c.</span><span>connect<span className="landing-brand-accent">.dev</span></span></Link>
        <nav className="landing-nav-links"><a href="#how-it-works">How it works</a><a href="#why-connect">Why Connect.dev</a></nav>
        <div className="landing-nav-actions"><Link className="landing-signin" href="/login">Sign in</Link><Link className="landing-button landing-button-primary landing-nav-cta" href="/register">Create account <ArrowRight size={15}/></Link></div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-grid">
          <div className="landing-hero-copy">
            <div className="landing-eyebrow"><span className="landing-eyebrow-dot"/> EVENT-BASED PROFESSIONAL NETWORKING</div>
            <h1>Good events bring people together. <span>Great connections keep them together.</span></h1>
            <p className="landing-hero-description">Connect.dev helps you meet people who share your interests, understand your goals and can become part of your professional network — starting with the events you attend.</p>
            <div className="landing-hero-actions"><Link href="/register" className="landing-button landing-button-primary">Create your free account <ArrowRight size={16}/></Link><Link href="/login" className="landing-button landing-button-secondary">I already have an account</Link></div>
            <div className="landing-assurance"><CheckCircle2 size={15}/> One account for every event. Your profile stays yours.</div>
          </div>

          <div className="landing-visual" aria-label="Illustration of an event and networking recommendations">
            <div className="landing-visual-glow"/>
            <div className="landing-event-card">
              <div className="landing-event-top"><span className="landing-event-label">YOUR NEXT CONNECTION STARTS HERE</span><span className="landing-event-status">OPEN</span></div>
              <div className="landing-event-icon"><CalendarDays size={23}/></div>
              <div className="landing-event-title">Future of Ideas</div>
              <div className="landing-event-meta">Community event · Online & in person</div>
              <div className="landing-event-divider"/>
              <div className="landing-attendees"><div className="landing-avatar-stack"><span>AM</span><span>SK</span><span>RK</span><span>+8</span></div><span>People with shared interests</span></div>
            </div>
            <div className="landing-match-card"><div className="landing-match-head"><span className="landing-match-icon"><Sparkles size={14}/></span><span>RECOMMENDED CONNECTION</span><span className="landing-match-score">94% match</span></div><div className="landing-match-person"><div className="landing-match-avatar">AM</div><div><strong>Alex Morgan</strong><small>Product builder · AI enthusiast</small></div></div><p>Shared interests. Complementary goals. A reason to connect.</p></div>
            <div className="landing-float-chip"><Handshake size={15}/> Connections that last beyond the event</div>
          </div>
        </div>
      </section>

      <section className="landing-value-strip" id="why-connect">
        <div><Users size={19}/><span><strong>People first</strong><small>Meet beyond the crowd</small></span></div>
        <div><Compass size={19}/><span><strong>Relevant discovery</strong><small>Find people with shared goals</small></span></div>
        <div><Handshake size={19}/><span><strong>Intentional connections</strong><small>Connect only when both agree</small></span></div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading"><div className="landing-eyebrow">A MORE MEANINGFUL WAY TO NETWORK</div><h2>From attending an event to building your network.</h2><p>Make every introduction more relevant, personal and useful.</p></div>
        <div className="landing-steps">
          <article><span className="landing-step-number">01</span><div className="landing-step-icon"><CalendarDays size={21}/></div><h3>Create or join an event</h3><p>Every member can create an event or join one with an event code. No separate organizer account needed.</p></article>
          <article><span className="landing-step-number">02</span><div className="landing-step-icon"><Users size={21}/></div><h3>Share what matters to you</h3><p>Tell people about your goals and interests through an event-specific questionnaire.</p></article>
          <article><span className="landing-step-number">03</span><div className="landing-step-icon"><Sparkles size={21}/></div><h3>Discover relevant people</h3><p>Explore recommendations based on shared interests, intentions and complementary goals.</p></article>
          <article><span className="landing-step-number">04</span><div className="landing-step-icon"><Handshake size={21}/></div><h3>Build lasting connections</h3><p>Send a request when you want to connect. Accepted connections stay with you beyond the event.</p></article>
        </div>
      </section>

      <section className="landing-cta">
        <div><div className="landing-eyebrow landing-eyebrow-light">YOUR NEXT CONNECTION IS OUT THERE</div><h2>Make the next event count.</h2><p>Start with one account. Discover people. Build a network that lasts.</p></div>
        <Link href="/register" className="landing-button landing-button-white">Get started with Connect.dev <ArrowRight size={16}/></Link>
      </section>

      <footer className="landing-footer"><Link href="/" className="landing-brand"><span className="landing-brand-mark">c.</span><span>connect<span className="landing-brand-accent">.dev</span></span></Link><span>Meaningful connections, built around events.</span><div><Link href="/login">Sign in</Link><Link href="/register">Create account</Link></div></footer>
    </main>
  );
}
