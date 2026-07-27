FROM node:20-bookworm-slim

# FFmpeg (video engine) + Python/pip (for the free edge-tts voice tool)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*

# edge-tts: free Microsoft Edge TTS CLI, no API key needed
RUN pip3 install --no-cache-dir --break-system-packages edge-tts

WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
