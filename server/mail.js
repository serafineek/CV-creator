// Wysyłka e-maili: SMTP albo Azure Communication Services. Na localhoście bez ustawień list trafia do okna serwera.
import { conf } from './config.js';

let send, hour = 0, count = 0;
async function sender() {
  if (conf.acs) {
    const { EmailClient } = await import('@azure/communication-email'); const c = new EmailClient(conf.acs);
    return async m => { const p = await c.beginSend({ senderAddress: conf.mailFrom, recipients: { to: [{ address: m.to }] }, content: { subject: m.subject, plainText: m.text } }); const r = await p.pollUntilDone(); if (r.status !== 'Succeeded') throw new Error('status ' + r.status); };
  }
  if (conf.smtp) { const { default: nm } = await import('nodemailer'); const t = nm.createTransport(conf.smtp); return m => t.sendMail({ from: conf.mailFrom, ...m }); }
  return async m => console.log(`\n--- E-mail (tylko podgląd, nic nie wysłano) ---\nDo: ${m.to}\nTemat: ${m.subject}\n\n${m.text}\n---\n`);
}
export function setSender(f) { send = f; }
const SIGN = '\n\nKreator CV\n' + conf.origin;
const LETTERS = {
  verify: link => ['Potwierdź adres e-mail', `Dzień dobry,\n\nżeby aktywować konto w Kreatorze CV, otwórz ten link:\n${link}\n\nLink działa 24 godziny. Jeśli to nie Ty zakładasz konto, zignoruj tę wiadomość. Niepotwierdzone konto usuniemy po 7 dniach.`],
  exists: () => ['Masz już konto', `Dzień dobry,\n\nktoś próbował założyć konto w Kreatorze CV na ten adres, ale konto już istnieje.\n\nZaloguj się: ${conf.origin}/konto#logowanie\nNie pamiętasz hasła? ${conf.origin}/konto#haslo\n\nJeśli to nie Ty, nic nie musisz robić.`],
  reset: link => ['Ustaw nowe hasło', `Dzień dobry,\n\nżeby ustawić nowe hasło, otwórz ten link:\n${link}\n\nLink działa godzinę. Jeśli nie prosisz o zmianę hasła, zignoruj tę wiadomość. Obecne hasło nadal działa.`],
  changed: () => ['Hasło zostało zmienione', `Dzień dobry,\n\nhasło do Twojego konta zostało zmienione. Na innych urządzeniach trzeba zalogować się ponownie.\n\nJeśli to nie Ty, od razu ustaw nowe hasło: ${conf.origin}/konto#haslo`]
};
// Zwraca false, gdy list nie wyszedł. Adres odbiorcy nie trafia do dziennika.
export async function mail(kind, to, link) {
  const now = Math.floor(Date.now() / 36e5); if (now !== hour) { hour = now; count = 0; }
  if (++count > conf.mailPerHour) { console.error('E-mail: przekroczono limit na godzinę'); return false; }
  const [subject, text] = LETTERS[kind](link);
  try { send ??= await sender(); await send({ to, subject, text: text + SIGN }); return true; } catch (e) { console.error('E-mail:', kind, e?.code || e?.name || 'błąd'); return false; }
}
