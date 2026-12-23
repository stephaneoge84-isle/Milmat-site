# Image MILMAT OS. Aucun secret n'est copié : ils sont fournis au démarrage.
FROM node:22-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS dependances
COPY package.json package-lock.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate

# Outils de mise à jour de la base, à lancer avec le compte propriétaire.
FROM dependances AS migration
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

FROM dependances AS construction
COPY . .
# Valeurs jetables, propres à la construction : les vraies sont lues au démarrage.
RUN BETTER_AUTH_URL=http://localhost:3000 BETTER_AUTH_SECRET="$(head -c 32 /dev/urandom | base64)" npm run build

FROM base AS application
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=construction --chown=node:node /app/.next/standalone ./
COPY --from=construction --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
