import Link from "next/link";

import { AuthForm } from "../components/auth-form";

export default function SignInPage() {
  return (
    <main className="auth-wrap">
      <section className="panel w-full max-w-md">
        <p className="eyebrow">LEADLOOP</p>
        <h1 className="heading">Welcome back</h1>
        <p className="muted mb-6">Sign in to manage your leads.</p>
        <AuthForm mode="sign-in" />
        <p className="mt-6 text-center text-sm">
          New to Leadloop?{" "}
          <Link className="text-blue-700 underline" href="/sign-up">
            Create an account
          </Link>
        </p>
      </section>
    </main>
  );
}
