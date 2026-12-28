#!/bin/sh
# Lancé par l'entrypoint de l'image nginx avant le démarrage du serveur :
# écrit env.json à partir des variables du conteneur. Seules passent les
# variables PUBLIC_* et POAD_URL, POAD_ANON_KEY, POAD_MAIL_URL, POAD_APP (même règle que
# scripts/env.mjs) ; les autres ne sont jamais servies au navigateur.
set -eu
out="${ENV_JSON_PATH:-/usr/share/nginx/html/env.json}"

# Nom d'application (variables publiques par application, /env/v1?app=) :
# -e POAD_APP=…, sinon poad.app du package.json, relevé au build de l'image
if [ -z "${POAD_APP:-}" ] && [ -s /etc/poad-app ]; then
  POAD_APP="$(cat /etc/poad-app)"
  export POAD_APP
fi

awk '
# Échappement JSON caractère par caractère : gsub traite les « \\ » de
# remplacement différemment selon les awk (busybox, gawk, mawk)
function esc(v,   i, c, o) {
  o = ""
  for (i = 1; i <= length(v); i++) {
    c = substr(v, i, 1)
    if (c == "\\") o = o "\\\\"
    else if (c == "\"") o = o "\\\""
    else if (c == "\n") o = o "\\n"
    else if (c == "\r") o = o "\\r"
    else if (c == "\t") o = o "\\t"
    else o = o c
  }
  return o
}
BEGIN {
  n = 0
  printf "{"
  for (k in ENVIRON) {
    if (k ~ /^PUBLIC_[A-Za-z0-9_]+$/ || k == "POAD_URL" || k == "POAD_ANON_KEY" || k == "POAD_MAIL_URL" || k == "POAD_APP") {
      printf "%s\n  \"%s\": \"%s\"", (n++ ? "," : ""), k, esc(ENVIRON[k])
    }
  }
  printf "%s}\n", (n ? "\n" : "")
}' > "$out"

echo "env.json : $(grep -o '"[A-Z0-9_]*":' "$out" | tr -d '":' | tr '\n' ' ')"
if ! grep -q '"POAD_URL"' "$out" || ! grep -q '"POAD_ANON_KEY"' "$out"; then
  echo "attention : POAD_URL ou POAD_ANON_KEY manquant, l'application affichera sa page de configuration" >&2
fi
