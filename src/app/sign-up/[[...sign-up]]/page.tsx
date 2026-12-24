import { flags } from "@/server/flags";
import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign up",
  robots: { index: false, follow: false },
};

export default function SignUpPage() {
  return (
    <div className="container-page section flex justify-center">
      <SignUp fallbackRedirectUrl={flags.ACCOUNTS_ENABLED ? "/account" : flags.ADMIN_UI_ENABLED ? "/operator-setup" : "/"} />
    </div>
  );
}
