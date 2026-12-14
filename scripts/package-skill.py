#!/usr/bin/env python3
"""Build reproducible cross-platform and ChatGPT artifacts without changing source."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--out", type=Path, required=True, help="artifact output directory")
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
source = root / "skills" / "taste-engine"
subprocess.run(["node", str(root / "scripts/check-version.mjs")], check=True)
version = json.loads((root / "package.json").read_text())["version"]
args.out.mkdir(parents=True, exist_ok=True)
stem = f"taste-engine-v{version}"
manifest = sorted(
    p for p in source.rglob("*")
    if p.is_file() and not p.is_symlink()
    and (p.name == "SKILL.md" or p.relative_to(source).parts[0] in ("agents", "assets", "data", "references", "scripts"))
)
if not (source / "SKILL.md").is_file() or not manifest:
    raise SystemExit("Missing skill sources")

def portable(text):
    _, front, body = re.split(r"^---\s*$", text, maxsplit=2, flags=re.M)
    description = re.search(r"^description:[^\n]*(?:\n[ \t][^\n]*)*", front, flags=re.M)[0]
    description = description.replace("and a Stop-hook linter", "and a local lint pass")
    return ("---\nname: taste-engine\n" + description + "\n---\n" + body).encode("utf-8")

def package(name, chatgpt=False):
    output = args.out / name
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in manifest:
            rel = p.relative_to(source)
            info = zipfile.ZipInfo("taste-engine/" + rel.as_posix(), (2020, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            info.create_system = 3
            payload = portable(p.read_text(encoding="utf-8")) if chatgpt and rel.as_posix() == "SKILL.md" else p.read_bytes()
            z.writestr(info, payload, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    print(output)

package(stem + ".zip")
package(stem + "-chatgpt.skill", chatgpt=True)
