// Odnośnik do konta w nagłówku.
fetch('/api/auth/me').then(r => r.json()).then(d => { if (!d.user) return; document.getElementById('me').textContent = 'Moje konto'; }).catch(() => {});
