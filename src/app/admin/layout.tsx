import Link from "next/link";
import { ClerkProvider, SignOutButton } from "@clerk/nextjs";
import { flags } from "@/server/flags";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

export const maxDuration = 300;
export const metadata = {
  title: "Farm dashboard",
  robots: { index: false, follow: false },
};
export default function AdminLayout({ children }: { children: ReactNode }) {
  if (!flags.ADMIN_UI_ENABLED) notFound();
  const body = (
    <>
      <nav aria-label="Farm dashboard" className="bg-green text-paper">
        <div className="container-page flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
          {Object.entries({
            "": "Overview",
            settings: "Site details",
            photos: "Photos",
            bookings: "Bookings",
            payments: "Payment tests",
            enquiries: "Enquiries",
            subscribers: "Waitlist",
            journal: "Journal",
            hindi: "Hindi review",
            preview: "Shop preview",
          }).map(([path, label]) => (
            <Link
              key={path}
              prefetch={false}
              className="py-2 hover:underline"
              href={path ? "/admin/" + path : "/admin"}
            >
              {label}
            </Link>
          ))}
          <SignOutButton redirectUrl="/">
            <button className="ml-auto py-2 underline">Sign out</button>
          </SignOutButton>
        </div>
      </nav>
      {children}
    </>
  );
  return flags.ACCOUNTS_ENABLED || flags.CHECKOUT_ENABLED ? (
    body
  ) : (
    <ClerkProvider dynamic>{body}</ClerkProvider>
  );
}
