export function GET() {
  // Liveness only: no provider requests, credentials, personal data or readiness claim.
  return Response.json({ application: "veymont", status: "ok", check: "liveness" }, {
    headers: { "Cache-Control": "no-store" },
  });
}
