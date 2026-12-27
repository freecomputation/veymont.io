import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { authConfiguration } from "@/lib/admissions/config";
export const dynamic = "force-dynamic";
export default function Register() {
  const configured = authConfiguration();
  if (!configured) redirect("/join");
  return <section className="prose wrap"><p className="eyebrow">Student account</p><h1>Register</h1><p>Registration is optional. All <a href="/courses">guided courses</a> are free and open to everyone.</p>{configured
    ? <><a href={configured.privacyUrl}>Read the privacy notice before continuing</a><div className="auth-panel"><SignUp routing="path" path="/register" signInUrl="/login" forceRedirectUrl="/apply" /></div></>
    : <div className="notice">Account registration is not available yet.</div>}</section>;
}
