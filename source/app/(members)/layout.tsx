import type { ReactNode } from "react";
import { requireMember } from "@/lib/auth/guards";
export const dynamic = "force-dynamic";
export default async function MembersLayout({ children }: { children: ReactNode }) {
  await requireMember();
  return <div className="member-shell wrap"><nav className="member-nav" aria-label="Member navigation">{[["/dashboard", "Home"], ["/workspace", "Workspace"], ["/saved", "Saved"], ["/chat", "Conversations"], ["/mentors", "Mentorship"], ["/intelligence", "Intelligence"], ["/opportunities", "Opportunities"], ["/network", "Directory"], ["/library", "Library"], ["/account", "Account"]].map(([href, label]) => <a key={href} href={href}>{label}</a>)}</nav>{children}</div>;
}
