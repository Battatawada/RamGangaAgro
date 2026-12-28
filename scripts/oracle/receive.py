#!/usr/bin/python3 -I
"""Forced command for a single upload. No remote command, path or metadata is trusted."""
import hashlib
import os
from pathlib import Path
import sys
import time

directory = Path('/var/lib/rgn-publish') / sys.argv[1]
digest = hashlib.sha256()
with (directory / 'incoming').open('xb') as out:
    while block := sys.stdin.buffer.read(256 * 1024):
        if out.tell() + len(block) > 300 * 1024 * 1024:
            sys.exit("Release too large")
        digest.update(block)
        out.write(block)
if digest.hexdigest() != sys.argv[2]:
    sys.exit("Invalid upload")
os.rename(directory / 'incoming', directory / 'ready')
for _ in range(165):
    if (directory / 'success').exists():
        print("Oracle health checks passed")
        sys.exit(0)
    if (directory / 'failure').exists():
        sys.exit("Deployment failed. Check the Oracle deployment journal.")
    time.sleep(1)
sys.exit("No confirmation from Oracle")
