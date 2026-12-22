import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseSettings, sections, postSchema } from "@/server/farm-fields";
import { wholesaleRules } from "@/server/validation";
import { saveAdmin } from "@/app/admin/actions";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  has: vi.fn(),
  transaction: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/server/admin-access", () => ({ adminActor: mocks.actor }));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "admin", has: mocks.has }),
  reverificationError: () => ({ reverify: true }),
}));
vi.mock("@/server/db", () => ({
  getDb: () => ({ transaction: mocks.transaction }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.refresh }));

function settings() {
  const form = new FormData();
  form.set("id", "business");
  form.set("operation", "settings");
  for (const name of Object.keys(sections.business)) form.set(name, "");
  return form;
}

describe("farm administration", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.actor.mockResolvedValue("admin");
    mocks.has.mockReturnValue(true);
  });

  it("does not accept operator fields or executable links in public settings", () => {
    const data = settings();
    data.set("adminEmail", "private@example.org");
    expect(parseSettings("business", data).fields).not.toHaveProperty(
      "adminEmail",
    );
    data.set("instagram", "javascript:alert(1)");
    expect(parseSettings("business", data).error).toBe("instagram");
  });

  it("enforces the configured quantity and optional GSTIN on the server", () => {
    const rules = wholesaleRules(50, false).shape;
    expect(rules.quantityKg.safeParse("49").success).toBe(false);
    expect(rules.quantityKg.safeParse("50").success).toBe(true);
    expect(rules.gstin.safeParse("").success).toBe(true);
    expect(rules.gstin.safeParse("invalid").success).toBe(false);
    expect(wholesaleRules(25, true).shape.gstin.safeParse("").success).toBe(
      false,
    );
  });

  it("accepts small buyer enquiries and validates private price fields", () => {
    const fields = wholesaleRules(1, false).shape;
    expect(fields.quantityKg.safeParse("1").success).toBe(true);
    expect(fields.gstin.safeParse("").success).toBe(true);
    expect(fields.requirements.safeParse("Trial lot").success).toBe(true);
    expect(fields.requirements.safeParse("a".repeat(801)).success).toBe(false);
    const data = new FormData();
    data.set("loose", "123");
    data.set("packed", "456");
    expect(parseSettings("pricing", data).fields?.packed).toBe("456");
    data.set("loose", "-1");
    expect(parseSettings("pricing", data).error).toBe("loose");
  });

  it("limits post URLs to a single safe slug", () => {
    expect(postSchema.shape.slug.safeParse("../admin").success).toBe(false);
    expect(postSchema.shape.slug.safeParse("first-harvest").success).toBe(true);
  });

  it("refuses mutations before opening the database without admin access", async () => {
    mocks.actor.mockRejectedValue(new Error("404"));
    await expect(saveAdmin(settings())).rejects.toThrow("404");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("requires a fresh verification for every mutation", async () => {
    mocks.has.mockReturnValue(false);
    expect(await saveAdmin(settings())).toEqual({ reverify: true });
    expect(mocks.has).toHaveBeenCalledWith({ reverification: "strict" });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("fails a save when the audit write fails and omits private data from the audit", async () => {
    const values = vi.fn().mockRejectedValue(new Error("audit denied"));
    mocks.transaction.mockImplementation((fn) =>
      fn({ execute: async () => [{ source: { phone: "+91 0000000000" }, hindi: null }], insert: () => ({ values }) }),
    );
    const form = settings();
    form.set("phone", "+91 0000000000");
    expect(await saveAdmin(form)).toHaveProperty("error");
    expect(values).toHaveBeenCalledWith({
      action: "admin.settings",
      actorClerkUserId: "admin",
      targetId: "business",
      targetType: "settings",
    });
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("rejects a stale post deletion and any unconfirmed unsubscribe", async () => {
    const execute = vi.fn().mockResolvedValue([]);
    mocks.transaction.mockImplementation((fn) => fn({ execute }));
    const form = new FormData();
    form.set("id", "00000000-0000-4000-8000-000000000001");
    form.set("operation", "unsubscribe");
    expect(await saveAdmin(form)).toHaveProperty("error");
    expect(execute).not.toHaveBeenCalled();
    form.set("operation", "delete-post");
    form.set("confirm", "on");
    expect(await saveAdmin(form)).toHaveProperty("error");
    expect(execute).toHaveBeenCalledOnce();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
