import { admissionRequest } from "@/lib/admissions/server";
import { submitApplication } from "@/lib/admissions/store";
import { AdmissionError, parseApplication } from "@/lib/admissions/validation";
import { verifyChallenge } from "@/lib/admissions/http";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  return admissionRequest(request, { scope: "apply" }, async ({ db, actor, body, requestId, configuration }) => {
    const input = parseApplication(body);
    if (input.privacyVersion !== configuration.privacyVersion) throw new AdmissionError(409, "privacy_changed", "The privacy notice changed. Reload and review it before submitting.");
    await verifyChallenge(input.turnstileToken, process.env.TURNSTILE_SECRET_KEY!, configuration.hostname);
    return submitApplication(db, actor, input, requestId);
  });
}
