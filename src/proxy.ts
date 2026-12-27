import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { apexUrl, indexingDecision } from "@/server/indexing";
import { clerkDirectives, applyDynamicSecurityHeaders } from "@/server/security-headers";
import { isPrivateRoute } from "@/lib/private-routes";

/**
 * Next.js 16 runs this file as the proxy. On Next.js 15 and below the same
 * call belongs in middleware.ts.
 *
 * This is not the authorization boundary. Pages, Server Actions and route
 * handlers do their own checks. createRouteMatcher is deprecated and is not
 * used here: clerkMiddleware stays bare, and only sets the strict CSP.
 *
 * www.rgagro.me redirects to the apex. Any other host, including a Vercel
 * preview or the temporary production URL, is marked noindex.
 */
export default clerkMiddleware((_auth, request) => {
  const decision = indexingDecision(request.headers.get("host"));

  if (decision === "redirect") {
    return NextResponse.redirect(
      apexUrl(request.nextUrl.pathname, request.nextUrl.search),
      308,
    );
  }

  const requestHeaders = new Headers(request.headers);
  const privatePage = isPrivateRoute(request.nextUrl.pathname);
  requestHeaders.set("x-rga-private", privatePage ? "1" : "0");
  requestHeaders.set("x-rga-language", /^\/hi(?:\/|$)/.test(request.nextUrl.pathname) ? "hi" : "en");
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (decision === "noindex" || privatePage) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  if (privatePage) {
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Cache-Control", "private, no-store");
  }
  applyDynamicSecurityHeaders(response);
  return response;
}, {
  contentSecurityPolicy: { strict: true, directives: clerkDirectives },
});

export const config = {
  matcher: [
    // Everything except Next internals and static files, unless they appear
    // in a search parameter.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
