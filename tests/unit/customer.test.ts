import { beforeEach, expect, it, vi } from "vitest";
import { customerHistory } from "@/server/customer";
import { PgDialect } from "drizzle-orm/pg-core";

const { currentUser, execute } = vi.hoisted(() => ({ currentUser: vi.fn(), execute: vi.fn() }));
vi.mock("@clerk/nextjs/server", () => ({ currentUser }));
vi.mock("@/server/db", () => ({ getDb: () => ({ execute }) }));

beforeEach(() => vi.clearAllMocks());

it.each([null, { primaryEmailAddress: null }, {
  primaryEmailAddress: { emailAddress: "guest@example.com", verification: { status: "unverified" } },
}])("does not query booking history without verified identity", async user => {
  currentUser.mockResolvedValue(user);
  expect((await customerHistory()).bookings).toEqual([]);
  expect(execute).not.toHaveBeenCalled();
});

it("scopes each lookup to the current verified primary address and returns only customer fields", async () => {
  execute.mockResolvedValue([]);
  for (const name of ["One", "Two"]) {
    currentUser.mockResolvedValue({
      id: name, primaryEmailAddress: { emailAddress: name+"@example.com", verification: { status: "verified" } },
    });
    await customerHistory();
    const query = new PgDialect().sqlToQuery(execute.mock.calls.at(-2)![0]);
    const orders = new PgDialect().sqlToQuery(execute.mock.lastCall![0]);
    expect(orders.sql).toContain("where recipient=$1 and delivery is not null");
    expect(orders.params).toEqual([name.toLowerCase()+"@example.com"]);
    expect(orders.sql).not.toMatch(/mail_sent|mail_queue|address|phone|select \*/);
    expect(query.sql).toContain("where email=$1");
    expect(query.params).toEqual([name.toLowerCase()+"@example.com"]);
    expect(query.sql).not.toMatch(/note|mail_sent|mail_queue|address|phone|select \*/);
  }
});
