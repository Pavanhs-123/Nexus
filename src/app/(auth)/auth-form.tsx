"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowRight, BrainCircuit, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type AuthMode = "sign-in" | "sign-up";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isSignUp = mode === "sign-up";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const name = String(form.get("name") ?? "");

    const result = isSignUp
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password });

    setLoading(false);
    if (result.error) {
      setError(result.error.message || "We couldn’t complete that request. Please try again.");
      return;
    }
    window.location.assign("/");
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-brand" href="/"><span><BrainCircuit size={18} /></span>Nexus</Link>
        <p className="eyebrow">YOUR PERSONAL KNOWLEDGE SPACE</p>
        <h1>{isSignUp ? "Create your space" : "Welcome back"}</h1>
        <p className="auth-subtitle">{isSignUp ? "Start collecting the ideas that matter to you." : "Sign in to continue building your second brain."}</p>
        <form onSubmit={submit} className="auth-form">
          {isSignUp && <label>Name<input required minLength={2} name="name" autoComplete="name" placeholder="Your name" /></label>}
          <label>Email<input required type="email" name="email" autoComplete="email" placeholder="you@example.com" /></label>
          <label>Password<input required minLength={8} type="password" name="password" autoComplete={isSignUp ? "new-password" : "current-password"} placeholder="At least 8 characters" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="auth-submit" disabled={loading} type="submit">{loading ? <LoaderCircle className="spin" size={17} /> : <ArrowRight size={17} />}{isSignUp ? "Create account" : "Sign in"}</button>
        </form>
        <p className="auth-switch">{isSignUp ? "Already have an account?" : "New to Nexus?"} <Link href={isSignUp ? "/sign-in" : "/sign-up"}>{isSignUp ? "Sign in" : "Create an account"}</Link></p>
      </section>
    </main>
  );
}
