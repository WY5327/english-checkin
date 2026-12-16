FROM python:3.12-slim-bookworm

WORKDIR /app
COPY requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt \
    && useradd --uid 10001 --create-home wordmark \
    && install -d -o wordmark -g wordmark /var/lib/wordmark-ai

COPY wordmark_ai.py text-only.patch.yml ./
ENV WORDMARK_AI_DATA=/var/lib/wordmark-ai \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

USER wordmark
EXPOSE 8791
CMD ["gunicorn", "--bind", "0.0.0.0:8791", "--workers", "1", "--threads", "4", "--timeout", "65", "wordmark_ai:application"]
