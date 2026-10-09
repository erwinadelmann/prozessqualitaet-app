/* ============================================================
   Zugangstor · mentaltraining.at
   Ein gemeinsames Anmelde- und Einladungssystem für alle Apps.

   Was es leistet:
   1. Anmeldung mit E-Mail und Passwort (Supabase, Projekt aria-app),
      „Passwort vergessen?“ mit Link an die eigene Adresse,
      „Passwort ändern“ in der App, Konto anlegen nur für Eingeladene.
   2. Zugang je App nur für Adressen, die Erwin freischaltet (Tabelle app_zugang).
   3. Die Inhalte der App liegen geschützt in der Datenbank (app_inhalt) und
      werden erst nach der Freischaltung geladen. Ohne Freischaltung gibt es nichts zu sehen.
   4. Persönliche Einträge im Browser werden je Konto getrennt gespeichert.
      Auf einem gemeinsam genutzten Gerät sieht niemand die Einträge eines anderen.
   5. Für Erwin: Knopf „Zugänge“ zum Freischalten und Beenden.

   Einbindung: vor allen anderen Skripten
     <script>window.ZUGANG = { app: 'struktur', titel: 'Struktur-Training', farbe: '#006f6a', logo: 'assets/logo.png', lokal: ['struktur-training:'] };</script>
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script>
     <script src="zugang-tor.js"></script>
   ============================================================ */
