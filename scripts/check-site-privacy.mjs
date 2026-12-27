// Read-only smoke test after a deployment has been assigned to rgagro.me.
// No login, cookies, mutations or third-party analytics requests.
import assert from "node:assert/strict";

for (const [path, status, privatePage] of [
  ["/", 200, false],
  ["/wholesale", 200, false],
  ["/hi/wholesale", 200, false],
  ["/book", 200, false],
  ["/hi/book", 200, false],
  ["/account", 200, true],
  ["/hi/account", 200, true],
  ["/admin/payments", 404, true],
]) {
  const response = await fetch("https://rgagro.me" + path, {
    redirect: "manual", signal: AbortSignal.timeout(20000),
  });
  const header = name => response.headers.get(name) ?? "";
  assert.equal(response.status, status, path + " status");
  const csp = header("content-security-policy");
  for (const directive of ["frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'", "'nonce-"]) {
    assert.ok(csp.includes(directive), path + " missing CSP " + directive);
  }
  assert.equal(header("x-frame-options"), "DENY", path + " framing");
  assert.ok(header("strict-transport-security").includes("max-age="), path + " HSTS");
  const html = await response.text();
  const analytics = html.includes("scripts.simpleanalyticscdn.com/latest.js");
  assert.equal(analytics, !privatePage, path + " analytics");
  if (status === 200) {
    assert.equal(html.includes("/npm/@clerk/clerk-js@"), path.endsWith("/account"), path + " Clerk script");
  }
  if (privatePage) {
    assert.ok(header("cache-control").includes("no-store"), path + " cache");
    assert.ok(header("x-robots-tag").includes("noindex"), path + " indexing");
    assert.equal(header("referrer-policy"), "no-referrer", path + " referrer");
  }
  console.log("PASS", path, status);
}
