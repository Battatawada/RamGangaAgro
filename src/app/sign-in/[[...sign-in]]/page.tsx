import { flags } from "@/server/flags";
import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <div className="container-page section flex justify-center">
      <SignIn fallbackRedirectUrl={flags.ACCOUNTS_ENABLED ? "/account" : flags.ADMIN_UI_ENABLED ? "/operator-setup" : "/"} />
    </div>
  );
}
