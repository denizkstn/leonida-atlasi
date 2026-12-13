#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if curl -fsS http://127.0.0.1:8096/ 2>/dev/null | grep -q 'Leonida Atlası'; then
    open http://127.0.0.1:8096/
    exit
fi
php -S 127.0.0.1:8096 -t public &
server=$!
trap 'kill "$server" 2>/dev/null' EXIT
sleep 1
if kill -0 "$server" 2>/dev/null; then
    open http://127.0.0.1:8096/
    wait "$server"
fi
