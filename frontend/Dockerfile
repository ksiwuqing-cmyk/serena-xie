# PropFin OS — Frontend (Next.js) image
# Multi-stage. NEXT_PUBLIC_API_URL is baked at BUILD time (client-side fetch
# target). It must point at the host-mapped backend URL the *browser* will use
# (http://localhost:8000), NOT the docker service name.
FROM node:20-alpine AS builder
WORKDIR /app

# Install deps first for better layer caching.
COPY package.json package-lock.json* ./
RUN npm install

COPY . .
ARG NEXT_PUBLIC_API_URL=http://localhost:8000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build

# --- Runtime stage (standalone output) ---
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# .next/standalone contains the minimal server + node_modules needed to run.
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
# (no public/ dir in this project; add the COPY above if you add one)

EXPOSE 3000
CMD ["node", "server.js"]
