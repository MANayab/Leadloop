import Link from "next/link";

import { AuthForm } from "../components/auth-form";

export default function SignUpPage() {
  return (
    <main className="auth-wrap">
      <section className="panel w-full max-w-md">
        <p className="eyebrow">LEADLOOP</p>
        <h1 className="heading">Create your account</h1>
        <p className="muted mb-6">Start with a simple workspace for your leads.</p>
        <AuthForm mode="sign-up" />
        <p className="mt-6 text-center text-sm">
          Already have an account?{" "}
          <Link className="text-blue-700 underline" href="/sign-in">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
