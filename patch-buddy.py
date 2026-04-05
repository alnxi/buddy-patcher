#!/usr/bin/env python3
"""Patch Claude Code binary to boost legendary stat floor from 50 to 61.
This makes 'other' stats range 61-100 instead of 50-89, allowing all 3 target stats to hit 100."""

import shutil
import os
import tempfile

BINARY = "/home/fat/.local/share/claude/versions/2.1.92"
BACKUP = BINARY + ".statpatch-bak"

# Make a backup from the anybuddy backup (unpatched by us)
if not os.path.exists(BACKUP):
    shutil.copy2(BINARY, BACKUP)
    print(f"Backup saved to {BACKUP}")

with open(BINARY, "rb") as f:
    data = f.read()

# Patch: Change legendary floor from 50 to 61
old = b"legendary:50"
new = b"legendary:61"
count = data.count(old)
print(f"Found {count} occurrences of '{old.decode()}'")
if count == 0:
    # Maybe already patched
    already = data.count(new)
    print(f"Already patched? Found {already} occurrences of '{new.decode()}'")
    if already == 2:
        print("Already patched!")
        exit(0)
assert count == 2, f"Expected 2 occurrences, found {count}"
data = data.replace(old, new)

print("Patched legendary floor: 50 -> 61")

# Write to temp file then rename (atomic, avoids "text file busy")
dir_name = os.path.dirname(BINARY)
fd, tmp_path = tempfile.mkstemp(dir=dir_name)
with os.fdopen(fd, "wb") as f:
    f.write(data)

# Copy permissions
st = os.stat(BINARY)
os.chmod(tmp_path, st.st_mode)

# Atomic rename
os.rename(tmp_path, BINARY)
print(f"Binary patched successfully!")
