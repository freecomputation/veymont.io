export function unavailable(feature: string): Response {
  return Response.json({ error: "not_available", feature }, {
    status: 503,
    headers: { "Cache-Control": "no-store", "Retry-After": "86400" },
  });
}
