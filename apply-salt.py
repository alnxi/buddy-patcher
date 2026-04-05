#!/usr/bin/env python3
"""Replace current salt with the new one in Claude Code binary."""
import os, tempfile

BINARY = "/home/fat/.local/share/claude/versions/2.1.92"
OLD_SALT = b"T6TYQ37vgoFlMWf"
NEW_SALT = b"utaN5invp0jALwA"

assert len(OLD_SALT) == len(NEW_SALT) == 15

with open(BINARY, "rb") as f:
    data = f.read()

count = data.count(OLD_SALT)
print(f"Found {count} occurrences of old salt")
data = data.replace(OLD_SALT, NEW_SALT)
print(f"Replaced with: {NEW_SALT.decode()}")

fd, tmp = tempfile.mkstemp(dir=os.path.dirname(BINARY))
with os.fdopen(fd, "wb") as f:
    f.write(data)
os.chmod(tmp, os.stat(BINARY).st_mode)
os.rename(tmp, BINARY)
print("Done!")
