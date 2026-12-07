"use client";

import { useState } from "react";
import { createAuthClient } from "better-auth/react";

const client = createAuthClient();

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(formElement: HTMLFormElement) {
    setBusy(true);
    setError("");

    try {
      const form = new FormData(formElement);
      const email = String(form.get("email") ?? "");
      const password = String(form.get("password") ?? "");
      const result =
        mode === "sign-up"
          ? await client.signUp.email({
              name: String(form.get("name") ?? ""),
              email,
              password,
              callbackURL: "/",
            })
          : await client.signIn.email({ email, password, callbackURL: "/" });

      if (result.error) {
        setError("Unable to authenticate. Check your details and try again.");
      } else {
        window.location.assign("/");
      }
    } catch {
      setError("Unable to authenticate. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit(event.currentTarget);
      }}
      className="space-y-4"
    >
      {mode === "sign-up" && (
        <label className="block text-sm font-medium">
          Your name
          <input
            name="name"
            required
            minLength={1}
            maxLength={120}
            autoComplete="name"
            className="field mt-1"
          />
        </label>
      )}
      <label className="block text-sm font-medium">
        Email
        <input name="email" type="email" required autoComplete="email" className="field mt-1" />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
          className="field mt-1"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="primary w-full">
        {busy ? "Please wait…" : mode === "sign-up" ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
