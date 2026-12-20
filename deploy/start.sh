#!/bin/sh
set -eu
PORT=${PORT:-10000}
export PORT
case "$PORT" in
  ''|*[!0-9]*) echo 'Invalid PORT' >&2; exit 1 ;;
esac
[ "$PORT" -ge 1024 ] && [ "$PORT" -le 65535 ] || { echo 'Invalid PORT' >&2; exit 1; }
envsubst '${PORT}' < /app/nginx.conf.template > /tmp/oslab-nginx.conf
nginx -t -c /tmp/oslab-nginx.conf
/app/oslab-server &
exec nginx -c /tmp/oslab-nginx.conf -g 'daemon off;'
