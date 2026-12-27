import { AccountForm } from "@/components/school/account";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { schoolDB } from "@/lib/school/database";
export const metadata = { title: "Create a free account" };
export const dynamic = "force-dynamic";
export default async function Join({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  const legacy = await getChatGPTUser();
  const claimed = legacy && await (await schoolDB()).prepare("SELECT user_id FROM school_accounts WHERE user_id=?").bind(legacy.userId).first();
  return <div className="school-shell school-page account-page"><AccountForm mode="join" returnTo={(await searchParams).return_to} preservesStudy={!!legacy && !claimed} /></div>;
}
