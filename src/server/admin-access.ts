import "server-only";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "./auth/require-admin";
import { isEnabled } from "./flags";

export async function adminActor() {
  if (!isEnabled("ADMIN_UI_ENABLED")) notFound();
  const check = await requireAdmin();
  if (!check.ok) {
    if (check.reason === "no_second_factor") redirect("/operator-setup");
    notFound();
  }
  return check.userId;
}
