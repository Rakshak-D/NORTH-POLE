"""Create and independently check a local review archive. Run from the project root."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import zipfile

root = Path(__file__).resolve().parents[1]
os.chdir(root)
bundle = Path("NORTH-POLE-M3-release.zip")
paths = [Path(x) for x in [
    ".gitignore","README.md","DESIGN.md","package.json","package-lock.json","tsconfig.json",
    "next.config.mjs","docs/M3.md","docs/credits.md","docs/transcript.md",
    "docs/Fraunces-LICENSE.txt","docs/Kalam-LICENSE.txt",
    "scripts/check-ui.mjs","output/playwright/stamp/live1440.json",
    "scripts/release.py","scripts/browser.mjs","scripts/audit.mjs","scripts/final.mjs","scripts/groq.mjs",
    "scripts/order.mjs","scripts/rehearse.mjs","scripts/stream.mjs","scripts/thumbnail.mjs",
    "public/cast.png","public/desk.png","public/grain.svg"
]]
for folder in ["app","lib","docs/m3","output/playwright/m3"]:
    paths.extend(p for p in Path(folder).rglob("*") if p.is_file()
                 and p.suffix in {".ts",".tsx",".css",".md",".txt",".json",".png",".webm"}
                 and p.name != "interrupted.png" and not p.name.startswith(("scene1-","scene2-","scene4-")))
paths=sorted(paths)
allowed=[p.as_posix() for p in paths]
assert len(set(allowed))==len(paths)
assert not any(part.startswith(".") or part=="node_modules" for p in paths if p.name!=".gitignore" for part in p.parts)
for size in (1440,390):
    for scene in ["letter","scene0-","scene3-","verdict"]:
        assert f"output/playwright/m3/{scene}{size}.png" in allowed
assert "output/playwright/m3/workshop.webm" in allowed
cover=Path("docs/m3/thumbnail.png").read_bytes()
assert len(cover)<5000000 and int.from_bytes(cover[16:20],"big")*2==int.from_bytes(cover[20:24],"big")*3
for item in ["stream.json","groq.json","concurrent.json","audit.txt","tests.txt","browser.txt","build.txt"]:
    assert "docs/m3/"+item in allowed

needles = [b"M3_CANARY_" + b"SERVER_ONLY"]
if Path(".env.local").is_file():
    for line in Path(".env.local").read_text(encoding="utf-8-sig").splitlines():
        name,_,value=line.partition("=")
        if name.strip()=="GROQ_API_KEY" and value.strip():
            needles.append(value.strip().strip("'\"").encode())
if os.getenv("GROQ_API_KEY"):
    needles.append(os.environ["GROQ_API_KEY"].encode())
def scan(data):
    if any(value in data for value in needles) or re.search(rb"gsk_[A-Za-z0-9]{24,}",data):
        raise RuntimeError("Sensitive material found; archive blocked")
for p in paths:
    assert p.resolve().is_relative_to(root) and not p.is_symlink()
    scan(p.read_bytes())
chunks=list(Path(".next/static").rglob("*.js"))
assert chunks
for p in chunks:
    data=p.read_bytes()
    scan(data)
    assert not any(marker in data for marker in (b"GROQ_API_KEY",b"api.groq.com",b"127.0.0.1:11434"))
for p in Path(".cache").glob("m3*.log"):
    scan(p.read_bytes())
objects = subprocess.check_output(["git","rev-list","--objects","--all"]).splitlines()
ids=b"".join(line.split()[0]+b"\n" for line in objects)
scan(subprocess.check_output(["git","cat-file","--batch"],input=ids))
for p in Path("output/playwright/m3").iterdir():
    if p.is_file(): scan(p.read_bytes())
print(len(chunks),"browser chunks checked.",len(objects),"Git objects checked. No secret pattern or configured key found.")
with zipfile.ZipFile(bundle,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p in paths:
        z.write(p,p.as_posix(),compress_type=zipfile.ZIP_STORED if p.suffix in {".png",".webm"} else zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(bundle) as z:
    assert z.testzip() is None and z.namelist()==allowed
    for p in paths:
        data=z.read(p.as_posix())
        assert data==p.read_bytes()
        scan(data)
        if p.suffix==".json":
            json.loads(data)
print(len(paths),"files verified byte for byte.",bundle.stat().st_size,"bytes.")
print("SHA256",hashlib.sha256(bundle.read_bytes()).hexdigest())
