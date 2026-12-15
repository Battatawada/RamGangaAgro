import "server-only";
import { notFound } from "next/navigation";
import { requireAdmin } from "./auth/require-admin";
import { isEnabled } from "./flags";

export async function adminActor() {
  if (!isEnabled("ADMIN_UI_ENABLED")) notFound();
  const check = await requireAdmin();
  if (!check.ok) notFound();
  return check.userId;
}
