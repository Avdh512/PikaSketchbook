# ---- React build ----
FROM node:24-alpine AS frontend
WORKDIR /build/app/frontend
COPY app/frontend/package.json app/frontend/package-lock.json ./
RUN npm ci
COPY app/frontend/ ./
RUN npm run build

# ---- Python + Gunicorn ----
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATA_DIR=/data \
    PORT=8000

WORKDIR /app

COPY app/requirements.txt ./app/requirements.txt
RUN pip install --no-cache-dir -r app/requirements.txt

COPY app/backend ./app/backend
COPY --from=frontend /build/app/frontend/dist ./app/frontend/dist

RUN mkdir -p /data/photos /data/.thumbnails
VOLUME ["/data"]

WORKDIR /app/app/backend
EXPOSE 8000

CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 2 --threads 4 --timeout 300 wsgi:app"]
