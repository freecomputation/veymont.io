import { redirect } from "next/navigation";
import { chatGPTSignInPath } from "@/app/chatgpt-auth";
import { getSchoolUser } from "@/lib/school/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await getSchoolUser();
  if (!student) redirect("/sign-in");
  redirect(chatGPTSignInPath("/review"));
}
