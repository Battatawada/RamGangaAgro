"use client";

import { useActionState } from "react";

export function PostalCheck({ check }: { check: (previous: string, data: FormData) => Promise<string> }) {
  const [message, submit, busy] = useActionState(check, "");
  return (
    <form action={submit} className="mt-3 grid gap-3">
      <label>India Post test article number
        <input required className="field-input" name="article" maxLength={13} pattern="[A-Za-z]{2}[0-9]{9}[Ii][Nn]" />
      </label>
      <button disabled={busy} className="btn btn-secondary">{busy ? "Checking…" : "Check test tracking"}</button>
      <p role="status">{message}</p>
    </form>
  );
}
