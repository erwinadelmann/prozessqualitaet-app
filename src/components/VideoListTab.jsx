import { useState, useEffect, useRef } from 'react';
import { videoReihe, tastenSteuerung, BEDIENHINWEIS } from '../lib/videoReihe';
import '../lib/videoReihe.css';

// Wiederverwendbare Video-Liste, zwei Betriebsarten je nach Prop "synced":
//
// synced=false (Standard, z. B. Dr. Gunther Schmidt): frei editierbar, YouTube-Link +
// Titel hinzufügen, Titel bearbeiten, Video löschen, Reihenfolge per Auf/Ab-Pfeil ändern.
// Wird automatisch in localStorage gespeichert, gilt also nur für dieses eine Gerät.
//
// synced=true (Buddha Oma, Boundless Movement): Titel und Reihenfolge kommen ausschließlich
// aus der seed-Liste (src/data/buddha-oma-videos.js, src/data/boundless-movement-videos.js),
// localStorage wird hier bewusst nicht verwendet. So zeigen alle Geräte garantiert denselben
// Stand. Änderungswunsch: Titel/Reihenfolge/Auswahl in der jeweiligen Seed-Datei anpassen
// lassen, das geht anschließend über den normalen Deploy live.
//
// Klick auf ein Video öffnet es bildschirmfüllend (Lightbox, gleiches Muster wie die
// Bilder-Lightbox in Ressourcen.jsx). Innerhalb der Lightbox kann per Pfeil-Buttons,
// Pfeiltasten links/rechts oder Klick auf den Rand zu jedem anderen Video derselben Liste
// geblättert werden (mit Umlauf vom letzten zum ersten Video), Escape oder Klick auf den
// abgedunkelten Hintergrund schließt sie wieder.
//
// Seit 06.11.2026 (Regel „Videos in allen Apps“): „Alle der Reihe nach abspielen“ startet beim
// ersten Video, danach laufen alle ohne Unterbrechung bis zum letzten (src/lib/videoReihe.js).
// Leertaste = Pause/Weiter; am Handy und iPad über dem Video wischen und antippen.

function parseYouTubeId(url){
  if(!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{6,})/);
  return m ? m[1] : null;
}

function ladeSeed(seed){
  return seed.map((v, i) => ({ id: 'seed-' + i, url: v.url, title: v.title || '' }));
}

function ladeVideos(storageKey, seed){
  try{
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : null;
    if(Array.isArray(parsed) && parsed.length > 0) return parsed;
  }catch{ /* ignore */ }
  return ladeSeed(seed);
}

