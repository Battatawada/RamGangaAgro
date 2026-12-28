// Shared by first page loads, client navigation and error reporting.
const privateSections = [
  "admin", "account", "payment-test", "order", "cart", "checkout", "operator-setup",
  "sign-in", "sign-up", "unsubscribe",
];

export const analyticsIgnorePages = privateSections
  .flatMap(section => ["/" + section + "*", "/hi/" + section + "*"])
  .join(",");

export function isPrivateRoute(path: string) {
  const [section] = path.replace(/^\/(?:hi\/)?/, "").split(/[/?#]/);
  return section === "api" || privateSections.includes(section);
}
