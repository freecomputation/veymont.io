> **Historical encrypted release 46 only.** Use the [public preservation edition](README.md) to reproduce Veymont without a key. This page documents the earlier private handoff.

# Refresh the Veymont recovery copy

Start with an authorized local copy of the Sites Git repository and a separate clone of this GitHub repository. Obtain the full commit ID from a successful Sites deployment. Keep the recovery key in private storage. The code below runs locally with Python 3.9+, Git and GnuPG 2.

## Prepare the next release

1. Check that the Sites clone includes the original release 43 and the intended release. Review all changes, including file names, for private data. Check that no live credentials, database exports or private uploads entered the source.
2. From the GitHub clone, run the following with your paths and the deployed commit. Use the existing recovery key when GnuPG prompts. Never put it on the command line.

```sh
python3 prepare_update.py ../sites-source DEPLOYED_COMMIT ../candidate
```

The tool reads committed Git objects, encrypts every changed file relative to release 43, and writes a complete checksum list to a new directory outside the repositories. It leaves the checked-out source unchanged and performs no network requests. It stops if the release cannot be represented safely as a file overlay, including deletion of any base file. In that case prepare and test a new full base archive.

## Verify before publishing

- In a private working copy of this backup, replace `recovery/update.gpg` and `RESTORED.sha256` with the candidate files. Set `UPDATE` in `assemble.py` to the new update digest. Keep the original 53 parts and their checksums.
- Follow [the recovery steps](README.md#if-you-are-taking-over) from a clean directory. Use the original recovery key to decrypt both files. Verify the extracted tree before generating indexes or installing dependencies. Compare it with the source commit independently. Then run the [offline tests and preview](RESTORE.md).
- Update the public `source/` selection only after checking the diff. Review new paths, licenses and distribution limits. Keep the full server-side lesson data, imported research files, private configuration and original hosting identifiers inside the encrypted archive. Keep live secrets and account backups outside both archives and Git.
- Record the new release number, source commit, Git tree, file counts, update size and digest, date and actual test results in the README. Commit the reviewed files together and preserve the previous commits. Never force-push over an unreviewed revision.
- Check out the published GitHub commit in a separate directory. Repeat the checks with the downloaded files. Update the private handoff sheet with the exact GitHub revision, Sites source commit and both encrypted file digests. Keep a second offline copy of the backup and store the sheet separately.

This procedure refreshes the source snapshot only. The domain, the hosting account and private data require separate continuity arrangements. See [the recovery guide](RESTORE.md#4-restore-data-and-access-privately).
