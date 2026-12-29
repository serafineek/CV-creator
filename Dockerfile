# syntax=docker/dockerfile:1
# Jeden obraz: strona, serwer kont i model Qwen3.5-4B. Baza danych jest osobno, bo dysk kontenera znika przy każdym restarcie.
FROM node:24-bookworm-slim AS app
WORKDIR /app
COPY package.json package-lock.json ./
# Zostaje tylko wersja modelu na procesor; biblioteki dla kart graficznych ważą setki MB.
RUN npm ci --omit=dev --no-audit --no-fund && rm -rf node_modules/@node-llama-cpp/linux-x64-cuda* node_modules/@node-llama-cpp/linux-x64-vulkan node_modules/@node-llama-cpp/linux-arm* && npm cache clean --force
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 MODEL_PATH=/models/Qwen3.5-4B-Q4_0.gguf DATA_DIR=/data
RUN mkdir /models /data && chown node:node /data
# Model jest w osobnej, pierwszej warstwie, więc przy zmianie kodu nie trzeba go wysyłać ponownie.
ADD --checksum=sha256:298fcb5fe7a77ccc79745ae24751560c5ac56874caff4bb39b1f2055bd72b8bb --chmod=644 https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_0.gguf /models/
WORKDIR /app
COPY --from=app /app /app
USER node
EXPOSE 3000
CMD ["node", "server/index.js"]
