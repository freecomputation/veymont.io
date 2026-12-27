# Optional account progress

The independent Veymont edition runs without this directory. The examples preserve the account sync protocol for future operators. They come from the hosted school. They do not include a running identity service or any student records. Only enable sync if you operate your own secure account service and private database. Never connect a copy to another operator’s student records.

On the hosted edition, sign in on each device with the same account at My Study and choose **Sync my progress**. Keep a separate browser profile for each student. Work remains available locally when sync stops. Clear private browser data only after a separate backup of private writing.

## What travels

The browser sends daily dates and pace, guided completion counts, course and seminar completion codes, academic subject completion marks and best exam totals, aggregate practice and activity counters, saved verse references and reading positions. All of this is private. Exclude text, private notes, names on transcripts, individual responses, manuscripts, media times and settings. On first sync overlapping counts take the larger value. Later deltas have per-device receipts. Completion sets are combined. Losing an acknowledgement must never double-count a retry. A stale revision receives the current snapshot for a retry. Do not infer that undo on one device deletes an account copy.

## Reimplementing the service

1. Supply a separate, revocable authenticated session for each device. Use HTTPS, protected session cookies, same-origin checks, rate limits, request size limits and private responses with no caching. Never accept an owner ID as authentication. Allow account export, revocation and erasure. Keep backups and logs private.
2. Adapt the example SQL foreign key to the new account table. The TypeScript route expects the operator’s database adapter, session and HTTP helpers and Next.js path aliases. Use your own installation’s generated chapter and seminar identifiers for the two progress tables. Preserve them across updates. Never publish them.
3. Serve GET and POST at /api/progress. The route, input validator, conditional writes and browser script show the protocol. Reject another account, malformed input and stale revisions before replacing any saved data. A signed-out request returns 401. Never fall back to a shared guest account.
4. Serve the browser script after the other study scripts only when the endpoint works. Provide a sync-panel with sync-status, sync-login, sync-join, sync-enable, sync-now, sync-disable and sync-restore controls. Include a privacy notice and an explicit opt-in on every device. Keep the school usable without signing in.
5. From this example directory run `node --test tests/sync-client.mjs` for simulated browsers. Also test account separation, concurrent devices and deletion against your own service with disposable accounts before enabling it.
