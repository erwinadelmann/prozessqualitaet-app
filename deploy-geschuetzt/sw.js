// Service Worker Prozessqualität (App-Standard, Vorlage ANKER, angepasst 05.12.2026).
// Die App selbst liegt geschützt in der Datenbank (Zugangstor) und kommt nach der Anmeldung von Supabase.
// Hier wird nur die Hülle zwischengespeichert: Anmeldeseite, Zugangstor-Skript, Icons und Bilder.
// Nie zwischengespeichert: /api/ und alles von fremden Adressen (Supabase, Schriften, Bibliotheken).
// Ehrlich: Ohne Netz öffnet sich die Hülle, die Inhalte brauchen aber die Verbindung zur Datenbank.
const VERSION = 'prozessqualitaet-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('prozessqualitaet-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const merken = (req, res) => {
  if (res && res.ok && res.type === 'basic' && !res.redirected) {
    const kopie = res.clone();
    caches.open(VERSION).then(c => c.put(req, kopie));
  }
  return res;
};

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Seitenaufrufe: immer zuerst das Netz, ohne Netz die zuletzt gespeicherte Anmeldeseite.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => merken('/', res)).catch(() => caches.match('/'))
    );
    return;
  }

  // Dateien mit Versionsangabe (?v=) oder Prüfsumme (/assets/) ändern sich nie: aus dem Speicher.
  if (url.search.includes('v=') || url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(req).then(t => t || fetch(req).then(res => merken(req, res))));
    return;
  }

  // Icons und Bilder: sofort aus dem Speicher, im Hintergrund auffrischen. Klänge und Videos nie (Safari lädt sie in Teilstücken).
  if (/\.(png|jpe?g|webp|svg)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(t => {
        const frisch = fetch(req).then(res => merken(req, res)).catch(() => t);
        return t || frisch;
      })
    );
  }
});
