# Optional account progress

The independent Veymont edition runs without this directory. The examples preserve the account sync protocol for future operators. They come from the hosted school. They do not include a running identity service or any student records. Only enable sync if you operate your own secure account service and private database. Never connect a copy to another operator’s student records.

On the hosted edition, sign in on each device with the same account at My Study and choose **Sync my progress**. Keep a separate browser profile for each student. Work remains available locally when sync stops. Clear private browser data only after a separate backup of private writing.

## What travels

The browser sends daily dates and pace, guided completion counts, course and seminar completion codes, academic subject completion marks and best exam totals, aggregate practice and activity counters, saved verse references and reading positions. All of this is private. Ordinary progress sync excludes text, private notes, names on transcripts, individual responses, manuscripts, media times and settings. On first sync overlapping counts take the larger value. Later deltas have per-device receipts. Completion sets are combined. Losing an acknowledgement must never double-count a retry. A stale revision receives the current snapshot for a retry. Do not infer that undo on one device deletes an account copy.

## Optional reading and playback positions

After enabling progress sync on a personal device, check **Sync reading and playback positions** in My Study. Repeat on each device that should participate. This separate choice starts off, including on previously connected browsers. Switching off position sync keeps both existing copies. Stopping progress sync also switches off position sync. To erase positions across linked devices, clear them in My Study while connected and choose **Sync now** before disconnecting.

The account holds up to 100 recent public references, playback or reading offsets, verse or scene numbers, and save dates. A public catalogue identifier can reveal which item was read or heard. The browser rebuilds labels from public IDs. It excludes local recording identifiers, filenames, titles, text, searches, private notes and writing. Only predefined routes, public book or recording IDs, numeric page selectors, approved anchors, positions and reading modes can travel. Never store a user's account ID in a public URL.

The server checks the authenticated session independently of the optional `X-Veymont-Positions` header. The header must match the session owner to request or change the `resume` field. Requests without it leave positions untouched and receive no position data, including on revision conflicts. Older clients can continue syncing academic progress. A change of signed-in account blocks transfer, disables position sync and removes unchanged account-only imports. Use a separate browser profile for each person because original local work stays on the device.

The most recent save wins, including a deliberate rewind. Keep the clocks on connected devices accurate. A clear wins ties. Finishing a recording or removing its bookmark leaves a public ID and deletion date in a bounded list of up to 100 recent removals, so an offline device can discard its older copy. Clearing all positions records a single cutoff date and drops older entries and removal IDs. Capacity trimming alone does not signal a deletion. Newer saves can be synced again. Account export and erasure include the same progress record.

## Reimplementing the service

1. Supply a separate, revocable authenticated session for each device. Use HTTPS, protected session cookies, same-origin checks, rate limits, request size limits and private responses with no caching. Never accept an owner ID as authentication. Allow account export, revocation and erasure. Keep backups and logs private.
2. Adapt the example SQL foreign key to the new account table. The TypeScript route expects the operator’s database adapter, session and HTTP helpers and Next.js path aliases. Use your own installation’s generated chapter and seminar identifiers for the two progress tables. Preserve them across updates. Never publish them.
3. Serve GET and POST at /api/progress. The route, input validator, conditional writes and browser script show the protocol. Reject another account, malformed input and stale revisions before replacing any saved data. A signed-out request returns 401. Never fall back to a shared guest account.
4. Serve the browser script after the other study scripts only when the endpoint works. Load the optional public resume player first to offer position sync. It calls `window.VeymontPositionChange(key)` after a real removal and `window.VeymontPositionChange(null, kind)` for a group clear. Use `audio`, `film` or no kind for all. Listen for `veymont:places` to refresh same-window controls after imports. Provide a sync-panel with sync-status, sync-login, sync-join, sync-enable, sync-now, sync-disable and sync-restore controls. Include a privacy notice and an explicit opt-in on every device. Keep the school usable without signing in.
5. From this example directory run `node --test tests/sync-client.mjs` for simulated browsers. The tests load the public resume script from the school root or, in the preservation kit, the parent of this directory. Keep the two standalone functions shared by `school/progress.mjs` and `public/sync.js` identical. The tests enforce that agreement. Also test account separation, concurrent devices and deletion against your own service with disposable accounts before enabling it.

## Optional diploma and Old Testament records

After enabling ordinary sync, turn on **Sync diploma and Old Testament progress** on each personal device. The authenticated owner must match the X-Veymont-Diplomas header on reads and writes. Devices without that option omit this part of the record. The server preserves it across ordinary updates. Browser and server use the same studentRecords validator.

Records include diploma pace, start date and assigned course identifiers for the current study day, completion marks, dates, best and last results, and up to 1,000 attempts with missed subject identifiers. Draft answers, diploma names, essays, messages and notes stay out of this protocol. A newer plan takes priority. Completed work and the best score survive a merge. With two offline attempts, the detailed history is the reliable count within its retention window. Local resets leave account copies in place.
