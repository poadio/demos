# Image du front : compilée une fois, configurée au démarrage.
#
# Front seul (son bun.lock à côté) :
#   docker build -t mon-app .
# Front d'un projet à plusieurs fronts (apps/<nom>, bun.lock à la racine) :
# contexte = racine du projet, APP = dossier du front
#   docker build -f apps/web/Dockerfile --build-arg APP=apps/web -t web .
#
#   docker run -p 8080:3000 -e POAD_URL=https://... -e POAD_ANON_KEY=... mon-app
# Le serveur Nitro lit les variables PUBLIC_* et POAD_* à chaque requête et
# les passe au navigateur, avec les variables publiques du projet poad pour son
# application (poad.app du package.json, ou -e POAD_APP=…) : rien n'est compilé.

FROM node:22-alpine AS build
COPY --from=oven/bun:1.4.4-alpine /usr/local/bin/bun /usr/local/bin/bun
ARG APP=.
WORKDIR /src
ENV NUXT_TELEMETRY_DISABLED=1
COPY . .
WORKDIR /src/${APP}
RUN test -f package.json || { echo "APP=${APP}: no package.json there (build context = project root, APP = folder of the front-end)"; exit 1; }
RUN bun install --frozen-lockfile
RUN bun run build
# Sortie node-server de Nitro : autonome (ses dépendances dans .output/server/node_modules)
RUN cp -a .output /out

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /out ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
