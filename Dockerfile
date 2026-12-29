# syntax=docker/dockerfile:1
# Dwa obrazy z jednego pliku. Baza danych jest osobno, bo dysk kontenera znika przy każdym restarcie.
# - strona (--target strona): lekka, bez modelu, więc na Azure budzi się szybko; o model pyta serwer z MODEL_URL
# - całość (domyślnie): strona z modelem Qwen3.5-4B; z poleceniem "node server/model.js" jest samym serwerem modelu
FROM node:24-bookworm-slim AS app
WORKDIR /app
COPY package.json package-lock.json ./
# Zostaje tylko wersja modelu na procesor; biblioteki dla kart graficznych ważą setki MB.
RUN npm ci --omit=dev --no-audit --no-fund && rm -rf node_modules/@node-llama-cpp/linux-x64-cuda* node_modules/@node-llama-cpp/linux-x64-vulkan node_modules/@node-llama-cpp/linux-arm* && npm cache clean --force
COPY . .
RUN npm run build

# Biblioteki przeglądarki są już w public/vendor, a model i baza testowa działają gdzie indziej.
FROM app AS lekka
RUN rm -rf node_modules/node-llama-cpp node_modules/@node-llama-cpp node_modules/pdfjs-dist node_modules/@napi-rs node_modules/jspdf node_modules/@electric-sql node_modules/@fontsource-variable

FROM node:24-bookworm-slim AS strona
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=lekka /app /app
USER node
EXPOSE 3000
CMD ["node", "server/index.js"]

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
