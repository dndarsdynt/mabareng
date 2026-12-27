FROM node:20-slim

WORKDIR /app

COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node packages/shared/package.json ./packages/shared/
COPY --chown=node:node apps/server/package.json ./apps/server/
COPY --chown=node:node apps/web/package.json ./apps/web/

RUN chown node:node /app
USER node

RUN npm ci

COPY --chown=node:node packages/shared ./packages/shared
COPY --chown=node:node apps/server ./apps/server

RUN npm run build --workspace=@party/shared && npm run build --workspace=@party/server

ENV NODE_ENV=production
ENV PORT=7860
EXPOSE 7860

CMD ["npm", "run", "start", "--workspace=@party/server"]
