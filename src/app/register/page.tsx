"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name,setName] = useState("");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [confirmPassword,setConfirmPassword] = useState("");
  const [showPassword,setShowPassword] = useState(false);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) { setError("Your passwords do not match."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/register", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name,email,password})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create your account.");
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-story">
        <Link href="/" className="auth-brand" aria-label="Connect.dev home"><img src="https://raw.githubusercontent.com/Neon01602/Connect.dev/main/connect-dev-logo-transparent.png" alt="Connect.dev" /></Link>
        <div className="auth-story-copy"><div className="landing-eyebrow landing-eyebrow-light">MEET WITH PURPOSE</div><h1>Your next meaningful connection starts here.</h1><p>One account for every event. Discover people who share your interests, find collaborators and build relationships that last.</p></div>
        <div className="auth-story-foot">Connect.dev · Meaningful connections, built around events.</div>
      </section>
      <section className="auth-panel"><div className="auth-form-wrap">
        <div className="landing-eyebrow">GET STARTED</div>
        <h2>Create your account</h2>
        <p className="auth-subtitle">Join Connect.dev and start building your network.</p>
        <form onSubmit={submit} className="auth-form">
          <div className="field"><label htmlFor="full-name">Full name</label><input id="full-name" className="input" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></div>
          <div className="field"><label htmlFor="email">Email address</label><input id="email" className="input" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
          <div className="field"><label htmlFor="password">Password</label><div className="auth-password-wrap"><input id="password" className="input" type={showPassword?"text":"password"} autoComplete="new-password" required minLength={10} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 10 characters"/><button type="button" className="auth-eye" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div><small className="auth-hint">Use at least 10 characters.</small></div>
          <div className="field"><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" className="input" type="password" autoComplete="new-password" required minLength={10} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter your password again"/></div>
          {error&&<p className="auth-error" role="alert">{error}</p>}
          <button className="landing-button landing-button-primary auth-submit" type="submit" disabled={busy}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Creating account…</>:"Create account"} <ArrowRight size={16}/></button>
        </form>
        <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
        <p className="auth-legal">Your account uses one universal profile. Information you share in event questionnaires stays specific to that event.</p>
        <Link href="/" className="auth-back">← Back to Connect.dev</Link>
      </div></section>
    </main>
  );
}
