import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";

export function ClerkRoot({ children }: { children: ReactNode }) {
  return <ClerkProvider dynamic>{children}</ClerkProvider>;
}