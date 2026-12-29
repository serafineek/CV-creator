// Logowanie, rejestracja, linki z e-maili i ustawienia konta.
{
const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let mailTo = '';
async function api(method, path, body) {
  try { const r = await fetch(path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }), data = await r.json().catch(() => ({})); return { ok: r.ok, data, error: r.ok ? '' : data.error || 'server' }; }
  catch { return { ok: false, data: {}, error: 'net' }; }
}
const ERR = { email: 'Sprawdź adres e-mail.', password: 'Hasło musi mieć co najmniej 10 znaków i być inne niż adres e-mail.', consent: 'Zaznacz obie zgody, żeby założyć konto.', wrong: 'Nieprawidłowy e-mail lub hasło.', mail: 'Nie udało się wysłać e-maila. Spróbuj ponownie za kilka minut.', link: 'Ten link wygasł albo został już użyty. Poproś o nowy.', net: 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.' };
const say = (text, bad) => { $('msg').hidden = !text; $('msg').textContent = text || ''; $('msg').className = 'msg' + (bad ? ' bad' : ''); };
const why = r => say(r.error === 'limit' ? `Za dużo prób. Spróbuj ponownie za ${r.data.minutes} min.` : ERR[r.error] || 'Coś poszło nie tak po naszej stronie. Spróbuj ponownie.', true);
const field = (name, label, type, auto, hint = '') => `<label>${label}${type === 'password' ? `<span class="pass"><input name="${name}" type="password" autocomplete="${auto}" required${auto === 'new-password' ? ' minlength="10" maxlength="200"' : ''}><button type="button" class="quiet" data-eye aria-pressed="false">Pokaż</button></span>` : `<input name="${name}" type="${type}" autocomplete="${auto}" required>`}${hint && `<small>${hint}</small>`}</label>`;
const EMAIL = () => field('email', 'Adres e-mail', 'email', 'username').replace(' required', ` value="${esc(mailTo)}" required`), NEW = 'Co najmniej 10 znaków, na przykład kilka słów.';
const html = (title, body, kind = '') => { $('title').textContent = title; $('view').innerHTML = body; $('gate').className = kind; document.title = title + ' | Kreator CV'; };
const tabs = on => `<nav class="seg" aria-label="Konto"><a href="#logowanie"${on === 'in' ? ' aria-current="page"' : ''}>Zaloguj się</a><a href="#rejestracja"${on === 'up' ? ' aria-current="page"' : ''}>Załóż konto</a></nav>`;
$('view').addEventListener('click', e => { const b = e.target.closest('[data-eye]'); if (!b) return; const i = b.previousElementSibling, on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Ukryj' : 'Pokaż'; b.setAttribute('aria-pressed', on); i.focus(); });
// Wspólna obsługa formularzy: blokada przycisku, komunikat i odpowiedź.
function form(id, send, done) {
  $(id).addEventListener('submit', async e => {
    e.preventDefault(); const b = e.submitter?.matches('[type=button]') ? null : e.submitter || e.target.querySelector('button:not([type=button])'); if (!b) return; if (b.disabled) return; b.disabled = true; const was = b.textContent; b.textContent = 'Chwilę…'; say('');
    const f = Object.fromEntries(new FormData(e.target)), r = await send(f); b.disabled = false; b.textContent = was;
    if (r.ok) done(r, f, e.target); else if (r.error === 'unverified') { mailTo = f.email; sent('Ten adres nie jest jeszcze potwierdzony.'); } else why(r);
  });
}
const go = hash => { if (location.hash === hash) view(); else location.hash = hash; };

function login() {
  html('Witaj ponownie', `${tabs('in')}<form id="f">${EMAIL()}${field('password', 'Hasło', 'password', 'current-password')}<button class="main">Zaloguj się</button></form><p class="links"><a href="#haslo">Nie pamiętam hasła</a></p>`);
  form('f', f => api('POST', '/api/auth/login', f), () => { location.href = '/kreator'; });
}
function register() {
  html('Załóż darmowe konto', `${tabs('up')}<p>Otworzysz swoje CV na każdym urządzeniu i sprawdzisz je pod konkretną ofertę.</p><form id="f">${EMAIL()}${field('password', 'Hasło', 'password', 'new-password', NEW)}
    <label class="check"><input type="checkbox" name="terms" required><span>Mam co najmniej 16 lat i akceptuję <a href="/regulamin" target="_blank">regulamin</a>.</span></label>
    <label class="check"><input type="checkbox" name="data" required><span>Zgadzam się na przechowywanie i przetwarzanie na serwerze danych z mojego CV, także zdjęcia, żeby zapisywać je na koncie i porównywać z ofertami pracy. Zgodę wycofam w każdej chwili, usuwając konto.</span></label>
    <button class="main">Załóż konto</button><small>Szczegóły są w <a href="/prywatnosc" target="_blank">polityce prywatności</a>.</small></form>`);
  form('f', f => api('POST', '/api/auth/register', { email: f.email, password: f.password, terms: f.terms === 'on', data: f.data === 'on' }), (r, f) => { mailTo = f.email; sent('', r.data.link); });
}
function sent(note = '', link = '') {
  // Na własnym komputerze bez poczty serwer oddaje link od razu, żeby dało się przejść dalej jednym kliknięciem.
  if (link) { html('Potwierdź konto', `<p>To tryb testowy na tym komputerze: poczta nie jest ustawiona, więc e-mail nie przyjdzie. Na prawdziwej stronie ten przycisk będzie w wiadomości.</p><a class="btn main" href="${esc(link)}">Potwierdź konto</a>`); $('title').focus(); return; }
  html('Sprawdź skrzynkę', `<p>${note ? note + ' Otwórz link, który wysłaliśmy przy rejestracji, albo wyślij nowy.' : `Wysłaliśmy link na adres <b>${esc(mailTo)}</b>. Otwórz go, żeby potwierdzić konto. Link działa 24 godziny.`}</p><small>Nic nie przyszło? Zajrzyj do spamu albo wyślij wiadomość ponownie.</small><form id="f"><button>Wyślij ponownie</button></form><p class="links"><a href="#logowanie">Przejdź do logowania</a></p>`);
  form('f', () => api('POST', '/api/auth/resend', { email: mailTo }), r => r.data.link ? sent('', r.data.link) : say('Wysłano ponownie. Działa tylko najnowszy link.')); $('title').focus();
}
function forgot() {
  html('Nowe hasło', `<p>Podaj adres e-mail. Wyślemy link do ustawienia nowego hasła.</p><form id="f">${EMAIL()}<button class="main">Wyślij link</button></form><p class="links"><a href="#logowanie">Wróć do logowania</a></p>`);
  form('f', f => api('POST', '/api/auth/forgot', f), (r, f, el) => { el.hidden = true; say('Jeśli na ten adres jest konto, za chwilę przyjdzie link. Działa godzinę.'); });
}
function reset(token) {
  html('Ustaw nowe hasło', `<form id="f">${field('password', 'Nowe hasło', 'password', 'new-password', NEW)}<button class="main">Zapisz hasło</button></form><p class="links"><a href="#haslo">Poproś o nowy link</a></p>`);
  form('f', f => api('POST', '/api/auth/reset', { token, password: f.password }), r => { mailTo = r.data.email; history.replaceState(null, '', '#logowanie'); login(); say('Hasło zmienione. Zaloguj się nowym hasłem.'); });
}
async function verify(token) {
  html('Potwierdzam adres…', ''); const r = await api('POST', '/api/auth/verify', { token }); history.replaceState(null, '', '#logowanie'); login();
  if (r.ok) { mailTo = r.data.email; login(); say('Adres potwierdzony. Możesz się zalogować.'); } else if (r.error === 'link') say('Ten link wygasł albo został już użyty. Jeśli adres jest potwierdzony, po prostu się zaloguj.', true); else why(r);
}
async function account(user) {
  const l = await api('GET', '/api/cvs'), day = d => new Date(d).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
  html('Moje konto', `<p>${esc(user.email)}</p>
    <section class="panel"><div class="top"><h2>Twoje CV</h2><a class="btn main" href="/kreator">Otwórz kreator</a></div>${l.ok ? l.data.cvs.length ? `<ul class="list">${l.data.cvs.map(c => `<li><a href="/kreator?cv=${encodeURIComponent(c.id)}">${esc(c.name)}</a><small>zmienione ${day(c.updated_at)}</small></li>`).join('')}</ul>` : '<p>Nie masz jeszcze zapisanego CV. Otwórz kreator, a zapisze się samo.</p>' : '<p>Nie udało się wczytać listy. Odśwież stronę.</p>'}</section>
    <section class="panel"><h2>Zmień hasło</h2><form id="p"><input type="email" autocomplete="username" value="${esc(user.email)}" hidden>${field('current', 'Obecne hasło', 'password', 'current-password')}${field('password', 'Nowe hasło', 'password', 'new-password', NEW)}<button>Zmień hasło</button></form></section>
    <section class="panel"><h2>Twoje dane</h2><p>Plik zawiera dane konta i wszystkie CV.</p><a class="btn" href="/api/auth/export" download>Pobierz moje dane</a></section>
    <section class="panel"><h2>Usuń konto</h2><p>Usunie konto, wszystkie CV, zdjęcia i wyniki. Tego nie da się cofnąć, więc najpierw pobierz swoje dane.</p><form id="d">${field('password', 'Podaj hasło, żeby potwierdzić', 'password', 'current-password')}<button class="danger">Usuń konto na zawsze</button></form></section>
    <div><button id="out">Wyloguj się</button></div>`, 'wide');
  $('out').addEventListener('click', async () => { const r = await api('POST', '/api/auth/logout', {}); if (r.ok) location.href = '/'; else why(r); });
  const top = r => { scrollTo(0, 0); if (r.error === 'wrong') say('Nieprawidłowe hasło.', true); };
  form('p', async f => { const r = await api('POST', '/api/auth/password', f); setTimeout(top, 0, r); return r; }, (r, f, el) => { el.reset(); say('Hasło zmienione. Inne urządzenia zostały wylogowane.'); });
  form('d', async f => { const r = await api('POST', '/api/auth/delete', f); setTimeout(top, 0, r); return r; }, () => { $('me').textContent = 'Zaloguj się'; html('Konto usunięte', '<p>Usunęliśmy konto i wszystkie zapisane na nim CV.</p><a class="btn" href="/">Wróć na stronę główną</a>'); });
}
async function view() {
  say(''); const [name, value] = location.hash.slice(1).split('=');
  if (name === 'weryfikacja' && value) return verify(value);
  if (name === 'reset' && value) return reset(value);
  const me = await api('GET', '/api/auth/me'); if (!me.ok) { html('Konto', '<p>Odśwież stronę, żeby spróbować ponownie.</p>'); return why(me); }
  if (me.data.user) return account(me.data.user);
  ({ rejestracja: register, haslo: forgot }[name] || login)();
}
addEventListener('hashchange', view); view();
}
