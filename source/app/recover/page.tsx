import { AccountForm } from "@/components/school/account";
export const metadata = { title: "Recover your account" };
export default async function Recover({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  return <div className="school-shell school-page account-page"><AccountForm mode="recover" returnTo={(await searchParams).return_to} /></div>;
}
