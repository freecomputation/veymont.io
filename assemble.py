"""Check a Veymont snapshot and optionally assemble the encrypted backup. No keys required."""
import argparse
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIGEST = "79611a8ab97cde60c53fcd220431302ccb6dd99211ddac74d7335fe8be94627f"
TOTAL = 188879224
COUNT = 53
UPDATE = "e657045d30aefff2fe4dfa5423a42f2898521b888f271feccbcb72faa3c04980"


def inspect_parts(output=None):
    rows = (ROOT / "SHA256SUMS").read_text("ascii").splitlines()
    if len(rows) != COUNT:
        raise ValueError("Incomplete list of parts. Obtain a clean copy of this release.")
    update = ROOT / "recovery" / "update.gpg"
    if update.is_symlink() or not update.is_file() or hashlib.sha256(update.read_bytes()).hexdigest() != UPDATE:
        raise ValueError("Missing or damaged update. Download a clean copy of this revision.")
    combined = hashlib.sha256()
    size = 0
    for n, row in enumerate(rows):
        expected, name = row.split()
        if name != f"recovery/veymont.part-{n:03d}":
            raise ValueError(f"Unexpected part name at index {n}")
        path = ROOT / name
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Missing regular file {name}")
        piece = path.read_bytes()
        if hashlib.sha256(piece).hexdigest() != expected:
            raise ValueError(f"Damaged part {name}. Download this version again.")
        combined.update(piece)
        size += len(piece)
        if output is not None:
            output.write(piece)
    if size != TOTAL or combined.hexdigest() != DIGEST:
        raise ValueError("Combined archive check failed.")
    print(f"Verified {COUNT} parts, {size:,} bytes.\nBase SHA-256    {DIGEST}\nUpdate SHA-256  {UPDATE}")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("output", type=Path, nargs="?", help="New .gpg file outside this repository. Omit to verify only.")
    file = cli.parse_args().output
    if file is None:
        inspect_parts()
        return
    file = file.resolve()
    if file.suffix != ".gpg" or ROOT in file.parents:
        cli.error("Choose a new .gpg path outside the checkout.")
    with file.open("xb") as out:
        try:
            inspect_parts(out)
            out.flush()
        except BaseException:
            file.unlink(missing_ok=True)
            raise
    print(f"Saved {file}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(str(error))
