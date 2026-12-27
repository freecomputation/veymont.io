import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// Owner-configured hosted giving page. It never grants study entitlements.
export async function donationDestination(): Promise<string | null> {
  let value = process.env.VEYMONT_DONATION_URL;
  try {
    const { env } = await getCloudflareContext({ async: true });
    const configured = (env as unknown as { VEYMONT_DONATION_URL?: string }).VEYMONT_DONATION_URL;
    if (configured !== undefined) value = configured;
  } catch {
    // Standard Next.js development has no Cloudflare request context.
  }
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}
