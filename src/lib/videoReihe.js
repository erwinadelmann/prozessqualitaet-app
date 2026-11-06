// Videoreihe: ein YouTube-Player, der Videos der Reihe nach abspielt.
//
// Vorlage ist der vx-Player der Vocal-Training-App (vocal.erwinadelmann.com).
// 1. Nach dem Start laufen alle Videos ohne Unterbrechung nacheinander bis zum letzten.
//    Die Reihe schaltet am Ende selbst weiter (ENDED), auch bei Shorts, die eingebettet
//    in Schleife laufen oder am Ende stehen bleiben.
// 2. Am Computer: ← voriges, → nächstes Video, Leertaste Pause/Weiter (tastenSteuerung).
//    Nach einem Klick ins Video holt die Seite den Tastaturfokus zurück.
// 3. Am Handy und iPad liegt eine unsichtbare Fläche über dem Video: wischen nach links
//    oder oben = nächstes, nach rechts oder unten = voriges, antippen = Pause/Weiter.

let apiVersprechen = null;

export function ladeYouTubeApi(){
  if(window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if(apiVersprechen) return apiVersprechen;
  apiVersprechen = new Promise((resolve, reject) => {
    const vorher = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if(vorher) vorher(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { apiVersprechen = null; reject(new Error('YouTube-Player lädt nicht')); };
    document.head.appendChild(s);
  });
  return apiVersprechen;
}

export function videoShield(el, { toggle, next, prev }){
  if(!el) return () => {};
  let x0 = null, y0 = null, t0 = 0;
  const start = e => { e.stopPropagation(); x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); };
  const ende = e => {
    e.stopPropagation(); // eigene Wischgesten der App (z. B. Bereichswechsel) nicht auslösen
    if(x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if(ax < 12 && ay < 12 && Date.now() - t0 < 500){ if(toggle) toggle(); return; }
    if(Math.max(ax, ay) < 50) return;
    const vor = ax > ay ? dx < 0 : dy < 0;
    const f = vor ? next : prev;
    if(f) f();
  };
  el.addEventListener('touchstart', start, { passive: true });
  el.addEventListener('touchend', ende, { passive: true });
  return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchend', ende); };
}

// Nach einem Klick in einen Player der Reihe den Tastaturfokus zurück auf die Seite holen,
// sonst schluckt das YouTube-Fenster die Pfeiltasten.
let fokusGebunden = false;
function fokusZurueckholen(){
  if(fokusGebunden) return;
  fokusGebunden = true;
  window.addEventListener('blur', () => {
    setTimeout(() => {
      const a = document.activeElement;
      if(a && a.tagName === 'IFRAME' && a.hasAttribute('data-videoreihe')) window.focus();
    }, 0);
  });
}

export function tastenSteuerung(reihe, istAktiv = () => true){
  const onKey = e => {
    if(!istAktiv()) return;
    if(e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if(t && t.closest && t.closest('input,textarea,select,[contenteditable]')) return;
    if(e.key === 'ArrowRight'){ e.preventDefault(); reihe.weiter(); }
    else if(e.key === 'ArrowLeft'){ e.preventDefault(); reihe.zurueck(); }
    else if(e.key === ' ' && !(t && t.closest && t.closest('button,a,[role="button"]'))){ e.preventDefault(); reihe.toggle(); }
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}

export const BEDIENHINWEIS = 'Die Videos laufen nacheinander. Am Computer: ← voriges, → nächstes Video, Leertaste Pause/Weiter. Am Handy und iPad: über dem Video nach links oder oben wischen für das nächste, nach rechts oder unten für das vorige Video, antippen für Pause/Weiter.';

// ziel: ein Element mit position:relative und fester Größe (z. B. aspect-ratio 16/9).
// ids: YouTube-Kennungen in der festgelegten Reihenfolge. Ein Eintrag darf auch { list: 'PL…' }
// sein, dann spielt die Reihe diese YouTube-Playlist ganz durch und geht danach zum nächsten Eintrag.
export function videoReihe(ziel, { ids, start = 0, autoplay = true, nocookie = true, umlauf = false, onIndex, onFertig, onZustand, onFehler } = {}){
  let liste = ids.slice();
  let p = null, bereit = false, idx = start, will = autoplay, wartend = null, timer = null, weg = false;
  let gewechselt = Date.now(), neuGestartet = 0, letzteZeit = 0;

  ziel.classList.add('vr-host');
  const platz = document.createElement('div');
  const schild = document.createElement('div');
  schild.className = 'vr-shield';
  schild.setAttribute('aria-hidden', 'true');
  ziel.append(platz, schild);
  fokusZurueckholen();

  const api = {
    get index(){ return idx; },
    get laenge(){ return liste.length; },
    spiele, toggle, weiter, zurueck, pause, zerstoeren,
    setzeListe(neu){ liste = neu.slice(); if(idx >= liste.length) idx = Math.max(0, liste.length - 1); },
    laeuft(){ return !!(p && bereit && p.getPlayerState && p.getPlayerState() === window.YT.PlayerState.PLAYING); }
  };
  const loeseSchild = videoShield(schild, { toggle, next: weiter, prev: zurueck });

  function melde(){ if(onZustand) onZustand(api.laeuft()); }

  ladeYouTubeApi().then(YT => {
    if(weg) return;
    p = new YT.Player(platz, {
      host: nocookie ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com',
      videoId: typeof liste[idx] === 'string' ? liste[idx] : undefined,
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1, autoplay: autoplay ? 1 : 0 },
      events: {
        onReady: () => {
          bereit = true;
          try{ p.getIframe().setAttribute('data-videoreihe', ''); }catch{ /* ignore */ }
          if(wartend){ const f = wartend; wartend = null; f(); }
          else if(autoplay) spiele(idx);
        },
        onStateChange: e => {
          const S = YT.PlayerState;
          if(e.data === S.CUED && will) p.playVideo(); // YouTube legt Videos manchmal nur bereit
          if(e.data === S.PLAYING){ will = true; tick(); }
          if(e.data === S.ENDED && will) ende();
          if(e.data === S.PAUSED && will){
            const d = p.getDuration(), t = p.getCurrentTime();
            if(d > 0 && d - t < 1.2) ende(); // manche Shorts bleiben am Ende stehen
            else if(Date.now() - gewechselt < 8000 && neuGestartet < 3){ neuGestartet++; p.playVideo(); }
            else will = false; // über die YouTube-Leiste angehalten
          }
          melde();
        },
        onError: () => { if(idx < liste.length - 1) spiele(idx + 1); else if(onFehler) onFehler(); }
      }
    });
  }).catch(() => { if(onFehler) onFehler(); });

  function wenn(f){ if(bereit && p) f(); else wartend = f; }

  const istListe = () => liste[idx] && typeof liste[idx] === 'object';
  const listenStelle = () => {
    try{ return { k: p.getPlaylistIndex(), n: (p.getPlaylist() || []).length }; }catch{ return { k: 0, n: 0 }; }
  };

  function ende(){
    if(Date.now() - gewechselt < 2500) return; // doppelte Ende-Signale ignorieren
    if(istListe()){
      const { k, n } = listenStelle();
      if(k < n - 1){
        // YouTube schaltet innerhalb der Playlist selbst weiter; falls nicht, hier nachhelfen
        gewechselt = Date.now();
        setTimeout(() => { if(!weg && will && p.getPlayerState() === window.YT.PlayerState.ENDED) p.nextVideo(); }, 2500);
        return;
      }
    }
    if(idx < liste.length - 1) spiele(idx + 1);
    else { will = false; if(onFertig) onFertig(); }
  }

  function tick(){
    clearInterval(timer);
    timer = setInterval(() => {
      if(!p || !bereit){ clearInterval(timer); return; }
      const d = p.getDuration ? p.getDuration() : 0, t = p.getCurrentTime ? p.getCurrentTime() : 0;
      // Shorts laufen eingebettet teils in Schleife: Sprung vom Ende an den Anfang = weiter
      if(will && d > 0 && letzteZeit > d - 2 && t < 1.5){ letzteZeit = 0; ende(); return; }
      letzteZeit = t;
    }, 400);
  }

  function spiele(i = idx, t = 0){
    if(!liste.length) return;
    i = Math.max(0, Math.min(liste.length - 1, i));
    const wechsel = i !== idx;
    idx = i; will = true; letzteZeit = 0; gewechselt = Date.now(); neuGestartet = 0;
    if(wechsel && onIndex) onIndex(i);
    wenn(() => {
      const id = liste[i];
      if(typeof id === 'object'){ p.loadPlaylist({ list: id.list, listType: 'playlist', index: 0, startSeconds: t }); return; }
      const jetzt = (p.getVideoData && p.getVideoData() || {}).video_id;
      if(jetzt === id && p.getPlayerState() !== window.YT.PlayerState.CUED){ p.seekTo(t, true); p.playVideo(); }
      else p.loadVideoById({ videoId: id, startSeconds: t });
      setTimeout(() => {
        if(weg || !will || idx !== i) return;
        const st = p.getPlayerState();
        if(st === window.YT.PlayerState.CUED || st === window.YT.PlayerState.UNSTARTED) p.playVideo();
      }, 1500);
    });
  }

  function toggle(){
    if(!p || !bereit){ spiele(idx); return; }
    const S = window.YT.PlayerState, st = p.getPlayerState();
    if(st === S.PLAYING || st === S.BUFFERING){ will = false; p.pauseVideo(); }
    else if(st === S.PAUSED){ will = true; p.playVideo(); }
    else spiele(idx);
  }

  function weiter(){
    if(istListe() && bereit){
      const { k, n } = listenStelle();
      if(k < n - 1){ gewechselt = Date.now(); will = true; p.nextVideo(); return; }
    }
    if(idx < liste.length - 1) spiele(idx + 1);
    else if(umlauf) spiele(0);
  }
  function zurueck(){
    if(istListe() && bereit && listenStelle().k > 0){ gewechselt = Date.now(); will = true; p.previousVideo(); return; }
    if(idx > 0) spiele(idx - 1);
    else if(umlauf) spiele(liste.length - 1);
  }
  function pause(){ will = false; if(p && bereit) try{ p.pauseVideo(); }catch{ /* ignore */ } }

  function zerstoeren(){
    weg = true; clearInterval(timer); loeseSchild();
    try{ if(p) p.destroy(); }catch{ /* ignore */ }
    platz.remove(); schild.remove();
  }

  return api;
}
