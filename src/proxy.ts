import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { apexUrl, indexingDecision } from "@/server/indexing";
import { analyticsSources, applyDynamicSecurityHeaders } from "@/server/security-headers";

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
  requestHeaders.set("x-rga-private", /^\/(?:hi\/)?(?:payment-test|admin|account|sign-in|sign-up|operator-setup|checkout)(?:\/|$)/.test(request.nextUrl.pathname) ? "1" : "0");
  requestHeaders.set("x-rga-test-link", /^\/(?:hi\/)?payment-test\//.test(request.nextUrl.pathname) ? "1" : "0");
  requestHeaders.set("x-rga-language", /^\/hi(?:\/|$)/.test(request.nextUrl.pathname) ? "hi" : "en");
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (decision === "noindex") {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  applyDynamicSecurityHeaders(response);
  return response;
}, {
  contentSecurityPolicy: { strict: true, directives: analyticsSources },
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
