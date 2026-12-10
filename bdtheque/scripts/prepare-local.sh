#!/usr/bin/env bash
# Données de test du projet LOCAL après « poad db reset » (seed.sql déjà appliqué) :
#   1. limite de connexions par mot de passe relevée (30 par fenêtre par défaut : trop peu pour un test de charge)
#   2. 50 utilisateurs (admin@ + lecteur001..049@) et ~10 000 exemplaires, par l'API publique
#   3. rôle ADMIN pour admin@bdtheque.test
#   4. 2 000 couvertures dans le bucket couvertures
# Base locale uniquement (postgres:postgres sur le port de poad/config.toml) ; ne jamais viser un projet hébergé.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT=$(awk '/^\[db\]/{f=1;next} f&&/^port/{print $3; exit}' poad/config.toml)
DB="postgres://postgres:postgres@localhost:$PORT/postgres"
psql "$DB" -qAtc "update auth.instances set config = config || '{\"rate_limit_sign_in\": 5000}'::jsonb"
sleep 2
node --env-file=.env.local scripts/seed-users.mjs 50 200
psql "$DB" -qAtc "insert into public.profil (utilisateur_id, role_id) select id, 1 from public.users where email = 'admin@bdtheque.test' on conflict do nothing"
node --env-file=.env.local scripts/seed-storage.mjs
psql "$DB" -qAtc "analyze"
