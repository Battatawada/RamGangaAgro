#!/bin/bash
set -euo pipefail
cd "$RUNNER_TEMP"
trap 'rm -f deploy' EXIT
echo '129.203.29.139 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPEgYMaJRDjXIJzX9xGcfi648tdZoB/x1QNOCRfL4oe/' > oracle-host
ssh_opts=(-i deploy -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=oracle-host -o ConnectTimeout=10 -o ServerAliveInterval=20)
# Oracle checks GitHub independently. Retry authentication while the short-lived key propagates.
for attempt in {1..20}; do
  status=0
  ssh "${ssh_opts[@]}" rgn-publish@129.203.29.139 <release.tgz 2>upload.log || status=$?
  if [ "$status" = 0 ]; then
    curl -fsS --retry 3 "https://rgagro.me/oracle-revision.txt?run=$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT" | grep -Fx "$GITHUB_SHA"
    exit 0
  fi
  if ! grep -q 'Permission denied (publickey' upload.log; then cat upload.log; exit 1; fi
  sleep 12
done
cat upload.log
exit 1
