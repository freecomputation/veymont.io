"""Verify the pristine Veymont source immediately after extracting both archives."""
import argparse
import hashlib
import os
from pathlib import Path
import re
import stat

MANIFEST = Path(__file__).resolve().with_name("RESTORED.sha256")


def read_manifest():
    if MANIFEST.is_symlink() or not MANIFEST.is_file():
        raise ValueError("Expected a regular RESTORED.sha256 beside this script.")
    expected = {}
    for number, line in enumerate(MANIFEST.read_text("utf-8").splitlines(), 1):
        match = re.fullmatch(r"([0-9a-fA-F]{64}) [ *]([^\\:\x00-\x1f]+)", line)
        if not match:
            raise ValueError(f"Invalid manifest entry on line {number}.")
        digest, name = match.groups()
        if name in expected or any(x in ("", ".", "..") for x in name.split("/")):
            raise ValueError(f"Unsafe or duplicate manifest path on line {number}.")
        expected[name] = digest.lower()
    if not expected:
        raise ValueError("The manifest is empty.")
    return expected


def verify(root):
    if root.is_symlink() or not root.is_dir():
        raise ValueError("Provide the extracted source directory directly.")
    expected = read_manifest()
    count = len(expected)
    folders = {p for name in expected for p in Path(name).parents}
    pending = [root]
    while pending:
        with os.scandir(pending.pop()) as entries:
            for entry in entries:
                path = Path(entry.path)
                relative = path.relative_to(root)
                name = relative.as_posix()
                mode = entry.stat(follow_symlinks=False).st_mode
                if stat.S_ISDIR(mode) and relative in folders:
                    pending.append(path)
                elif stat.S_ISREG(mode) and name in expected:
                    digest = hashlib.sha256()
                    with path.open("rb") as stream:
                        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                            digest.update(chunk)
                    if digest.hexdigest() != expected.pop(name):
                        raise ValueError(f"Content mismatch at {name!r}.")
                else:
                    raise ValueError(f"Unexpected file, directory or link at {name!r}.")
    if expected:
        raise ValueError(f"Missing {len(expected)} files, including {min(expected)!r}.")
    print(f"Verified {count:,} restored files against RESTORED.sha256.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Extracted veymont directory before any build or install")
    try:
        verify(parser.parse_args().directory)
    except (OSError, ValueError) as exc:
        raise SystemExit(str(exc))
