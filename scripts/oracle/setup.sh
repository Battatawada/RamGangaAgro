#!/bin/bash
set -euo pipefail
test "$(hostname -s)" = rgn-staging
test -x /opt/rgn/current/node
cd /home/ubuntu/rgn-upload
python3 -m py_compile controller.py receive.py
for name in rgn-publish rgn-unpack; do
  if ! id "$name" >/dev/null 2>&1; then
    shell=/usr/sbin/nologin
    if [ "$name" = rgn-publish ]; then shell=/bin/sh; fi
    useradd --system --no-create-home --home-dir "/var/lib/$name" --shell "$shell" "$name"
  fi
  test "$(id -Gn "$name")" = "$name"
done
install -d -m 755 /usr/local/lib/rgn /var/lib/rgn-publish /var/lib/rgn-publish/.ssh
install -m 644 /dev/null /var/lib/rgn-publish/.ssh/authorized_keys
install -m 755 controller.py receive.py /usr/local/lib/rgn/
cat > /etc/systemd/system/rgn-release.service <<'UNIT'
[Unit]
Description=Verify and install tested Ram Ganga Naturals master releases
After=network-online.target
[Service]
Type=oneshot
ExecStart=/usr/local/lib/rgn/controller.py
TimeoutStartSec=10min
PrivateTmp=true
ProtectHome=true
ProtectSystem=strict
ReadWritePaths=/var/lib/rgn-publish /opt/rgn
NoNewPrivileges=true
UMask=0022
UNIT
cat > /etc/systemd/system/rgn-release.timer <<'UNIT'
[Unit]
Description=Look for a new verified master release
[Timer]
OnActiveSec=10
OnUnitInactiveSec=130
AccuracySec=3s
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now rgn-release.timer
systemctl start rgn-release.service
systemctl is-active rgn-release.timer