function VideoLightbox({ videos, index, onClose, onNavigate }){
  const rahmen = useRef(null);
  const reihe = useRef(null);
  const ids = videos.map(v => parseYouTubeId(v.url)).filter(Boolean);
  const abspielbar = videos.map((v, i) => ({ i, id: parseYouTubeId(v.url) })).filter(x => x.id);
  const stelle = Math.max(0, abspielbar.findIndex(x => x.i === index));
  const [fertig, setFertig] = useState(false);

  // Player einmal aufbauen. Am Ende eines Videos startet die Reihe selbst das nächste
  // und meldet die neue Stelle nach oben (onNavigate), bis zum letzten Video.
  useEffect(() => {
    if(!rahmen.current || !ids.length) return;
    const r = videoReihe(rahmen.current, {
      ids, start: stelle, umlauf: true,
      onIndex: k => { setFertig(false); onNavigate(abspielbar[k].i); },
      onFertig: () => setFertig(true),
    });
    reihe.current = r;
    const loese = tastenSteuerung(r);
    return () => { loese(); r.zerstoeren(); reihe.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wechsel von außen (Pfeil-Buttons, Rand-Klick): Reihe auf die neue Stelle setzen.
  useEffect(() => {
    const r = reihe.current;
    if(r && r.index !== stelle) r.spiele(stelle);
  }, [stelle]);

  useEffect(() => {
    const onKey = e => { if(e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const v = videos[index];
  if(!v) return null;
  const nav = d => reihe.current ? (d > 0 ? reihe.current.weiter() : reihe.current.zurueck())
    : onNavigate((index + d + videos.length) % videos.length);

  return (
    <div className="card-modal-backdrop lightbox-backdrop" onClick={onClose} onTouchStart={e => e.stopPropagation()} onTouchEnd={e => e.stopPropagation()}>
      <div className="lightbox-inner vlt-lightbox-inner" onClick={e => e.stopPropagation()}>
        <button className="card-modal-close lightbox-close" onClick={onClose} aria-label="Schließen">×</button>
        {videos.length > 1 && (
          <>
            <button className="lightbox-nav lightbox-nav-prev" onClick={() => nav(-1)} aria-label="Vorheriges Video">‹</button>
            <button className="lightbox-nav lightbox-nav-next" onClick={() => nav(1)} aria-label="Nächstes Video">›</button>
          </>
        )}
        <div className="lightbox-video-frame" ref={rahmen}>
          {!ids.length && <div className="vlt-broken">Link nicht erkannt: {v.url}</div>}
        </div>
        <p className="lightbox-caption">
          {v.title || 'Ohne Titel'}
          {videos.length > 1 && <span className="lightbox-zaehler"> · {index + 1} / {videos.length}</span>}
          {fertig && <span className="lightbox-zaehler"> · Alle Videos dieser Liste sind durchgelaufen.</span>}
        </p>
        {videos.length > 1 && <p className="lightbox-caption vr-hinweis">{BEDIENHINWEIS}</p>}
      </div>
    </div>
  );
}

export default function VideoListTab({ storageKey, seed, synced, eyebrow, titel, hinweis, extraTop }){
  const [videos, setVideos] = useState(() => synced ? ladeSeed(seed) : ladeVideos(storageKey, seed));
  const [neuUrl, setNeuUrl] = useState('');
  const [neuTitel, setNeuTitel] = useState('');
  const [fehler, setFehler] = useState(null);
  const [vollbildIndex, setVollbildIndex] = useState(null);

  useEffect(() => {
    if(synced) return;
    localStorage.setItem(storageKey, JSON.stringify(videos));
  }, [storageKey, videos, synced]);

  function hinzufuegen(){
    const url = neuUrl.trim();
    if(!url) return;
    if(!parseYouTubeId(url)){
      setFehler('Kein gültiger YouTube-Link erkannt. Bitte einen Link wie https://youtu.be/… oder https://www.youtube.com/watch?v=… einfügen.');
      return;
    }
    setVideos(prev => [...prev, { id: 'v-' + Date.now(), url, title: neuTitel.trim() }]);
    setNeuUrl('');
    setNeuTitel('');
    setFehler(null);
  }

  function titelAendern(id, title){
    setVideos(prev => prev.map(v => v.id === id ? { ...v, title } : v));
  }

  function loeschen(id){
    setVideos(prev => prev.filter(v => v.id !== id));
  }

  function rauf(index){
    if(index === 0) return;
    setVideos(prev => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  function runter(index){
    setVideos(prev => {
      if(index === prev.length - 1) return prev;
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  }

  return (
    <main>
      {extraTop}
      <div className="up-hero">
        <p className="eyebrow">{eyebrow}</p>
        <h2>{titel}</h2>
      </div>
      <p className="up-hinweis">{hinweis}</p>

      {!synced && (
        <>
          <div className="vlt-add">
            <input
              type="text"
              value={neuUrl}
              onChange={e => { setNeuUrl(e.target.value); setFehler(null); }}
              placeholder="YouTube-Link einfügen …"
            />
            <input
              type="text"
              value={neuTitel}
              onChange={e => setNeuTitel(e.target.value)}
              placeholder="Titel (optional, später jederzeit änderbar)"
            />
            <button className="btn-primary" onClick={hinzufuegen} disabled={!neuUrl.trim()}>Video hinzufügen</button>
          </div>
          {fehler && <p className="vlt-fehler">{fehler}</p>}
        </>
      )}

      {videos.some(v => parseYouTubeId(v.url)) && videos.length > 1 && (
        <div className="vr-start">
          <button className="btn-primary" onClick={() => setVollbildIndex(videos.findIndex(v => parseYouTubeId(v.url)))}>
            ▶ Alle der Reihe nach abspielen
          </button>
        </div>
      )}

      {videos.length === 0 ? (
        <div className="empty">
          {synced
            ? 'Noch keine Videos in dieser Sammlung.'
            : 'Noch keine Videos. Oben einen YouTube-Link einfügen.'}
        </div>
      ) : (
        <div className="video-grid">
          {videos.map((v, i) => {
            const videoId = parseYouTubeId(v.url);
            return (
              <div className="video-card vlt-card" key={v.id}>
                <div
                  className="video-frame vlt-frame"
                  onClick={() => videoId && setVollbildIndex(i)}
                  role={videoId ? 'button' : undefined}
                  tabIndex={videoId ? 0 : undefined}
                  onKeyDown={e => {
                    if(!videoId) return;
                    if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); setVollbildIndex(i); }
                  }}
                  aria-label={videoId ? `${v.title || 'Video'} bildschirmfüllend öffnen` : undefined}
                >
                  {videoId ? (
                    <>
                      <img className="vlt-thumb" src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" loading="lazy" />
                      <span className="vlt-play-btn" aria-hidden="true">▶</span>
                    </>
                  ) : (
                    <div className="vlt-broken">Link nicht erkannt: {v.url}</div>
                  )}
                </div>
                {synced ? (
                  <p className="vlt-titel-fest">{v.title || 'Ohne Titel'}</p>
                ) : (
                  <>
                    <input
                      type="text"
                      className="vlt-titel-input"
                      value={v.title}
                      onChange={e => titelAendern(v.id, e.target.value)}
                      placeholder="Titel eingeben …"
                    />
                    <div className="vlt-card-actions">
                      <button onClick={() => rauf(i)} disabled={i === 0} aria-label="Nach oben">↑</button>
                      <button onClick={() => runter(i)} disabled={i === videos.length - 1} aria-label="Nach unten">↓</button>
                      <button className="vlt-del" onClick={() => loeschen(v.id)}>Löschen</button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {vollbildIndex !== null && (
        <VideoLightbox
          videos={videos}
          index={vollbildIndex}
          onClose={() => setVollbildIndex(null)}
          onNavigate={setVollbildIndex}
        />
      )}
    </main>
  );
}
