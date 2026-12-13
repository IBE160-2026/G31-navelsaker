# Nettversjonen på Render (AD-12, story 6.2). Bare Render bruker denne fila. Lokal kjøring og
# testene trenger ikke Docker (AD-11).

# Steg 1: bygg frontend/dist med Node 26. tsc -b typesjekker også testene, som leser testdata/.
FROM node:26-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY testdata /app/testdata
COPY frontend/ ./
RUN npm run build

# Steg 2: backend med Python 3.14 fra uv-imaget, uten utviklingsavhengigheter.
FROM ghcr.io/astral-sh/uv:python3.14-bookworm-slim
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never
WORKDIR /app/backend
COPY backend/pyproject.toml backend/uv.lock backend/.python-version ./
RUN uv sync --frozen --no-dev --no-install-project
COPY backend/src ./src
RUN uv sync --frozen --no-dev
# Repoet ligger i /app, så standardstiene i config.py peker hit. render.yaml setter likevel
# RBE_FIXTURE_PATH og RBE_DATABASE_URL til de samme stiene (AD-12).
COPY testdata /app/testdata
COPY --from=frontend /app/frontend/dist /app/frontend/dist
ENV PATH="/app/backend/.venv/bin:$PATH"
# Render oppgir porten i PORT (standard 10000). Bare Renders proxy når containeren, så appen
# stoler på X-Forwarded-Proto derfra og ser https, ikke http (R4 i gjennomgangen av 6.2).
CMD ["sh", "-c", "exec fastapi run src/rbe/main.py --host 0.0.0.0 --port ${PORT:-10000} --proxy-headers --forwarded-allow-ips='*'"]
