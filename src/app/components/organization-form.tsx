"use client";

import { useState } from "react";

import { createOrganizationAction } from "../actions/organization";

export function OrganizationForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      action={async (data) => {
        setBusy(true);
        const result = await createOrganizationAction(data);
        if (result?.ok === false) {
          setError(result.message);
        }
        setBusy(false);
      }}
      className="space-y-4"
    >
      <label className="block text-sm font-medium">
        Workspace name
        <input
          name="name"
          required
          minLength={2}
          maxLength={80}
          className="field mt-1"
          placeholder="e.g. Nayab Services"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button className="primary w-full" disabled={busy}>
        {busy ? "Creating…" : "Create workspace"}
      </button>
    </form>
  );
}
