"""Retain and restore exact upstream research inputs without duplicate loose Git files."""
import argparse, gzip, hashlib, json, os, shutil, tarfile
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'data-sources'
groups = {
    'morphology': ['oshb', 'tr', 'morphology-provenance.json', 'OSHB-LICENSE.md', 'greek-readme.md'],
    'atlas': ['atlas-ancient.jsonl', 'atlas-modern.jsonl', 'atlas-sources.jsonl', 'natural-earth-land.geojson', 'ATLAS-LICENSE.txt', 'ATLAS-METHOD.md'],
    'entities': ['theographic'],
    'facsimiles': ['facsimiles'],
    'library': ['gutenberg', 'gutenberg-catalog.csv', 'library-acquired.json', 'library-acquisition-errors.json'],
    'audio': ['kjv-audio-metadata.json'],
}

def stream_digest(stream):
    checksum = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b''):
        checksum.update(chunk)
    return checksum.hexdigest()

def digest(path):
    with path.open('rb') as stream:
        return stream_digest(stream)

def durable_write(path, data):
    temporary = path.with_name(path.name + '.tmp')
    with temporary.open('wb') as output:
        output.write(data)
        output.flush()
        os.fsync(output.fileno())
    temporary.replace(path)

def split_archive(archive):
    # The source host limits individual Git objects; reassembly preserves exact bytes.
    parts = []
    for old in root.glob(archive.name + '.part-*'):
        old.unlink()
    with archive.open('rb') as data:
        while chunk := data.read(8_000_000):
            part = root / (archive.name + '.part-' + str(len(parts)+1).zfill(3))
            durable_write(part, chunk)
            parts.append({'file': part.name, 'bytes': len(chunk), 'sha256': digest(part)})
    return parts

def pack():
    records = []
    for name, inputs in groups.items():
        files = sorted(file for value in inputs for file in ((root/value).rglob('*') if (root/value).is_dir() else [root/value]) if file.is_file())
        archive = root / (name + '.tar.gz')
        temporary = archive.with_name(archive.name + '.tmp')
        with temporary.open('wb') as target, gzip.GzipFile(fileobj=target, mode='wb', mtime=0, compresslevel=9) as zipped, tarfile.open(fileobj=zipped, mode='w|') as output:
            for file in files:
                if file.is_symlink():
                    raise ValueError('Source symlinks are not accepted')
                info = output.gettarinfo(str(file), arcname=str(file.relative_to(root)))
                info.uid = info.gid = info.mtime = 0
                info.uname = info.gname = ''
                with file.open('rb') as data:
                    output.addfile(info, data)
        with temporary.open('rb') as complete:
            os.fsync(complete.fileno())
        temporary.replace(archive)
        with tarfile.open(archive, 'r:gz') as check:
            for member in check:
                stream = check.extractfile(member)
                if stream is None or stream_digest(stream) != digest(root/member.name):
                    raise ValueError('Archive verification failed: ' + member.name)
        records.append({'file': archive.name, 'sha256': digest(archive), 'bytes': archive.stat().st_size, 'files': len(files), 'inputs': inputs, 'parts': split_archive(archive)})
        print(json.dumps(records[-1]), flush=True)
    durable_write(root/'SOURCE-ARCHIVES.json', (json.dumps({'schema': 'veymont.source-archives/2', 'date': '2026-09-14', 'archives': records}, indent=2)+'\n').encode())

def restore():
    records = json.loads((root/'SOURCE-ARCHIVES.json').read_text())['archives']
    for record in records:
        archive = root / record['file']
        if 'parts' in record:
            temporary = archive.with_name(archive.name + '.tmp')
            with temporary.open('wb') as assembled:
                for part in record['parts']:
                    path = root / part['file']
                    if digest(path) != part['sha256']:
                        raise ValueError('Source part checksum mismatch: ' + path.name)
                    with path.open('rb') as data:
                        shutil.copyfileobj(data, assembled)
                assembled.flush()
                os.fsync(assembled.fileno())
            temporary.replace(archive)
        if digest(archive) != record['sha256']:
            raise ValueError('Archive checksum mismatch: ' + archive.name)
        with tarfile.open(archive, 'r:gz') as source:
            for member in source:
                target = (root/member.name).resolve()
                if not target.is_relative_to(root.resolve()) or not member.isfile():
                    raise ValueError('Unexpected archive member: ' + member.name)
                target.parent.mkdir(parents=True, exist_ok=True)
                with source.extractfile(member) as data, target.open('wb') as output:
                    shutil.copyfileobj(data, output)
        print('Restored ' + record['file'], flush=True)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['pack', 'restore'])
    args = parser.parse_args()
    pack() if args.action == 'pack' else restore()
