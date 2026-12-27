import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { ClerkProvider } from "@clerk/nextjs";
import { indexable, pageDescription, siteOrigin } from "@/lib/institution/discovery";
import { authConfiguration } from "@/lib/admissions/config";
import { getSchoolUser } from "@/lib/school/auth";
import { schoolDB } from "@/lib/school/database";
import { reviewerRole } from "@/lib/school/review-access";
import { PrivateDrafts } from "@/components/school/private-drafts";
import { SchoolProvider } from "@/components/school/context";
import { SchoolNavigation, SchoolFooter } from "@/components/school/navigation";
import "./globals.css";
import "./admissions.css";
import "./community.css";
import "./school.css";
import "./institution.css";
import "./redesign.css";

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const path = h.get("x-veymont-path") || "/";
  return {
    metadataBase: new URL(siteOrigin),
    title: { default: "Veymont | A free school of Scripture", template: "%s | Veymont" },
    description: pageDescription(path),
    alternates: { canonical: path },
    icons: { icon: "/mark.svg" },
    robots: { index: indexable(path, h.get("x-veymont-filtered") === "1"), follow: !path.startsWith("/api") }
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const h = await headers();
  const nonce = h.get("x-nonce") || undefined;
  const configured = authConfiguration();
  const student = await getSchoolUser();
  let canModerate = false;
  if (student) {
    try { canModerate = !!await reviewerRole(await schoolDB(), student.userId); }
    catch { console.error("school_navigation_access_unavailable"); }
  }
  const content = (
    <PrivateDrafts key={student?.userId || "anonymous"} accountId={student?.userId || null} username={student?.username || null}>
      <SchoolProvider key={student?.userId || "anonymous"} signedIn={!!student}>
        <a className="skip-link" href="#main">Skip to content</a>
        <SchoolNavigation path={h.get("x-veymont-path") || "/"} />
        <main id="main">{children}</main>
        <SchoolFooter signedIn={!!student} canModerate={canModerate} />
      </SchoolProvider>
    </PrivateDrafts>
  );
  return <html lang="en">
    <head>
      {/* Shared with the plain HTML school, served independently of Next. */}
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href="/school.css" />
    </head>
    <body className="archive">
      {configured ? <ClerkProvider dynamic nonce={nonce} publishableKey={configured.publishableKey} signInUrl="/login" signUpUrl="/register">{content}</ClerkProvider> : content}
    </body>
  </html>;
}
