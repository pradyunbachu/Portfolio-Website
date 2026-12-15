FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 LOGURU_LEVEL=WARNING HOME=/home/guide
RUN useradd -m -u 1000 guide && apt-get update && apt-get install -y --no-install-recommends libsndfile1 libgomp1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY server.py portfolio.json ./voice/
USER guide
EXPOSE 7860
CMD ["python", "-m", "uvicorn", "voice.server:app", "--host", "0.0.0.0", "--port", "7860", "--log-level", "warning"]
