"""Build and recheck the local review archive. Run from anywhere after `npm run build`."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import zipfile

root = Path(__file__).resolve().parents[1]
os.chdir(root)
bundle = Path("NORTH-POLE-M4-review.zip")

# Only committed files can enter, so nothing ignored or half finished slips in.
assert not subprocess.check_output(["git", "status", "--porcelain"]), "Commit first"
tracked = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")
old = ("docs/m2/", "docs/m3/", "output/playwright/")
paths = sorted(
    p for p in tracked
    if p and (p.startswith("output/playwright/m4/") or not p.startswith(old))
)
assert not any(Path(p).name.startswith(".env") and p != ".env.example" for p in paths)
for need in ["docs/M4.md", "docs/m4/evaluation.json", "public/recorded.json",
             "output/playwright/m4/after/workshop.webm"]:
    assert need in paths, need

secrets = [os.environ["GROQ_API_KEY"].encode()] if os.getenv("GROQ_API_KEY") else []
if Path(".env.local").is_file():
    for line in Path(".env.local").read_text(encoding="utf-8-sig").splitlines():
        name, _, value = line.partition("=")
        if re.search("KEY|TOKEN|SECRET", name) and value.strip():
            secrets.append(value.strip().strip("'\"").encode())
assert secrets, "No configured key to search for"

def scan(data, where):
    if any(s in data for s in secrets) or re.search(rb"gsk_[A-Za-z0-9]{24,}", data):
        raise SystemExit(f"Secret material in {where}. Archive blocked.")

for p in paths:
    assert not Path(p).is_symlink()
    scan(Path(p).read_bytes(), p)
chunks = list(Path(".next/static").rglob("*.js"))
assert chunks, "Build first"
for p in chunks:
    data = p.read_bytes()
    scan(data, p)
    assert not any(m in data for m in (b"GROQ_API_KEY", b"api.groq.com"))
objects = subprocess.check_output(["git", "rev-list", "--objects", "--all"]).splitlines()
ids = b"".join(line.split()[0] + b"\n" for line in objects)
scan(subprocess.check_output(["git", "cat-file", "--batch"], input=ids), "Git history")
print(len(chunks), "browser chunks and", len(objects), "Git objects hold no key.")

with zipfile.ZipFile(bundle, "w", zipfile.ZIP_DEFLATED) as z:
    for p in paths:
        z.write(p)
with zipfile.ZipFile(bundle) as z:
    assert z.testzip() is None and z.namelist() == paths
    for p in paths:
        data = z.read(p)
        assert data == Path(p).read_bytes()
        if p.endswith(".json"):
            json.loads(data)
commit = subprocess.check_output(["git", "rev-parse", "HEAD"]).decode().strip()
print(len(paths), "files from commit", commit)
print(bundle, bundle.stat().st_size, "bytes, SHA256",
      hashlib.sha256(bundle.read_bytes()).hexdigest())
