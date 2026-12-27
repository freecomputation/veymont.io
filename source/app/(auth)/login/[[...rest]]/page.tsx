import { SignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { authConfiguration } from "@/lib/admissions/config";
export const dynamic = "force-dynamic";
export default function Login() {
  const configured = authConfiguration();
  if (!configured) redirect("/sign-in");
  return <section className="prose wrap"><p className="eyebrow">Veymont account</p><h1>Welcome back.</h1>{configured
    ? <><p>You can also <a href="/courses">study without an account</a>.</p><div className="auth-panel"><SignIn routing="path" path="/login" signUpUrl="/register" forceRedirectUrl="/onboarding" /></div><a href={configured.privacyUrl}>Privacy notice</a></>
    : <div className="notice">Sign-in is not open yet. Identity services and the privacy notice must be configured before accounts can be created.</div>}</section>;
}
