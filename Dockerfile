FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 \
    libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 libxdamage1 \
    libatk-bridge2.0-0 libpango-1.0-0 libcairo2 libcups2 fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
# npm ci runs this project's postinstall hook.
COPY scripts/ensure-manifest.mjs ./scripts/ensure-manifest.mjs
RUN npm ci
RUN npx remotion browser ensure

COPY src ./src
COPY scripts ./scripts
COPY public ./public
COPY remotion.config.ts tsconfig.json eslint.config.mjs ./

EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--port=3000", "--no-open"]
