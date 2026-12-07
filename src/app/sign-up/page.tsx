"use client";

import Link from "next/link";

import { AuthForm } from "../components/auth-form";
import ThemeToggle from "../components/theme-toggle";

export default function SignUpPage() {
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
          <p className="eyebrow">GET STARTED</p>
          <h1 className="heading">Make every lead count.</h1>
          <p className="muted mb-6 mt-2">Create your account and bring your customer journey into one place.</p>
          <AuthForm mode="sign-up" />
          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link className="font-bold text-emerald-700 underline underline-offset-4" href="/sign-in">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
