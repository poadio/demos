# Image du front : compilée une fois, configurée au démarrage.
#
# Front seul (son bun.lock à côté) :
#   docker build -t mon-app .
# Front d'un projet à plusieurs fronts (apps/<nom>, bun.lock à la racine) :
# contexte = racine du projet, APP = dossier du front
#   docker build -f apps/admin/Dockerfile --build-arg APP=apps/admin -t admin .
#
#   docker run -p 8080:80 -e POAD_URL=https://... -e POAD_ANON_KEY=... -e PUBLIC_APP_ENV=prod mon-app
# Les variables PUBLIC_* et POAD_* deviennent /env.json, lu par l'application au
# chargement, qui y ajoute les variables publiques du projet poad pour son
# application (poad.app du package.json, relevé au build, ou -e POAD_APP=…).
# Journaux : une ligne JSON au format commun de poad par requête et par ligne
# du navigateur, sur la sortie du conteneur (voir README, « Journaux »).

FROM node:22-alpine AS build
# bun installe les dépendances et lance les scripts ; Node exécute Angular
COPY --from=oven/bun:1.4.4-alpine /usr/local/bin/bun /usr/local/bin/bun
ARG APP=.
WORKDIR /src
# Tout le contexte (filtré par Dockerfile.dockerignore) : dans un espace de
# travail, le bun.lock et les package.json des autres fronts sont à la racine
COPY . .
WORKDIR /src/${APP}
RUN test -f package.json || { echo "APP=${APP}: no package.json there (build context = project root, APP = folder of the front-end)"; exit 1; }
RUN bun install --frozen-lockfile
RUN bun run build
# Nom d'application (poad.app, sinon le nom du paquet) : ses variables publiques
# à lui (/env/v1?app=) et le service de ses journaux
RUN node --input-type=module -e "const m = await import('./scripts/env.mjs'); process.stdout.write(m.appName(process.cwd(), {}))" > /poad-app \
 && mkdir -p /out /docker && cp -a dist/starter/browser/. /out/ && cp docker/nginx.conf docker/40-env-json.sh docker/logs.js /docker/

FROM nginx:1.27-alpine
# Depuis l'étape de build : docker/ est dans le dossier du front, quel que soit le contexte
COPY --from=build /docker/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /docker/logs.js /etc/nginx/poad/logs.js
COPY --from=build --chmod=755 /docker/40-env-json.sh /docker-entrypoint.d/40-env-json.sh
COPY --from=build /out /usr/share/nginx/html
COPY --from=build /poad-app /etc/poad-app
# conf.d/default.conf de l'image n'est plus lu (nginx.conf complet) : retiré pour ne pas tromper
RUN rm -f /etc/nginx/conf.d/default.conf
EXPOSE 80
