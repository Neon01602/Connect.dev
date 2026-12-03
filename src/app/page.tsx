"use client";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, CheckCircle2, Compass, Handshake, MapPin, Sparkles, Users } from "lucide-react";

const people = [
  { name: "Aarav Mehta", role: "Product Designer", image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&h=160&fit=crop&crop=faces" },
  { name: "Maya Kapoor", role: "AI Engineer", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces" },
  { name: "Rohan Shah", role: "Founder", image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&h=160&fit=crop&crop=faces" },
  { name: "Zoya Khan", role: "Data Scientist", image: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&h=160&fit=crop&crop=faces" },
];

export default function LandingPage() {
  return (
    <main id="top" className="landing-shell">
      <header className="landing-nav">
        <Link href="/" className="landing-brand" aria-label="Connect.dev home">
          <img className="connect-logo landing-connect-logo" src="https://raw.githubusercontent.com/Neon01602/Connect.dev/main/connect-dev-logo-transparent.png" alt="Connect.dev"/>
        </Link>
        <nav className="landing-nav-links" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a><a href="#experience">The experience</a>
        </nav>
        <div className="landing-nav-actions">
          <Link className="landing-signin" href="/login">Sign in</Link>
          <Link className="landing-button landing-button-primary landing-nav-cta" href="/register">Join Connect <ArrowRight size={14}/></Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-content">
          <div className="landing-eyebrow"><span className="landing-eyebrow-dot"/> NETWORK BEYOND THE EVENT</div>
          <h1>Meet better. <span>Connect beyond.</span></h1>
          <p className="landing-hero-description">Discover people who share your interests, ambitions and direction. Make every event the beginning of a meaningful connection.</p>
          <div className="landing-hero-actions">
            <Link href="/register" className="landing-button landing-button-primary">Create your free account <ArrowRight size={16}/></Link>
          </div>
          <div className="landing-assurance"><CheckCircle2 size={15}/> One profile. Relevant people. Connections that last.</div>
        </div>

        <div className="landing-experience" id="experience" aria-label="Illustrative Connect.dev event and attendee preview">
          <div className="landing-experience-orbit landing-orbit-one"/><div className="landing-experience-orbit landing-orbit-two"/>
          <div className="landing-event-card">
            <div className="landing-event-cover">
              <img src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1200&h=600&fit=crop" alt="People collaborating at a technology event"/>
              <span className="landing-event-live"><i/> UPCOMING EVENT</span>
              <span className="landing-illustrative-label">ILLUSTRATIVE PREVIEW</span>
              <span className="landing-event-cover-title">The NextGen<br/>Tech Summit</span>
            </div>
            <div className="landing-event-body">
              <div className="landing-event-meta-row"><span><CalendarDays size={14}/> 18 December, 2026</span><span><MapPin size={14}/> Lucknow, India</span></div>
              <div className="landing-event-heading"><div><h3>Ideas meet opportunity.</h3><p>Technology · Startups · Community</p></div><span className="landing-event-arrow"><ArrowRight size={17}/></span></div>
              <div className="landing-attendee-line">
                <div className="landing-avatar-stack">{people.slice(0,4).map((person) => <img key={person.name} src={person.image} alt="Attendee portrait"/>)}</div>
                <span><strong>Community members</strong> exploring this event</span>
                <span className="landing-attendee-check"><Check size={13}/></span>
              </div>
            </div>
          </div>
          <div className="landing-people-card">
            <div className="landing-people-card-head"><div><span className="landing-mini-eyebrow">YOUR EVENT COMMUNITY</span><h3>People you may meet</h3></div><span className="landing-people-count">04</span></div>
            <div className="landing-people-list">
              {people.map((person, index) => <div className="landing-person-row" key={person.name}><img src={person.image} alt={person.name}/><div><strong>{person.name}</strong><small>{person.role}</small></div><span className={index===1?"landing-person-match":"landing-person-dot"}>{index===1?<><Sparkles size={11}/> Match</>:<i/>}</span></div>)}
            </div>
            <div className="landing-people-foot"><Sparkles size={13}/> Discover people aligned with your goals</div>
          </div>
          <div className="landing-floating-note"><Handshake size={15}/><span><strong>Beyond introductions</strong><small>Build connections that last</small></span></div>
        </div>
      </section>

      <section className="landing-value-strip">
        <div><Users size={21}/><span><strong>People first</strong><small>Meet beyond job titles</small></span></div>
        <div><Compass size={21}/><span><strong>Purposeful discovery</strong><small>Find people with shared direction</small></span></div>
        <div><Handshake size={21}/><span><strong>Mutual connections</strong><small>Build your network by choice</small></span></div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading"><div className="landing-eyebrow">A BETTER WAY TO NETWORK</div><h2>Make every event more meaningful.</h2><p>Connect.dev helps turn a room full of introductions into a community of people worth knowing.</p></div>
        <div className="landing-steps">
          <article><span className="landing-step-number">01 / FIND</span><div className="landing-step-icon"><CalendarDays size={21}/></div><h3>Discover an event</h3><p>Join with an event link, QR code or unique code. Find communities that matter to you.</p></article>
          <article><span className="landing-step-number">02 / SHARE</span><div className="landing-step-icon"><Users size={21}/></div><h3>Show what brings you here</h3><p>Share your interests, skills and what you hope to explore with the community.</p></article>
          <article><span className="landing-step-number">03 / MEET</span><div className="landing-step-icon"><Sparkles size={21}/></div><h3>Find your people</h3><p>Explore relevant participants, discover mutual matches and start conversations.</p></article>
        </div>
      </section>

      <section className="landing-connection-section">
        <div className="landing-connection-copy"><div className="landing-eyebrow">NOT JUST A MOMENT</div><h2>The event ends.<br/><span>Your network doesn&apos;t.</span></h2><p>Your profile stays with you. Accepted connections stay in your network, ready for the next idea, collaboration or opportunity.</p><div className="landing-benefit-list"><span><CheckCircle2 size={16}/> One profile across events</span><span><CheckCircle2 size={16}/> Mutual interest before a request</span><span><CheckCircle2 size={16}/> Connections that continue afterwards</span></div></div>
        <div className="landing-network-visual"><div className="landing-network-glow"/><div className="landing-network-core"><img src="https://raw.githubusercontent.com/Neon01602/Connect.dev/main/connect-dev-logo-transparent.png" alt="Connect.dev"/></div><div className="landing-network-node node-a"><img src={people[0].image} alt="Community member"/><span>Design</span></div><div className="landing-network-node node-b"><img src={people[1].image} alt="Community member"/><span>Technology</span></div><div className="landing-network-node node-c"><img src={people[2].image} alt="Community member"/><span>Startups</span></div><div className="landing-network-node node-d"><img src={people[3].image} alt="Community member"/><span>Research</span></div><div className="landing-network-ring"/></div>
      </section>

      <section className="landing-cta">
        <div><div className="landing-eyebrow landing-eyebrow-light">YOUR NEXT CONNECTION STARTS HERE</div><h2>Show up curious. Leave connected.</h2><p>Create your free account and make the next event count.</p></div>
        <Link href="/register" className="landing-button landing-button-white">Create free account <ArrowRight size={16}/></Link>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-top">
          <div className="landing-footer-brand">
            <Link href="/" className="landing-brand" aria-label="Connect.dev home">
              <img className="connect-logo landing-connect-logo" src="https://raw.githubusercontent.com/Neon01602/Connect.dev/main/connect-dev-logo-transparent.png" alt="Connect.dev"/>
            </Link>
            <p>Meaningful connections don&apos;t happen by accident. Start with the right people.</p>
          </div>
          <div className="landing-footer-navigation">
            <nav aria-label="Platform links">
              <span>Platform</span>
              <a href="#how-it-works">How it works</a>
              <a href="#experience">The experience</a>
            </nav>
            <nav aria-label="Account links">
              <span>Account</span>
              <Link href="/login">Sign in</Link>
              <Link href="/register">Create an account</Link>
            </nav>
          </div>
        </div>
        <div className="landing-footer-bottom">
          <span>© {new Date().getFullYear()} Connect.dev. All rights reserved.</span>
          <span>Meet better. Connect beyond.</span>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </main>
  );
}
