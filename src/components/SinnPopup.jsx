import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';

// Erklärfenster im Kopf: Sinn, Ziel und Absicht der App (06.12.2026).
// Öffnet bei Mouseover, beim Antippen und per Tastatur. Liegt über dem Kopf (Portal),
// weil der Kopf überstehende Inhalte abschneidet.

const ABSCHNITTE = [
  {
    sym: '◇', titel: 'Sinn',
    text: 'Jedes Muster ist der beste Lösungsversuch, der einem Menschen bisher zur Verfügung stand. Wer das würdigt, kann seine Kraft für die Begleitung nutzen.',
  },
  {
    sym: '◎', titel: 'Ziel',
    text: 'Sie führen Sitzungen ruhig und klar aus der Steuerposition: Sie erkennen den positiven Ursprungsintent eines Musters und benennen den Anteil nach seiner Fähigkeit neu.',
  },
  {
    sym: '◈', titel: 'Absicht',
    text: 'Ihr Wissen soll im Gespräch verfügbar sein, gerade dann, wenn es zählt. Dafür verbindet die App das tägliche Abrufen in wachsenden Abständen, den Utilisations-Begleiter während der Sitzung und den Qualitäts-Check danach.',
  },
];

export default function SinnPopup() {
  const [offen, setOffen] = useState(false);
  const [pos, setPos] = useState(null);
  const knopf = useRef(null);
  const fenster = useRef(null);
  const zu = useRef(null);

  const platzieren = useCallback(() => {
    const k = knopf.current; if (!k) return;
    const r = k.getBoundingClientRect();
    const vw = window.innerWidth, rand = 16;
    const breite = Math.min(440, vw - 2 * rand);
    const links = Math.max(rand, Math.min(r.left, vw - breite - rand));
    let oben = r.bottom + 10, hoehe = window.innerHeight - oben - rand;
    if (hoehe < 260) { oben = rand; hoehe = window.innerHeight - 2 * rand; }
    setPos({ top: oben, left: links, breite, hoehe });
  }, []);

  const oeffnen = useCallback(() => { clearTimeout(zu.current); platzieren(); setOffen(true); }, [platzieren]);
  const spaeterZu = useCallback(() => { clearTimeout(zu.current); zu.current = setTimeout(() => setOffen(false), 220); }, []);

  useEffect(() => {
    if (!offen) return;
    const taste = e => { if (e.key === 'Escape') { setOffen(false); knopf.current?.focus(); } };
    const aussen = e => { if (!fenster.current?.contains(e.target) && !knopf.current?.contains(e.target)) setOffen(false); };
    const weg = () => setOffen(false);
    document.addEventListener('keydown', taste);
    document.addEventListener('pointerdown', aussen);
    window.addEventListener('scroll', weg, { passive: true });
    window.addEventListener('resize', platzieren);
    return () => {
      document.removeEventListener('keydown', taste);
      document.removeEventListener('pointerdown', aussen);
      window.removeEventListener('scroll', weg);
      window.removeEventListener('resize', platzieren);
    };
  }, [offen, platzieren]);

  useEffect(() => () => clearTimeout(zu.current), []);

  const maus = e => e.pointerType === 'mouse';

  return (
    <>
      <button
        ref={knopf} type="button" className="sinn-knopf"
        aria-expanded={offen} aria-controls="sinn-fenster" aria-haspopup="dialog"
        onPointerEnter={e => { if (maus(e)) oeffnen(); }}
        onPointerLeave={e => { if (maus(e)) spaeterZu(); }}
        onClick={e => { e.stopPropagation(); offen ? setOffen(false) : oeffnen(); }}
      >
        <span className="sinn-knopf-i" aria-hidden="true">i</span>
        <span>Wofür diese App</span>
      </button>
      {offen && pos ? createPortal(
        <div
          ref={fenster} id="sinn-fenster" className="sinn-fenster" role="dialog" aria-label="Wofür diese App"
          style={{ top: pos.top, left: pos.left, width: pos.breite, maxHeight: pos.hoehe }}
          onClick={e => e.stopPropagation()}
          onPointerEnter={e => { if (maus(e)) clearTimeout(zu.current); }}
          onPointerLeave={e => { if (maus(e)) spaeterZu(); }}
        >
          <div className="sinn-kopf">
            <span className="sinn-ueber">Prozessqualität</span>
            <strong>Wofür diese App</strong>
          </div>
          <ol className="sinn-liste">
            {ABSCHNITTE.map(a => (
              <li key={a.titel}>
                <span className="sinn-sym" aria-hidden="true">{a.sym}</span>
                <div><b>{a.titel}</b><p>{a.text}</p></div>
              </li>
            ))}
          </ol>
          <p className="sinn-fuss">Etwa fünfzehn Minuten am Tag genügen, damit sich das Gelernte nach und nach verankern kann.</p>
        </div>,
        document.body
      ) : null}
    </>
  );
}
