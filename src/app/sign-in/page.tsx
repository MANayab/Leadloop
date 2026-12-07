"use client";

import Link from "next/link";

import { AuthForm } from "../components/auth-form";
import ThemeToggle from "../components/theme-toggle";

export default function SignInPage() {
  return (
    <main className="auth-wrap">
      <section className="panel auth-card">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="brand-lockup" aria-label="Leadloop">
            <span className="brand-mark" aria-hidden="true">∞</span>
            <span className="brand-name">Leadloop</span>
          </Link>
          <ThemeToggle />
        </div>
        <div className="mt-8">
          <p className="eyebrow">WELCOME BACK</p>
          <h1 className="heading">Good to see you.</h1>
          <p className="muted mb-6 mt-2">Sign in to pick up where your business left off.</p>
          <AuthForm mode="sign-in" />
          <p className="mt-6 text-center text-sm text-slate-600">
            New to Leadloop?{" "}
            <Link className="font-bold text-emerald-700 underline underline-offset-4" href="/sign-up">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
