"""Prepare a cumulative, encrypted update from a published Sites Git revision."""
import argparse
import gzip
import hashlib
import io
import os
from pathlib import Path
import re
import subprocess
import tarfile

BASE = '95f077431fc524a03963204523d927a4f929b613'
ROOT = Path(__file__).resolve().parent


def git(repo, *args):
    return subprocess.check_output(['git', '-C', str(repo), '--no-replace-objects', *args])


def files(repo, commit):
    records = git(repo, 'ls-tree', '-rz', commit).split(b'\0')
    result = {}
    for record in records:
        if not record:
            continue
        header, path = record.split(b'\t', 1)
        mode, kind, oid = header.split()
        name = path.decode('utf-8')
        if mode != b'100644' or kind != b'blob':
            raise ValueError(f'New base required for special file or mode at {name!r}.')
        if (re.search(r'[\\:\x00-\x1f]', name) or
                any(bit.lower() in ('', '.', '..', '.git') for bit in name.split('/'))):
            raise ValueError(f'Unexpected path {name!r}.')
        if re.search(r'(^|/)(\.env(?!\.example$)(\.|$)|\.dev\.vars|.*\.(key|pem|sqlite|sqlite3|pfx|p12|db)$)', name, re.I):
            raise ValueError(f'Review possible private file {name!r}.')
        result[name] = oid.decode('ascii')
    return result


def build(repo, revision, destination):
    if not re.fullmatch('[0-9a-f]{40}', revision):
        raise ValueError('Use the complete 40-character deployed commit ID.')
    repo = repo.resolve()
    destination = destination.resolve()
    if any(parent == destination or parent in destination.parents for parent in (ROOT, repo)):
        raise ValueError('Prepare the update in a new directory outside both repositories.')
    if git(repo, 'rev-parse', '--verify', revision + '^{commit}').decode().strip() != revision:
        raise ValueError('Expected a commit, not a tag.')
    before, after = files(repo, BASE), files(repo, revision)
    if before.keys() - after.keys():
        raise ValueError('The release removes or renames base files. Create a new full backup.')
    changed = {name for name, oid in after.items() if before.get(name) != oid}
    if not changed:
        raise ValueError('This revision is identical to the base.')
    tree = git(repo, 'rev-parse', revision + '^{tree}').decode().strip()
    destination.mkdir(mode=0o700)
    archive = destination / 'update.gpg'
    encrypted = subprocess.Popen(
        ['gpg', '--no-options', '--no-symkey-cache', '--symmetric', '--s2k-count', '65011712',
         '--cipher-algo', 'AES256', '--compress-algo', 'none', '--output', str(archive)],
        stdin=subprocess.PIPE)
    try:
        manifest = []
        with encrypted.stdin as pipe, gzip.GzipFile(fileobj=pipe, mode='wb', mtime=0) as zipped, \
                tarfile.open(fileobj=zipped, mode='w|', format=tarfile.GNU_FORMAT) as tar:
            # Read only committed bytes. Ignore local environment files, build outputs and Git filters.
            process = subprocess.Popen(['git', '-C', str(repo), '--no-replace-objects',
                                        'cat-file', '--batch'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
            try:
                for name, oid in sorted(after.items()):
                    process.stdin.write(oid.encode('ascii') + b'\n')
                    process.stdin.flush()
                    obj, kind, size = process.stdout.readline().split()
                    if obj.decode() != oid or kind != b'blob':
                        raise ValueError(f'Unexpected object for {name!r}.')
                    body = process.stdout.read(int(size))
                    if len(body) != int(size) or process.stdout.read(1) != b'\n':
                        raise ValueError(f'Incomplete read at {name!r}.')
                    manifest.append(f'{hashlib.sha256(body).hexdigest()}  {name}\n')
                    if name in changed:
                        info = tarfile.TarInfo('veymont/' + name)
                        info.size = len(body)
                        tar.addfile(info, io.BytesIO(body))
                process.stdin.close()
                if process.wait():
                    raise ValueError('Git could not read the snapshot.')
            finally:
                if process.poll() is None:
                    process.kill()
                    process.wait()
        if encrypted.wait() or not archive.is_file():
            raise ValueError('GnuPG failed. Check that a local pinentry prompt is available.')
    except BaseException:
        if encrypted.poll() is None:
            encrypted.kill()
            encrypted.wait()
        archive.unlink(missing_ok=True)
        raise
    (destination / 'RESTORED.sha256').write_bytes(''.join(manifest).encode('utf-8'))
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    print(f'Source {revision}\nGit tree {tree}\n{len(after)} files, {len(changed)} changed since release 43')
    print(f'Update SHA-256  {digest}\nPrepared in {destination}. No files were published.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Sites source repository with release 43 and the new commit')
    parser.add_argument('commit', help='Verified deployed commit ID')
    parser.add_argument('output', type=Path, help='New directory outside both Git repositories')
    args = parser.parse_args()
    os.umask(0o077)
    try:
        build(args.source, args.commit, args.output)
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        raise SystemExit(str(exc))
