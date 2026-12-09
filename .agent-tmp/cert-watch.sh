#!/usr/bin/env bash
export HTTPS_PROXY=http://127.0.0.1:7897 HTTP_PROXY=http://127.0.0.1:7897
LOG="/d/#2AGENT/blog-src/.agent-tmp/cert-watch.log"
mkdir -p "$(dirname "$LOG")"
echo "start $(date)" >> "$LOG"
for i in $(seq 1 60); do
  R=$(gh api repos/chorus7/blog/pages 2>/dev/null)
  S=$(echo "$R" | python -c "import sys,json;d=json.load(sys.stdin);print((d.get('https_certificate') or {}).get('state'))" 2>/dev/null)
  echo "$(date '+%H:%M:%S') iter=$i state=$S" >> "$LOG"
  if [ "$S" = "approved" ]; then
    gh api -X PUT repos/chorus7/blog/pages -F https_enforced=true >/dev/null 2>&1
    curl -s --noproxy '*' --resolve oio.xyz.ci:443:185.199.108.153 --max-time 15 -o /dev/null -w "HTTPS %{http_code}\n" https://oio.xyz.ci/ >> "$LOG" 2>&1
    echo "APPROVED $(date)" >> "$LOG"
    break
  fi
  sleep 300
done
