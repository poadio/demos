# Image du front : compilée une fois, configurée au démarrage.
#
# Front seul (son bun.lock à côté) :
#   docker build -t mon-app .
# Front d'un projet à plusieurs fronts (apps/<nom>, bun.lock à la racine) :
# contexte = racine du projet, APP = dossier du front
#   docker build -f apps/web/Dockerfile --build-arg APP=apps/web -t web .
#
#   docker run -p 8080:3000 -e POAD_URL=https://... -e POAD_ANON_KEY=... mon-app
# Le serveur Next.js lit les variables PUBLIC_* et POAD_* à chaque requête et
# les passe au navigateur, avec les variables publiques du projet poad pour
# son application (poad.app du package.json, ou -e POAD_APP=…) : rien n'est
# compilé dans l'image (pas de NEXT_PUBLIC_* au build).

FROM node:22-alpine AS build
# bun installe les dépendances ; Node exécute Next.js
COPY --from=oven/bun:1.4.4-alpine /usr/local/bin/bun /usr/local/bin/bun
ARG APP=.
WORKDIR /src
ENV NEXT_TELEMETRY_DISABLED=1
# Tout le contexte (filtré par Dockerfile.dockerignore) : dans un espace de
# travail, le bun.lock et les package.json des autres fronts sont à la racine
COPY . .
WORKDIR /src/${APP}
RUN test -f package.json || { echo "APP=${APP}: no package.json there (build context = project root, APP = folder of the front-end)"; exit 1; }
RUN bun install --frozen-lockfile
RUN bun run build
# Serveur autonome à la même place quelle que soit la disposition : Next.js le
# range sous le chemin du front par rapport à la racine qu'il a retenue
RUN mkdir -p /out && cd .next/standalone \
 && if [ -f "./${APP}/server.js" ]; then dir="${APP}"; elif [ -f ./server.js ]; then dir=.; else echo "server.js not found in .next/standalone"; exit 1; fi \
 && cp -a . /out/ && echo "$dir" > /out/.app-dir \
 && mkdir -p "/out/$dir/.next" && cp -a /src/${APP}/.next/static "/out/$dir/.next/static" \
 && { [ ! -d /src/${APP}/public ] || cp -a /src/${APP}/public "/out/$dir/"; }

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
CMD ["sh", "-c", "exec node \"$(cat /app/.app-dir)/server.js\""]
