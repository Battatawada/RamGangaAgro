import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminOverview } from "@/server/admin-overview";

const mocks = vi.hoisted(() => ({
  flag: vi.fn(),
  admin: vi.fn(),
  db: vi.fn(),
}));
vi.mock("@/server/flags", () => ({ isEnabled: mocks.flag }));
vi.mock("@/server/auth/require-admin", () => ({ requireAdmin: mocks.admin }));
vi.mock("@/server/db", () => ({ getDb: mocks.db }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
  notFound: () => {
    throw new Error("404");
  },
}));

describe("farm dashboard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("hides the dashboard before checking a session when disabled", async () => {
    mocks.flag.mockReturnValue(false);
    await expect(adminOverview()).rejects.toThrow("404");
    expect(mocks.flag).toHaveBeenCalledWith("ADMIN_UI_ENABLED");
    expect(mocks.admin).not.toHaveBeenCalled();
    expect(mocks.db).not.toHaveBeenCalled();
  });

  it("does not query data on an admin refusal", async () => {
    mocks.flag.mockReturnValue(true);
    mocks.admin.mockResolvedValue({ ok: false, reason: "not_admin" });
    await expect(adminOverview()).rejects.toThrow("404");
    expect(mocks.db).not.toHaveBeenCalled();
  });

  it("guides a signed-in user without a second factor to setup before any query", async () => {
    mocks.flag.mockReturnValue(true);
    mocks.admin.mockResolvedValue({ ok: false, reason: "no_second_factor" });
    await expect(adminOverview()).rejects.toThrow("/operator-setup");
    expect(mocks.db).not.toHaveBeenCalled();
  });

  it("distinguishes an empty waitlist from a missing enquiry view", async () => {
    mocks.flag.mockReturnValue(true);
    mocks.admin.mockResolvedValue({ ok: true, userId: "admin" });
    const waitlist = { total: 0, recent: 0 };
    mocks.db.mockReturnValue({
      select: () => ({ from: () => ({ where: async () => [waitlist] }) }),
      execute: vi.fn().mockRejectedValue(new Error("missing view")),
    });
    expect(await adminOverview()).toEqual({ waitlist, enquiries: null });
  });
});
