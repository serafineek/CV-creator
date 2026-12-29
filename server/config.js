// Ustawienia ze zmiennych środowiskowych. Poza localhostem brak ważnego ustawienia zatrzymuje start.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch {} // plik .env jest opcjonalny

const e = process.env, port = +e.PORT || 3000;
const url = new URL(e.PUBLIC_URL || `http://localhost:${port}`);
const local = ['localhost', '127.0.0.1'].includes(url.hostname);
const modelPath = e.MODEL_PATH || fileURLToPath(new URL('../models/Qwen3.5-4B-Q4_0.gguf', import.meta.url));
export const conf = {
  port, local, host: e.HOST || (local ? '127.0.0.1' : '0.0.0.0'), origin: url.origin, https: url.protocol === 'https:',
  trustProxy: e.TRUST_PROXY === '1',
  databaseUrl: e.DATABASE_URL || '', dataDir: e.DATA_DIR || fileURLToPath(new URL('../data', import.meta.url)),
  smtp: e.SMTP_URL || '', acs: e.ACS_CONNECTION_STRING || '', mailFrom: e.MAIL_FROM || '', mailPerHour: +e.MAIL_PER_HOUR || 60,
  operator: { name: e.OPERATOR_NAME || '', address: e.OPERATOR_ADDRESS || '', email: e.OPERATOR_EMAIL || '' }, hosting: e.HOSTING || '', admin: (e.ADMIN_EMAIL || e.OPERATOR_EMAIL || '').trim().toLowerCase(),
  modelPath, modelUrl: e.MODEL_URL || '', modelOn: e.MODEL !== 'off' && (!!e.MODEL_URL || existsSync(modelPath)), modelThreads: +e.MODEL_THREADS || 0, modelGpu: e.MODEL_GPU === 'auto', modelIdle: (+e.MODEL_IDLE_MIN || 10) * 60000,
  matchPerDay: +e.MATCH_PER_DAY || 10, matchQueue: +e.MATCH_QUEUE || 8, cvsPerUser: +e.CVS_PER_USER || 20
};
export function problems() {
  if (local) return [];
  return [!conf.https && 'PUBLIC_URL musi zaczynać się od https://', !conf.databaseUrl && 'Brakuje DATABASE_URL (baza PostgreSQL)', !conf.smtp && !conf.acs && 'Brakuje SMTP_URL albo ACS_CONNECTION_STRING (wysyłka e-maili)', !conf.mailFrom && 'Brakuje MAIL_FROM (adres nadawcy)',
    (!conf.operator.name || !conf.operator.address || !conf.operator.email) && 'Brakuje OPERATOR_NAME, OPERATOR_ADDRESS lub OPERATOR_EMAIL (dane administratora do polityki prywatności)'].filter(Boolean);
}
