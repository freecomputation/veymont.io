> **Historical encrypted release 46 only.** Use the [public preservation edition](README.md) to reproduce Veymont without a key. This page documents the earlier private handoff.

# Veymont · Recovery copy

[Open the school](https://veymont.io) · [Browse application code](source/) · [Restoration guide](RESTORE.md)

This repository preserves **Veymont, An Open School of Scripture**, as published on December 26, 2026. An authorized successor can use it to rebuild the school even if the original host is unavailable. Updating this repository does not publish to the live site.

| Snapshot | Value |
| --- | --- |
| Sites release | 46 |
| Original commit | `96c7be2666ee88f000a1a920fe81a11fa3bd1ffc` |
| Git tree of the restored source | `c2b3ae42f04220b21387cb8e07acb74b11716f69` |
| Complete snapshot | 1,748 files, including all 66 courses, 1,189 chapter studies, research inputs, media, migrations, dependency lockfile and tests |
| Encrypted base | 53 parts, 188,879,224 bytes |
| SHA-256 of joined base | `79611a8ab97cde60c53fcd220431302ccb6dd99211ddac74d7335fe8be94627f` |
| Encrypted update | `recovery/update.gpg`, 461,830 bytes |
| SHA-256 of update | `d9e3b182fc42bd4d15d290b7b7ceb6adee3c26757d8fe93e1534444a6439e51e` |

## If you are taking over

Obtain the **Veymont recovery key** from the owner's private handoff records. Anyone can verify this backup. Only someone with the key can restore the full release. The [444 readable files](source/) provide the application code for inspection. The [complete archive](recovery/) also includes server-side lesson data, original assets and [material with regional distribution limits](source/public/research/RIGHTS-AUDIT.md). Keep the decrypted copy private.

Use a trusted computer with Git, Python 3.9 or newer, GnuPG 2 and tar. Allow at least 3 GB for extraction and additional space for a full build. If the key sheet specifies a GitHub commit, check out that exact revision. Work in a fresh directory.

```sh
git clone https://github.com/freecomputation/veymont.io.git veymont-backup
cd veymont-backup
python3 assemble.py ../veymont.tar.gz.gpg
```

Compare both SHA-256 values with the private key sheet. The base holds release 43. The update brings it directly to release 46. Both files use the same key. **Stop if they differ.** The assembly program does not need the key. Enter the key only at the GnuPG prompt. Never paste it into an issue or commit.

```sh
cd ..
set -e
mkdir -m 700 restored
gpg --output restored/veymont.tar.gz --decrypt veymont.tar.gz.gpg
gpg --output restored/update.tar.gz --decrypt veymont-backup/recovery/update.gpg
tar -xzf restored/veymont.tar.gz -C restored
tar -xzf restored/update.tar.gz -C restored
python3 veymont-backup/verify_restore.py restored/veymont
```

The last command checks the exact file list and SHA-256 digest of every restored file. Run it before any build or install. Continue with the [restoration guide](RESTORE.md) in `restored/veymont/`. If Python is unavailable, join the files in numerical order with `cat recovery/veymont.part-* > ../veymont.tar.gz.gpg` from the repository root and check both SHA-256 values separately. Each payload uses standard GnuPG symmetric encryption and a gzip-compressed tar archive.

## What this preserves

The archive contains a complete copy of the tracked files for this release. It excludes repository history, runtime secrets, live account records, R2 uploads, browser notebooks, external media services, DNS and hosting access. An empty installation can run the public school. Restoring existing accounts and uploads requires separate private backups. See [the handoff checklist](RESTORE.md#4-restore-data-and-access-privately).

**Recovery rehearsal.** All files matched the original source byte for byte. Six research collections were unpacked with checksum verification. The restored school generated 11,441 reference assets and passed 92 offline tests. Nine local routes returned HTTP 200. Testing covered the public school without a production database, external services or a full production deployment.

**Maintenance.** This is a dated snapshot. [Prepare the next backup](MAINTENANCE.md) using the local update tool. After each release, record the deployed commit, review public files for sensitive data, refresh the encrypted copy and repeat the recovery checks. Preserve working revisions and the matching keys. Keep an offline copy of the repository and store the key separately.

The original [license](https://github.com/freecomputation/veymont.io/blob/63144cf3198e0264b2957c153b67407f72995fe9/LICENSE) and third-party terms continue to apply. Public visibility grants no additional license.
