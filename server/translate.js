// Tłumaczenie przez Azure Translator, tylko dla zalogowanych. Klucz zostaje na serwerze, treść nie jest zapisywana ani logowana.
import { need, user } from './auth.js';
import { body, fail, limit } from './http.js';
const LANGS = ['pl', 'en', 'de', 'uk', 'fr', 'es', 'it', 'nl', 'cs'], MAX_TEXTS = 400, MAX_CHARS = 20000;
const key = () => process.env.AZURE_TRANSLATOR_KEY;

export const info = async req => ({ service: key() && await user(req) ? 'Microsoft Azure' : null });
export async function run(req) {
  const me = await need(req); if (!key()) fail(503, 'off');
  limit('tr ' + me.id, 30, 60 * 24);
  const { from, to, texts } = await body(req);
  if (!LANGS.includes(from) || !LANGS.includes(to) || from === to || !Array.isArray(texts) || !texts.length || !texts.every(t => typeof t === 'string')) fail(400, 'bad');
  if (texts.length > MAX_TEXTS || texts.join('').length > MAX_CHARS) fail(413, 'long');
  const base = process.env.AZURE_TRANSLATOR_ENDPOINT || 'https://api-eur.cognitive.microsofttranslator.com', headers = { 'Content-Type': 'application/json', 'Ocp-Apim-Subscription-Key': key() };
  if (process.env.AZURE_TRANSLATOR_REGION) headers['Ocp-Apim-Subscription-Region'] = process.env.AZURE_TRANSLATOR_REGION;
  let out;
  try {
    const r = await fetch(`${base}/translate?api-version=3.0&from=${from}&to=${to}`, { method: 'POST', headers, body: JSON.stringify(texts.map(Text => ({ Text }))), signal: AbortSignal.timeout(20000) });
    if (!r.ok) { console.error('Azure Translator: HTTP', r.status); fail(502, [403, 429].includes(r.status) ? 'limit' : 'service'); }
    out = (await r.json()).map(x => x.translations[0].text);
  } catch (e) { if (e.status) throw e; console.error('Azure Translator:', e.name); fail(502, 'service'); }
  return out.length === texts.length ? { texts: out } : fail(502, 'service');
}
