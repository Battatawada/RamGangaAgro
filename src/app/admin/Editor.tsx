"use client";

import Link from "next/link";
import { useReverification } from "@clerk/nextjs";
import { useState, useTransition, type ReactNode } from "react";
import { preparePhoto } from "./prepare-photo";
import { saveAdmin } from "./actions";

export function Editor({
  operation,
  id,
  revision = 0,
  label,
  children,
}: {
  operation: string;
  id: string;
  revision?: number;
  label: string;
  children?: ReactNode;
}) {
  const save = useReverification(saveAdmin);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [review, setReview] = useState("");
  const remove = operation.startsWith("delete-");
  return (
    <form
      className="grid min-w-0 gap-4"
      onChange={() => { setMessage(""); setReview(""); }}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const form = event.currentTarget;
        const data = new FormData(form, (event.nativeEvent as SubmitEvent).submitter);
        const file = data.get("image");
        start(async () => {
          if (file instanceof File && file.size > 900000) {
            try {
              data.set("image", await preparePhoto(file));
            } catch {
              setMessage("Choose a smaller JPEG, PNG or WebP photo up to 25 MB.");
              return;
            }
          }
          try {
            const result = await save(data);
            if (result && "saved" in result) {
              if (operation === "payment-test") {
                const inbox = form.elements.namedItem("recipient");
                if (inbox instanceof HTMLSelectElement) inbox.value = "";
              }
              if (id === "new" || operation === "photo") form.reset();
              setReview(operation !== "hindi" && result.target ? result.target : "");
              setMessage(result.mail === false ? "Saved. Emails are queued for delivery."
                : result.mail ? "Saved. Email provider accepted the customer and team updates."
                : result.hindi === "approved" ? "Hindi translation approved."
                : result.hindi === "pending" ? (operation === "hindi" ? "" : "Saved. Hindi translation requested.")
                : result.hindi === "review" ? "Saved. Hindi is awaiting review."
                : "Saved.");
            } else {
              setMessage(
                result && "error" in result && typeof result.error === "string"
                  ? result.error
                  : "Verify your sign-in and try again.",
              );
            }
          } catch {
            setMessage(
              "Save interrupted. Check your sign-in and reload to confirm changes.",
            );
          }
        });
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="operation" value={operation} />
      <input type="hidden" name="revision" value={revision} />
      <fieldset disabled={pending} className="grid min-w-0 gap-4">
        {children}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        {remove && (
          <label>
            <input type="checkbox" name="confirm" required /> Confirm permanent
            removal
          </label>
        )}
        {operation !== "hindi" && <button
          disabled={pending}
          className={
            remove ? "btn btn-quiet text-raktshali" : "btn btn-primary"
          }
        >
          {pending ? "Saving…" : label}
        </button>}
        <span role="status">{pending && operation === "hindi" ? "Saving…" : message}</span>
        {review && <Link className="text-link" prefetch={false} href={"/admin/hindi?item="+review}>Review Hindi</Link>}
      </div>
    </form>
  );
}
