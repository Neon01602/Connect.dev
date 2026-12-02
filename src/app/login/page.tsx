"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [showPassword,setShowPassword] = useState(false);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/login", {
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({email,password})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign in.");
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
        <div className="auth-story-copy"><div className="landing-eyebrow landing-eyebrow-light">WELCOME BACK</div><h1>Your network is waiting.</h1><p>Pick up where you left off. Find your next event, discover relevant people and keep meaningful connections growing.</p></div>
        <div className="auth-story-foot">Connect.dev · Meaningful connections, built around events.</div>
      </section>
      <section className="auth-panel"><div className="auth-form-wrap">
        <div className="landing-eyebrow">SIGN IN</div>
        <h2>Welcome back</h2>
        <p className="auth-subtitle">Sign in to continue building your network.</p>
        <form onSubmit={submit} className="auth-form">
          <div className="field"><label htmlFor="email">Email address</label><input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
          <div className="field"><label htmlFor="password">Password</label><div className="auth-password-wrap"><input id="password" className="input" type={showPassword?"text":"password"} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/><button type="button" className="auth-eye" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></div>
          {error&&<p className="auth-error" role="alert">{error}</p>}
          <button className="landing-button landing-button-primary auth-submit" type="submit" disabled={busy}>{busy?<><span className="loading-spinner" aria-hidden="true"/>Signing in…</>:"Sign in"} <ArrowRight size={16}/></button>
        </form>
        <p className="auth-switch">New to Connect.dev? <Link href="/register">Create an account</Link></p>
        <Link href="/" className="auth-back">← Back to Connect.dev</Link>
      </div></section>
    </main>
  );
}
