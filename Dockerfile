FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Before any app code, so that a change to the app doesn't download the timetable again.
FROM base AS timetable
COPY scripts ./scripts
RUN node scripts/build-timetable.ts /data

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS dev
COPY --from=timetable /data /data
COPY . .
ENV HOSTNAME=0.0.0.0 PORT=3000 DATA_DIR=/data
CMD ["npm", "run", "dev"]

FROM deps AS build
COPY . .
RUN npm run build

FROM base AS production
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 DATA_DIR=/data
COPY --from=timetable /data /data
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# The running app builds the next timetable with it.
COPY scripts ./scripts
USER node
EXPOSE 3000
CMD ["node", "server.js"]
