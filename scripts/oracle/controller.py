#!/usr/bin/python3 -I
"""Root-owned systemd timer. No GitHub token, inbound webhook or long-lived CI key."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time
from urllib.request import Request, urlopen

repo = 'https://api.github.com/repos/Battatawada/RamGangaAgro/'
base = Path('/var/lib/rgn-publish')
auth = base / '.ssh/authorized_keys'
root = Path('/opt/rgn')
workflow = 416515039
repo_id = 1455772882

def get(path):
    with urlopen(Request(repo + path, headers={'User-Agent':'rgn-release'}), timeout=12) as r:
        return json.load(r)

def require(ok):
    if not ok:
        raise RuntimeError('Release verification failed')

def current(sha):
    require(get('git/ref/heads/master')['object']['sha'] == sha)

def point(name, target):
    tmp = root / (name + '.new')
    tmp.unlink(missing_ok=True)
    tmp.symlink_to(target)
    os.replace(tmp, root / name)

def healthy(sha):
    for _ in range(12):
        try:
            for path in ['/oracle-revision.txt', '/book', '/hi', '/account']:
                req = Request('http://127.0.0.1:3320' + path, headers={
                    'Host':'rgagro.me','X-Forwarded-Proto':'https','CF-Connecting-IP':'192.0.2.1'})
                with urlopen(req, timeout=10) as r:
                    data = r.read()
                    require(r.status == 200 and len(data) > 30)
                    if path.endswith('.txt'):
                        require(data.strip() == sha.encode())
                    if path == '/book':
                        # The public shop must work with bookings or live PayU and keep tests private.
                        require(b'Raktshali' in data and b'booking-page' in data
                                and b'booking-support' in data and b'PayU test' not in data)
                    if path == '/account':
                        require('no-store' in str(r.headers.get_all('Cache-Control')))
            return True
        except Exception:
            time.sleep(2)
    return False

def deploy(upload, sha, checksum):
    require(shutil.disk_usage(root).free > 3 * 1024**3)
    previous = (root/'current').resolve(strict=True)
    release = Path(tempfile.mkdtemp(prefix='ci-', dir=root))
    switched = False
    try:
        # Validate an isolated copy. Extract as a user without app secrets or sudo.
        with tempfile.TemporaryFile() as archive:
            with os.fdopen(os.open(upload, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), 'rb') as f:
                shutil.copyfileobj(f, archive)
            archive.seek(0)
            require(hashlib.file_digest(archive, 'sha256').hexdigest() == checksum)
            archive.seek(0)
            shutil.chown(release, 'rgn-unpack')
            subprocess.run(['runuser','-u','rgn-unpack','--','tar','--no-same-owner','--no-same-permissions','-xzf','-','-C',release], stdin=archive,check=True,timeout=65)
        subprocess.run(['chown','-Rh','root:root',release],check=True)
        subprocess.run(['chmod','-R','a+rX,go-w',release],check=True)
        require(all((release / p).is_file() for p in ['node','server.js','public/oracle-revision.txt']))
        require(not (release/'.next').is_symlink() and not (release/'.next/cache').exists() and not (release/'.next/cache').is_symlink())
        require(not (release/'.ready').exists() and not (release/'.ready').is_symlink())
        cache = release/'.next/cache'
        cache.mkdir(mode=0o750)
        shutil.chown(cache,'rgn','rgn')
        (release/'.ready').touch()
        current(sha)
        point('current',release)
        switched = True
        subprocess.run(['systemctl','restart','rgn'],check=True)
        require(healthy(sha))
        point('previous',previous)
    except BaseException:
        if switched:
            point('current',previous)
            subprocess.run(['systemctl','restart','rgn'],check=True)
        shutil.rmtree(release)
        raise
    print('Released',sha,flush=True)
    for old in root.glob('ci-*'):
        if old not in (previous,release) and old.is_dir() and not old.is_symlink() and (old/'.ready').is_file():
            shutil.rmtree(old)

def run():
    auth.write_text('')
    runs = get(f'actions/workflows/{workflow}/runs?event=push&branch=master&per_page=1')['workflow_runs']
    if not runs or runs[0]['status'] != 'in_progress':
        return
    r = runs[0]
    sha, rid, attempt = r['head_sha'], r['id'], r['run_attempt']
    require(r['workflow_id'] == workflow and r['event']=='push' and r['head_branch']=='master'
            and r['head_repository']['id']==repo_id and r['repository']['id']==repo_id
            and re.fullmatch('[a-f0-9]{40}',sha))
    name = f'{int(rid)}-{int(attempt)}'
    directory = base / name
    if directory.exists():
        return
    entries = get(f'actions/runs/{rid}/artifacts')['artifacts']
    pattern = f'oracle-{attempt}-' + r'([A-Za-z0-9_-]{68})-([a-f0-9]{64})'
    matches = [m for a in entries if not a['expired'] and (m := re.fullmatch(pattern,a['name']))]
    if not matches:
        return
    require(len(matches)==1)
    jobs=get(f'actions/runs/{rid}/attempts/{attempt}/jobs')['jobs']
    require(any(j['name']=='check' and j['conclusion']=='success' for j in jobs))
    current(sha)
    key, digest = matches[0].groups()
    key = key.replace('-','+').replace('_','/')
    directory.mkdir(mode=0o700)
    shutil.chown(directory,'rgn-publish')
    try:
        expiry=time.strftime('%Y%m%d%H%M%SZ',time.gmtime(time.time()+300))
        auth.write_text(f'restrict,expiry-time="{expiry}",command="/usr/local/lib/rgn/receive.py {name} {digest}" ssh-ed25519 {key}\n')
        print('Awaiting',sha,flush=True)
        for _ in range(240):
            if (directory/'ready').is_file():
                break
            time.sleep(1)
        auth.write_text('')
        require((directory/'ready').is_file())
        require(get(f'actions/runs/{rid}')['status']=='in_progress')
        deploy(directory/'ready',sha,digest)
        (directory/'success').touch()
    except BaseException:
        (directory/'failure').touch()
        raise
    finally:
        auth.write_text('')
        for file in ['incoming','ready']:
            (directory/file).unlink(missing_ok=True)

if __name__ == '__main__':
    run()
