import {indexable} from "./lib/institution/discovery";
import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";
import { authConfiguration } from "./lib/admissions/config";
import { createNonce, publicContentSecurityPolicy, publicRequestHeaders } from "./lib/security/csp";

// Keep Edge middleware until OpenNext's Node middleware support is maintained
// and provider-backed acceptance passes. Application routes remain Node runtime.
export default async function middleware(request: NextRequest, event: NextFetchEvent) {
  request.headers.set('x-veymont-path',request.nextUrl.pathname);
  request.headers.set('x-veymont-filtered',request.nextUrl.search?'1':'0');
  const configured = authConfiguration();
  let response;
  if (configured) {
    // The SDK generates and forwards its own nonce and maintains provider origins.
    response = await clerkMiddleware({
      authorizedParties: [configured.origin], signInUrl: "/login", signUpUrl: "/register",
      contentSecurityPolicy: {
        strict: true,
        directives: { "base-uri": ["'none'"], "object-src": ["'none'"], "frame-ancestors": ["'none'"] },
      },
    })(request, event);
  } else {
    const nonce = createNonce();
    const policy = publicContentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
    response = NextResponse.next({ request: { headers: publicRequestHeaders(request.headers, nonce, policy) } });
    response.headers.set("Content-Security-Policy", policy);
  }
  if (response) {
    if(!indexable(request.nextUrl.pathname,!!request.nextUrl.search))response.headers.set('X-Robots-Tag','noindex, follow');
    // Nonce-bearing HTML, redirects, APIs and RSC responses must never be shared.
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("CDN-Cache-Control", "no-store");
    response.headers.set("Cloudflare-CDN-Cache-Control", "no-store");
    if (request.nextUrl.protocol === "https:") response.headers.set("Strict-Transport-Security", "max-age=31536000");
  }
  return response;
}
export const config = {
  matcher: ["/((?!_next/static/|_next/image|brand/(?:crest|banner)\\.webp$|favicon\\.ico$|robots\\.txt$).*)", "/(api|trpc)(.*)"],
};
