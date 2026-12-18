#!/bin/sh
set -eu
usage=$(df -P / | awk 'NR == 2 {gsub(/%/,"",$5); print $5}')
case "$usage" in ''|*[!0-9]*) exit 1;; esac
if [ "$usage" -ge 90 ]; then
  logger -t astrology-storage -p user.crit "Root filesystem at $usage% capacity"
elif [ "$usage" -ge 80 ]; then
  logger -t astrology-storage -p user.warning "Root filesystem at $usage% capacity"
fi
echo "Root filesystem at $usage% capacity"
