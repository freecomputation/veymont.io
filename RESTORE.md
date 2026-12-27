> **Historical encrypted release 46 only.** Use the [public preservation edition](README.md) to reproduce Veymont without a key. This page documents the earlier private handoff.

# Restoring Veymont

Start in a clean, extracted source directory containing `package.json`, `school/` and `public/`. Extract the base first and then apply the update from the same GitHub revision as described in [README.md](README.md). Keep the original backup unchanged. Run `python3 veymont-backup/verify_restore.py restored/veymont` from the parent directory before installing or building. An unexpected, missing or changed file fails the check. Work on a private test host until you have checked the site. **You can bring back the public lessons without recovering accounts.** A clean installation starts with no prior students, private writing or uploaded files.

## 1. Verify the school offline

Use Python 3.9 or newer. The project pins Node.js 22 and requires at least 22.16. The offline rehearsal also passed on Node.js 24.24.0. The first command reconstructs the reference indexes that Git omits. Run it before starting a fresh copy.

```sh
set -e
python3 scripts/index-delivery.py
node scripts/prepare-school.mjs
node --test tests/free-study.mjs tests/canon.mjs tests/journal.mjs \
  tests/notebook-transfer.mjs tests/reading-room.mjs tests/progress.mjs \
  tests/open-school.mjs tests/discovery.mjs tests/guided.mjs \
  tests/study-record.mjs tests/daily.mjs tests/psalms.mjs
```

Stop if a command fails. The curriculum checks cover all 1,189 chapters and 31,102 verses. The optional `python3 scripts/source-archives.py restore` verifies and unpacks the six original research collections when the parts listed in `data-sources/SOURCE-ARCHIVES.json` are available. The normal build uses the processed sources. Some recordings and scans still depend on their external providers.

## 2. Run a private preview

For a quick check after step 1, the public school can run locally before installing dependencies. Start this command from the extracted project directory.

```sh
node scripts/school-dev.mjs --host 127.0.0.1 --port 3000
```

Open [the school](http://127.0.0.1:3000/), [Bible](http://127.0.0.1:3000/bible) and [Guided Study](http://127.0.0.1:3000/guided). The research archive and account functions require the full installation. Stop the server with Ctrl+C before continuing.

### Full development environment

Install pnpm 10.23.0. The locked install needs access to the dependency registry or a populated cache. Run the following on a new machine or in an isolated workspace with no production credentials.

```sh
pnpm install --frozen-lockfile
pnpm exec wrangler d1 migrations apply SCHOOL_DB --env local --local
pnpm dev
```

Open [localhost](http://localhost:3000). Try the Bible, Guided Study, a chapter assignment and a notebook export and import with sample entries. Press Ctrl+C to stop the server. The preview uses local storage for the archive and accounts. Some territory-dependent material is unavailable without trusted region information.

## 3. Build and test the full Worker

Use the original Sites project only with authorized access. For a replacement, provision an isolated Worker project and place its own project ID in `.openai/hosting.json`. Keep the logical bindings `"d1": "SCHOOL_DB"` and `"r2": "RESEARCH_FILES"`. Copying an identifier does not transfer control of a project. Review the original staging identifiers and routes in `wrangler.jsonc` before using a replacement account. Do not deploy to inherited staging routes.

```sh
set -e
pnpm build
pnpm exec opennextjs-cloudflare build --skipNextBuild
pnpm exec wrangler deploy --dry-run --outdir .sites-runtime/worker-bundle
node scripts/stage-sites.mjs
pnpm release:verify
```

The dry run creates a local bundle. Staging replaces `dist/`. The packaged Worker and restoration tests use disposable fixtures. They cannot confirm recovery of live student data. See `docs/OPERATIONS.md` and `docs/OPEN-SCHOOL.md` for the release procedures.

## 4. Restore data and access privately

- **New school.** Provision an empty D1 database bound as `SCHOOL_DB` and an R2 bucket bound as `RESEARCH_FILES`. Apply the migrations in `drizzle/` in numeric order once through the host's migration system. The separate legacy PostgreSQL migrations under `db/` are unnecessary for native school accounts.
- **Existing school.** Use a matching, separately protected D1 backup and R2 objects with keys, metadata and checksums. Restore into isolated resources first. Check migration history before applying pending migrations. Verify record counts, foreign keys and attachment checksums. Retain the previous state for rollback.
- **Staff access.** Restore the original `VEYMONT_STAFF_MFA_KEY` from protected storage for existing encrypted staff factors. A new deployment with an empty database needs a fresh random 32-byte secret encoded as 64 hexadecimal characters. Follow the one-time owner grant procedure in `docs/OPERATIONS.md` for an authorized, verified account. Remove the consumed grant. Test staff enrollment and recovery before opening access. Store secrets only in the host's secret manager. Review `VEYMONT_REVIEW_OWNER_EMAIL` and `VEYMONT_DONATION_URL` before re-enabling any corresponding integration.
- **Readers.** Notebook, daily study and reading progress are kept in each reader's browser. Ask readers to export them before changing domains or clearing storage. The separate Scripture Desk at `study.veymont.io` has its own records and deployment. See `docs/OPEN-SCHOOL.md` for the standalone Worker.

## 5. Switch over only after testing

Publish the staged package privately through Sites. On a replacement platform, use a compatible Worker runtime with Node compatibility, `dist/server/index.js` as the entry point, `dist/client` as `ASSETS`, and the Worker first on all requests. Keep server files and the source tree off the static web root. Preserve the access rules in `public/research/RIGHTS-AUDIT.md`. Disable the legacy identity bridge outside the trusted Sites gateway.

Check `/api/health`, `/api/health/readiness` and `/api/health/rights`. Read a chapter, play a track where permitted, sign in with a test account and confirm another user cannot access its writing. Verify the public domain, HTTPS, links and redirects. Only then move DNS or attach the authorized domain. If using a different domain, review hardcoded origins, canonical links and cross-origin rules first.

Keep domain registration, DNS access, hosting access, private data backups and recovery credentials available to an authorized successor through a separate secure process. A source snapshot alone grants none of these. Refresh the backup after releases and rehearse recovery on a clean machine.
