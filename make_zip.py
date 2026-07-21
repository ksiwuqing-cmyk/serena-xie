import os, zipfile

SRC = r"D:\小龙虾\2026-07-20-16-43-10\propfin-os-dist\propfin-os"
OUT = r"D:\小龙虾\2026-07-20-16-43-10\propfin-os.zip"

EXCLUDE_DIRS = {".git", "node_modules", ".next", "__pycache__", ".venv", "venv", "uploads", ".pytest_cache"}
EXCLUDE_EXT = {".pyc"}
EXCLUDE_FILES = {"*.db", ".DS_Store", "Thumbs.db", "desktop.ini"}

def excluded(path):
    parts = path.split(os.sep)
    if any(p in EXCLUDE_DIRS for p in parts):
        return True
    base = parts[-1]
    if base in EXCLUDE_FILES or base.endswith(".db"):
        return True
    if any(base == e or base.endswith(e) for e in EXCLUDE_EXT):
        return True
    return False

count = 0
size = 0
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk(SRC):
        # prune excluded dirs in-place so walk doesn't descend
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
        for f in files:
            full = os.path.join(root, f)
            rel = os.path.relpath(full, os.path.dirname(SRC))  # -> propfin-os/...
            if excluded(rel):
                continue
            z.write(full, rel)
            count += 1
            size += os.path.getsize(full)

print(f"ZIP created: {OUT}")
print(f"Entries: {count}, uncompressed bytes: {size:,}")
print(f"Size on disk: {os.path.getsize(OUT):,} bytes ({os.path.getsize(OUT)/1024/1024:.2f} MB)")
