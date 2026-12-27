export const runtime = "nodejs";

// The school is free. Retired membership checkout must never start a charge,
// including when the historical provider configuration is present.
export function POST() {
  return Response.json({
    code: "school_is_free",
    message: "Veymont is free to study. No checkout is required.",
  }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