(function () {
  'use strict';
  const K = Object.assign({
    url: 'https://bttjqgtsownwgxhymqgu.supabase.co',
    key: 'sb_publishable_4lUMJPirqgC9uyktT2ggbQ_dz9L0aPe',
    admin: 'erwin.adelmann@gmail.com',
    app: 'app', titel: 'Lernraum', untertitel: 'Ihr persönlicher Lernraum',
    farbe: '#006f6a', farbe2: '#004b47', logo: '', lokal: [], inhalte: true
  }, window.ZUGANG || {});
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let sb = null, nutzer = null, bereit = false, admin = false;

  /* ---------- Bis zur Freischaltung bleibt die Seite verdeckt ---------- */
  const deckel = document.createElement('style');
  deckel.id = 'zt-deckel';
  deckel.textContent = 'body>*:not(#zt-root){display:none!important}';
  document.head.appendChild(deckel);

  const css = document.createElement('style');
  css.textContent = `
  #zt-root{--zt:${K.farbe};--zt2:${K.farbe2};font-family:'Montserrat','Open Sans',system-ui,sans-serif;}
  #zt-root button,#zt-root input{text-transform:none;letter-spacing:normal;box-shadow:none;min-height:0;}
  #zt-root .zt-knopf{box-shadow:0 6px 18px rgba(0,0,0,.25);}
  .zt-voll{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;
    background:linear-gradient(150deg,var(--zt),var(--zt2));overflow:auto;}
  .zt-box{background:#fbfcfd;border-radius:20px;padding:30px 28px;width:100%;max-width:420px;box-shadow:0 24px 60px rgba(0,0,0,.3);text-align:center;color:#2d3b45;margin:auto;}
  .zt-box img{max-height:64px;max-width:160px;border-radius:10px;margin-bottom:10px;}
  .zt-box h1{font-family:'Playfair Display',Georgia,serif;color:var(--zt2);font-size:1.7rem;margin:4px 0 4px;line-height:1.2;}
  .zt-unter{font-family:'Lora',Georgia,serif;color:#6d7d86;margin:0 0 20px;font-size:.98rem;}
  .zt-box label{display:block;text-align:left;font-size:.7rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#4a5963;margin:12px 0 6px;}
  .zt-box input{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #d5dde2;border-radius:10px;font-size:1rem;font-family:inherit;background:#fff;}
  .zt-box input:focus{outline:3px solid #c9a22755;border-color:var(--zt);}
  .zt-btn{display:block;width:100%;margin-top:16px;padding:13px 16px;border:none;border-radius:10px;background:var(--zt);color:#fff;font-weight:700;font-size:.9rem;cursor:pointer;font-family:inherit;}
  .zt-btn:hover{filter:brightness(.92);}
  .zt-btn.zt-leise{background:#fff;color:var(--zt2);border:1px solid #cfd8de;}
  .zt-verg{margin-top:20px;padding:16px;border-radius:12px;background:#f6efe4;border:1px solid #ead9bf;}
  .zt-verg b{display:block;font-family:'Playfair Display',Georgia,serif;color:var(--zt2);font-size:1.05rem;}
  .zt-verg span{display:block;font-size:.86rem;margin:4px 0 0;font-family:'Lora',Georgia,serif;}
  .zt-verg .zt-btn{margin-top:10px;}
  .zt-link{background:none;border:none;color:var(--zt);cursor:pointer;font-size:.8rem;margin-top:16px;font-family:inherit;opacity:.85;}
  .zt-meld{margin-top:14px;padding:11px 13px;border-radius:10px;font-size:.88rem;text-align:left;font-family:'Lora',Georgia,serif;}
  .zt-ok{background:#e6f3ec;color:#1f5d40;}.zt-fehler{background:#fbe9e4;color:#8f3522;}.zt-info{background:#e8f1f7;color:#1f4d69;}
  .zt-knopf{position:fixed;right:14px;bottom:14px;z-index:2147482000;display:flex;align-items:center;gap:6px;border:none;border-radius:22px;
    padding:8px 14px 8px 10px;background:var(--zt);color:#fff;font:600 .74rem 'Montserrat',system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer;opacity:.9;}
  .zt-knopf:hover{opacity:1;}
  .zt-knopf.zt-zg{right:auto;left:14px;background:#fff;color:var(--zt2);border:1px solid rgba(0,0,0,.08);padding:8px 14px;}
  @media (min-width:1100px){.zt-knopf.zt-zg{left:auto;right:118px;}}
  .zt-menue{position:fixed;right:14px;bottom:58px;z-index:2147482001;background:#fff;border-radius:14px;box-shadow:0 12px 34px rgba(0,0,0,.25);padding:8px;min-width:210px;}
  .zt-menue small{display:block;padding:6px 10px 8px;color:#6d7d86;font-size:.72rem;word-break:break-all;}
  .zt-menue button{display:block;width:100%;text-align:left;border:none;background:none;padding:10px 12px;border-radius:9px;font:600 .82rem 'Montserrat',system-ui,sans-serif;color:#2d3b45;cursor:pointer;}
  .zt-menue button:hover{background:#eef3f6;}
  .zt-liste{text-align:left;margin-top:14px;max-height:46vh;overflow:auto;}
  .zt-zeile{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:#f1f5f7;margin-bottom:8px;font-size:.85rem;}
  .zt-zeile b{display:block;color:var(--zt2);}.zt-zeile span{word-break:break-all;}
  .zt-zeile button{border:1px solid #cfd8de;background:#fff;border-radius:8px;padding:6px 9px;font-size:.72rem;cursor:pointer;white-space:nowrap;}
  .zt-hinweis{font-size:.8rem;color:#6d7d86;text-align:left;margin-top:10px;font-family:'Lora',Georgia,serif;}
  @media print{.zt-knopf,.zt-zg,.zt-menue{display:none!important;}}`;
  document.head.appendChild(css);

  function wurzel() { let r = document.getElementById('zt-root'); if (!r) { r = document.createElement('div'); r.id = 'zt-root'; (document.body || document.documentElement).appendChild(r); } return r; }
  function vollbild(inhalt) {
    const r = wurzel();
    r.innerHTML = `<div class="zt-voll"><div class="zt-box">${K.logo ? `<img src="${esc(K.logo)}" alt="">` : ''}<h1>${esc(K.titel)}</h1>${inhalt}<div id="zt-meld"></div></div></div>`;
  }
  const meld = (t, art) => { const m = document.getElementById('zt-meld'); if (m) m.innerHTML = `<div class="zt-meld zt-${art}">${t}</div>`; };
  const letzteMail = () => { try { return localStorage.getItem('zt:email') || ''; } catch (e) { return ''; } };

  /* ---------- Persönliche Einträge je Konto getrennt ---------- */
  function lokalTrennen(uid) {
    const pre = K.lokal, orig = { g: Storage.prototype.getItem, s: Storage.prototype.setItem, r: Storage.prototype.removeItem, k: Storage.prototype.key };
    const betrifft = (st, key) => st === window.localStorage && typeof key === 'string' && !key.startsWith('zt:') && !key.startsWith('sb-') &&
      (pre === 'alle' || (Array.isArray(pre) && pre.some(p => key.startsWith(p))));
    const um = key => `zt:${uid}:${key}`;
    Storage.prototype.getItem = function (key) { return betrifft(this, key) ? orig.g.call(this, um(key)) : orig.g.call(this, key); };
    Storage.prototype.setItem = function (key, v) { return betrifft(this, key) ? orig.s.call(this, um(key), v) : orig.s.call(this, key, v); };
    Storage.prototype.removeItem = function (key) { return betrifft(this, key) ? orig.r.call(this, um(key)) : orig.r.call(this, key); };
    // Alte, noch keinem Konto zugeordnete Einträge nicht mehr sichtbar lassen (werden nicht gelöscht)
  }

  /* ---------- Anmeldung ---------- */
  function anmeldung(modus, hinweis) {
    if (modus === 'neu') {
      vollbild(`<p class="zt-unter">Legen Sie Ihr neues Passwort fest.</p>
        <label for="zt-p1">Neues Passwort</label><input id="zt-p1" type="password" autocomplete="new-password">
        <label for="zt-p2">Passwort wiederholen</label><input id="zt-p2" type="password" autocomplete="new-password">
        <button class="zt-btn" id="zt-neu">Passwort speichern</button>`);
      document.getElementById('zt-neu').onclick = async () => {
        const a = document.getElementById('zt-p1').value, b = document.getElementById('zt-p2').value;
        if (a.length < 8) return meld('Bitte mindestens acht Zeichen.', 'fehler');
        if (a !== b) return meld('Die beiden Eingaben stimmen nicht überein.', 'fehler');
        const { error } = await sb.auth.updateUser({ password: a });
        if (error) return meld('Das hat nicht geklappt: ' + esc(error.message), 'fehler');
        history.replaceState(null, '', location.pathname + location.search);
        meld('Ihr neues Passwort ist gespeichert.', 'ok');
        const { data } = await sb.auth.getSession(); if (data.session) { nutzer = data.session.user; setTimeout(pruefen, 700); }
      };
      return;
    }
    vollbild(`<p class="zt-unter">${esc(K.untertitel)}</p>
      <form id="zt-form"><label for="zt-em">E-Mail</label><input id="zt-em" type="email" autocomplete="username" value="${esc(letzteMail())}">
      <label for="zt-pw">Passwort</label><input id="zt-pw" type="password" autocomplete="current-password">
      <button class="zt-btn" type="submit">Anmelden</button></form>
      <div class="zt-verg"><b>Passwort vergessen?</b><span>Sie bekommen sofort einen Link an Ihre eigene Adresse und legen damit selbst ein neues Passwort fest.</span>
      <button class="zt-btn zt-leise" id="zt-verg" type="button">✉ Link zum neuen Passwort senden</button></div>
      <button class="zt-link" id="zt-anlegen" type="button">Eingeladen und zum ersten Mal hier? Konto mit dieser Adresse anlegen</button>`);
    if (hinweis) meld(hinweis, 'info');
    const em = () => document.getElementById('zt-em').value.trim();
    document.getElementById('zt-form').onsubmit = async e => {
      e.preventDefault(); meld('Anmeldung läuft …', 'info');
      const { data, error } = await sb.auth.signInWithPassword({ email: em(), password: document.getElementById('zt-pw').value });
      if (error) return meld(/confirm/i.test(error.message) ? 'Bitte bestätigen Sie zuerst den Link in der E-Mail, die wir Ihnen geschickt haben.' : 'Das hat nicht geklappt. Bitte E-Mail und Passwort prüfen, oder „Passwort vergessen?“ nutzen.', 'fehler');
      try { localStorage.setItem('zt:email', em()); } catch (x) {}
      nutzer = data.user; pruefen();
    };
    document.getElementById('zt-verg').onclick = async () => {
      if (!em()) return meld('Bitte zuerst die E-Mail-Adresse eintragen.', 'fehler');
      meld('Link wird verschickt …', 'info');
      const { error } = await sb.auth.resetPasswordForEmail(em(), { redirectTo: location.origin + location.pathname });
      meld(error ? 'Der Link konnte nicht verschickt werden: ' + esc(error.message) : 'Ein Link ist unterwegs an ' + esc(em()) + '. Er öffnet diese App, dort legen Sie sofort Ihr neues Passwort fest. Bitte auch im Spam-Ordner nachsehen.', error ? 'fehler' : 'ok');
    };
    document.getElementById('zt-anlegen').onclick = async () => {
      const pw = document.getElementById('zt-pw').value;
      if (!em()) return meld('Bitte zuerst Ihre E-Mail-Adresse eintragen.', 'fehler');
      if (pw.length < 8) return meld('Bitte ein Passwort mit mindestens acht Zeichen eintragen.', 'fehler');
      meld('Konto wird angelegt …', 'info');
      const { data, error } = await sb.auth.signUp({ email: em(), password: pw, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) return meld(/registered|already/i.test(error.message) ? 'Für diese Adresse gibt es schon ein Konto, zum Beispiel aus einer anderen App von mentaltraining.at. Melden Sie sich einfach damit an oder nutzen Sie „Passwort vergessen?“.' : 'Anlegen nicht möglich: ' + esc(error.message), 'fehler');
      try { localStorage.setItem('zt:email', em()); } catch (x) {}
      if (data.session) { nutzer = data.user; return pruefen(); }
      meld('Fast geschafft: Bitte klicken Sie auf den Link in der E-Mail an ' + esc(em()) + '. Danach melden Sie sich hier an.', 'ok');
    };
  }

  function privat(mail) {
    vollbild(`<p class="zt-unter">Dieser Lernraum ist privat.</p>
      <div class="zt-meld zt-info">Sie sind als <b>${esc(mail)}</b> angemeldet. Diese Adresse ist für „${esc(K.titel)}“ noch nicht freigeschaltet. Wenn Sie eingeladen wurden, bitten Sie Erwin Adelmann, genau diese Adresse freizugeben, und melden Sie sich danach neu an.</div>
      <button class="zt-btn zt-leise" id="zt-ab">Abmelden</button>`);
    document.getElementById('zt-ab').onclick = abmelden;
  }

  async function abmelden() { await sb.auth.signOut(); location.reload(); }

  /* ---------- Freischaltung prüfen und Inhalte laden ---------- */
  async function pruefen() {
    const mail = (nutzer.email || '').toLowerCase();
    vollbild('<p class="zt-unter">Einen Moment, Ihr Lernraum wird geöffnet …</p>');
    const istAdmin = mail === K.admin;
    let frei = istAdmin;
    if (!frei) { const { data } = await sb.from('app_zugang').select('email').eq('app', K.app).eq('email', mail).maybeSingle(); frei = !!data; }
    if (!frei) return privat(mail);
    lokalTrennen(nutzer.id);
    if (K.inhalte) {
      const { data, error } = await sb.from('app_inhalt').select('datei,art,inhalt,reihenfolge').eq('app', K.app).order('reihenfolge');
      if (error || !data || !data.length) { vollbild(`<div class="zt-meld zt-fehler">Die Inhalte konnten nicht geladen werden${error ? ': ' + esc(error.message) : '.'} Bitte später noch einmal versuchen.</div><button class="zt-btn zt-leise" id="zt-ab">Abmelden</button>`); document.getElementById('zt-ab').onclick = abmelden; return; }
      const seite = data.find(d => d.art === 'seite');
      if (seite) { window.__ztNachSeite = () => leiste(istAdmin); document.open(); document.write(seite.inhalt.replace(/<\/body>/i, '<script>window.__ztNachSeite&&window.__ztNachSeite()<\/script></body>')); document.close(); return; }
      wurzel().innerHTML = '';
      document.getElementById('zt-deckel').remove();
      for (const d of data) {
        if (d.art === 'css') { const s = document.createElement('style'); s.textContent = d.inhalt; document.head.appendChild(s); }
        else if (d.art === 'modul') { const s = document.createElement('script'); s.type = 'module'; s.src = URL.createObjectURL(new Blob([d.inhalt], { type: 'text/javascript' })); document.body.appendChild(s); }
        else { const s = document.createElement('script'); s.textContent = d.inhalt + '\n//# sourceURL=' + d.datei; document.body.appendChild(s); }
      }
      document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true })); window.dispatchEvent(new Event('load'));
    } else { wurzel().innerHTML = ''; document.getElementById('zt-deckel').remove(); }
    bereit = true; leiste(istAdmin);
  }

  /* ---------- Kleine Leiste: Passwort ändern, Zugänge, Abmelden ---------- */
  function leiste(istAdmin) {
    const r = wurzel(); if (r.parentNode !== document.body) document.body.appendChild(r);
    if (!document.getElementById('zt-css2')) { const c = css.cloneNode(true); c.id = 'zt-css2'; document.head.appendChild(c); }
    r.innerHTML = `<button class="zt-knopf" id="zt-knopf" aria-haspopup="true">👤 Konto</button>`;
    admin = !!istAdmin;
    if (admin && !K.eigenerZugaengeKnopf) { const z = document.createElement('button'); z.className = 'zt-knopf zt-zg'; z.textContent = '+ Zugänge'; z.onclick = zugaenge; r.appendChild(z); }
    setTimeout(() => document.dispatchEvent(new Event('zugangstor:bereit')), 0);
    document.getElementById('zt-knopf').onclick = () => {
      const alt = document.getElementById('zt-menue'); if (alt) return alt.remove();
      const m = document.createElement('div'); m.className = 'zt-menue'; m.id = 'zt-menue';
      m.innerHTML = `<small>${esc(nutzer.email)}</small>${istAdmin ? '<button data-a="zugang">Zugänge verwalten</button>' : ''}<button data-a="pw">Passwort ändern</button><button data-a="ab">Abmelden</button>`;
      r.appendChild(m);
      m.onclick = e => { const a = e.target.dataset.a; if (!a) return; m.remove(); if (a === 'ab') abmelden(); if (a === 'pw') pwDialog(); if (a === 'zugang') zugaenge(); };
    };
  }
  function dialog(inhalt) {
    const r = wurzel(); const d = document.createElement('div'); d.className = 'zt-voll'; d.style.background = 'rgba(15,30,40,.55)';
    d.innerHTML = `<div class="zt-box">${inhalt}<div id="zt-meld"></div><button class="zt-link" id="zt-zu">Schließen</button></div>`;
    r.appendChild(d); d.querySelector('#zt-zu').onclick = () => d.remove(); d.onclick = e => { if (e.target === d) d.remove(); };
    return d;
  }
  function pwDialog() {
    const d = dialog(`<h1>Passwort ändern</h1><label for="zt-p1">Neues Passwort</label><input id="zt-p1" type="password" autocomplete="new-password">
      <label for="zt-p2">Wiederholen</label><input id="zt-p2" type="password" autocomplete="new-password"><button class="zt-btn" id="zt-ok">Speichern</button>`);
    d.querySelector('#zt-ok').onclick = async () => {
      const a = d.querySelector('#zt-p1').value, b = d.querySelector('#zt-p2').value;
      if (a.length < 8) return meld('Bitte mindestens acht Zeichen.', 'fehler');
      if (a !== b) return meld('Die beiden Eingaben stimmen nicht überein.', 'fehler');
      const { error } = await sb.auth.updateUser({ password: a });
      meld(error ? 'Das hat nicht geklappt: ' + esc(error.message) : 'Gespeichert. Es gilt ab sofort für alle Apps von mentaltraining.at.', error ? 'fehler' : 'ok');
    };
  }
  function zugaenge() {
    const d = dialog(`<h1>Zugänge</h1><p class="zt-unter">${esc(K.titel)}</p>
      <label for="zt-zm">E-Mail-Adresse</label><input id="zt-zm" type="email"><label for="zt-zn">Vorname</label><input id="zt-zn" type="text">
      <button class="zt-btn" id="zt-add">Freischalten</button>
      <p class="zt-hinweis">Danach schicken Sie der Person den Link <b>${esc(location.origin)}</b>. Dort legt sie mit genau dieser Adresse ihr eigenes Passwort an und bestätigt die E-Mail.</p>
      <div class="zt-liste" id="zt-liste">Wird geladen …</div>`);
    const liste = async () => {
      const { data, error } = await sb.from('app_zugang').select('email,name,seit').eq('app', K.app).order('seit');
      const el = d.querySelector('#zt-liste');
      if (error) { el.innerHTML = `<div class="zt-meld zt-fehler">${esc(error.message)}</div>`; return; }
      el.innerHTML = data.map(z => `<div class="zt-zeile"><div><b>${esc(z.name || '–')}</b><span>${esc(z.email)}</span></div>${z.email === K.admin ? '<small>Sie</small>' : `<button data-weg="${esc(z.email)}">Zugang beenden</button>`}</div>`).join('');
      el.querySelectorAll('[data-weg]').forEach(b => b.onclick = async () => {
        if (!confirm('Zugang für ' + b.dataset.weg + ' beenden?')) return;
        const { error } = await sb.from('app_zugang').delete().eq('app', K.app).eq('email', b.dataset.weg);
        if (error) return meld(esc(error.message), 'fehler'); liste();
      });
    };
    d.querySelector('#zt-add').onclick = async () => {
      const em = d.querySelector('#zt-zm').value.trim().toLowerCase(), nm = d.querySelector('#zt-zn').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return meld('Bitte eine gültige E-Mail-Adresse eintragen.', 'fehler');
      const { error } = await sb.from('app_zugang').upsert({ app: K.app, email: em, name: nm });
      if (error) return meld('Das hat nicht geklappt: ' + esc(error.message), 'fehler');
      d.querySelector('#zt-zm').value = ''; d.querySelector('#zt-zn').value = ''; meld(esc(em) + ' ist freigeschaltet.', 'ok'); liste();
    };
    liste();
  }

  /* ---------- Start ---------- */
  async function start() {
    if (!window.supabase) { vollbild('<div class="zt-meld zt-fehler">Die Anmeldung konnte nicht geladen werden. Bitte die Seite neu laden.</div>'); return; }
    sb = window.supabase.createClient(K.url, K.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'zt:auth:' + K.app } });
    let recovery = /type=recovery/.test(location.hash);
    sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { recovery = true; anmeldung('neu'); } });
    const { data } = await sb.auth.getSession();
    if (recovery) return anmeldung('neu');
    if (data.session) { nutzer = data.session.user; return pruefen(); }
    anmeldung('login', /type=signup/.test(location.hash) ? 'Ihre Adresse ist bestätigt. Bitte melden Sie sich jetzt an.' : '');
  }
  window.ZUGANGSTOR = { get nutzer() { return nutzer; }, get bereit() { return bereit; }, get client() { return sb; }, get istAdmin() { return admin; }, zugaenge: () => zugaenge() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
