import { AccountForm } from "@/components/school/account";
export const metadata = { title: "Sign in" };
export default async function SignIn({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  return <div className="school-shell school-page account-page"><AccountForm mode="sign-in" returnTo={(await searchParams).return_to} /></div>;
}
