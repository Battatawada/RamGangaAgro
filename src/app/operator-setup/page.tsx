import { ClerkProvider, SignOutButton, UserProfile } from "@clerk/nextjs";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { flags } from "@/server/flags";

export const metadata = {
  title: "Administrator sign-in setup",
  robots: { index: false, follow: false },
};

// Enrolment happens before MFA. This page can only show the current user's
// own Clerk profile. All dashboard reads and writes still require requireAdmin.
export default async function OperatorSetup() {
  if (!flags.ADMIN_UI_ENABLED) notFound();
  const { userId, factorVerificationAge } = await auth();
  if (!userId) redirect("/sign-in");
  const user = await (await clerkClient()).users.getUser(userId);
  if (user.publicMetadata.role !== "admin") notFound();
  if (user.twoFactorEnabled && (factorVerificationAge?.[1] ?? -1) >= 0) {
    redirect("/admin");
  }

  const setup = (
    <div className="container-page section">
      <h1 className="type-h1">Secure your farm dashboard</h1>
      <p className="prose-measure my-6">
        Open Security and add an authenticator app under two-step verification.
        Scan the QR code with the app, then enter its six-digit code here to
        finish setup. Save your backup codes privately, then sign out and sign
        back in with your authenticator code.
      </p>
      <div className="mb-8 flex flex-wrap items-center gap-6">
        <SignOutButton redirectUrl="/sign-in">
          <button className="btn btn-primary">
            Sign out and sign in again
          </button>
        </SignOutButton>
      </div>
      <UserProfile routing="hash" />
    </div>
  );
  return flags.ACCOUNTS_ENABLED || flags.CHECKOUT_ENABLED ? (
    setup
  ) : (
    <ClerkProvider dynamic>{setup}</ClerkProvider>
  );
}
