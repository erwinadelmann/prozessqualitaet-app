// Lernansichten der Prozessqualität im Aufbau der Hypnosystemik-App:
// Heute (Lernweg in fünf Schritten), Tagesrunde (verteilte Wiederholung), Lernspiele, Fortschritt, Evidenz.
import { useEffect, useRef, useState } from 'react';
import { KARTEN, BEREICHE_LERNEN, MUSTER, PHASEN, karteVon, mischen, alleFragen } from './inhalt.js';
import { D, aendern, useLernstand, kd, faelligeListe, bewerten, serie, rekord, heute, tagKey } from './speicher.js';

/* ---------- kleine Bausteine ---------- */
export function Ring({ anteil, farbe, groesse = 64, text = '' }){
  const r = groesse / 2 - 6, u = 2 * Math.PI * r, o = u * (1 - Math.max(0, Math.min(1, anteil || 0)));
  return (
    <svg className="ring" width={groesse} height={groesse} viewBox={`0 0 ${groesse} ${groesse}`} aria-hidden="true">
      <circle cx={groesse / 2} cy={groesse / 2} r={r} fill="none" stroke="#e3e9ed" strokeWidth="6" />
      <circle cx={groesse / 2} cy={groesse / 2} r={r} fill="none" stroke={farbe} strokeWidth="6" strokeLinecap="round" strokeDasharray={u} strokeDashoffset={o} transform={`rotate(-90 ${groesse / 2} ${groesse / 2})`} className="ringlauf" />
      <text x="50%" y="52%" textAnchor="middle" dominantBaseline="middle" fontFamily="Montserrat" fontWeight="700" fontSize={groesse / 4.4} fill="#1f4d69">{text}</text>
    </svg>
  );
}

function Kalender({ wochen = 12 }){
  const heuteD = new Date(); const start = new Date(heuteD); start.setDate(start.getDate() - (wochen * 7 - 1));
  const zellen = [];
  for (let i = 0; i < wochen * 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i); const k = tagKey(d);
    const w = D.begleiter[k] ? 3 : D.aktiv[k] > 15 ? 2 : D.aktiv[k] ? 1 : 0;
    zellen.push(<i key={k} className={'kt s' + w} title={d.toLocaleDateString('de-AT') + (D.begleiter[k] ? ' · Lernweg abgeschlossen' : D.aktiv[k] ? ' · gelernt' : '')} />);
  }
  return (
    <>
      <div className="kalender">{zellen}</div>
      <div className="kleg"><i className="kt s0" />kein Eintrag <i className="kt s1" />gelernt <i className="kt s3" />Lernweg abgeschlossen</div>
    </>
  );
}

function Marke({ k }){
  const b = BEREICHE_LERNEN[k.bereich];
  return <div className="modulmarke" style={{ '--mf': b.farbe }}>{b.zeichen} {b.name}{k.unter && k.unter !== b.name ? ' · ' + k.unter : ''}</div>;
}

function Kopf({ ueber, titel, lead }){
  return (
    <>
      {ueber ? <span className="ueberzeile">{ueber}</span> : null}
      <h2 className="abschnitt">{titel}</h2>
      {lead ? <p className="lead">{lead}</p> : null}
    </>
  );
}

const naechstesMuster = () => MUSTER.find(m => !(D.karten['mu:' + m.id] || {}).verstanden) || MUSTER[Math.floor(Math.random() * MUSTER.length)];

/* ---------- HEUTE: Lernweg ---------- */
const SCHRITTE = ['Ankommen', 'Erinnern', 'Entdecken', 'Übertragen', 'Ausklang'];

export function Heute({ onWahl }){
  useLernstand();
  const tag = heute();
  const e = (D.tagebuch[tag] = D.tagebuch[tag] || {});
  if (!e.muster) e.muster = naechstesMuster().id;
  const m = MUSTER.find(x => x.id === e.muster) || MUSTER[0];
  const schritt = e.schritt || 0, fertig = D.begleiter[tag];
  const faellig = faelligeListe().length, s = serie();
  const stunde = new Date().getHours();
  const gruss = stunde < 11 ? 'Guten Morgen' : stunde < 17 ? 'Guten Tag' : 'Guten Abend';
  const geh = n => { e.schritt = n; aendern(); };
  const wisch = useRef(null);

  return (
    <div className="lernraum">
      <section className="heute-kopf">
        <div>
          <span className="ueberzeile">{gruss}</span>
          <h2 className="abschnitt">Ihr Lernweg für heute</h2>
          <p className="lead" style={{ marginBottom: 0 }}>Fünf kleine Schritte, zusammen etwa fünfzehn Minuten. Sie lernen am nachhaltigsten, wenn Sie aus dem Gedächtnis abrufen, selbst formulieren und das Neue sofort mit einer echten Situation verbinden.</p>
        </div>
        <div className="serie"><Ring anteil={Math.min(1, s / 7)} farbe="#c9a227" groesse={92} text={s} /><span>{s === 1 ? 'Tag' : 'Tage'} in Folge</span></div>
      </section>

      <ol className="stepper">
        {SCHRITTE.map((n, i) => (
          <li key={n} className={i < schritt || fertig ? 'erledigt' : i === schritt ? 'aktiv' : ''} onClick={() => geh(i)}><b>{i + 1}</b><span>{n}</span></li>
        ))}
      </ol>

      <article className="karte begleiter"
        onTouchStart={ev => { const t = ev.touches[0]; wisch.current = { x: t.clientX, y: t.clientY }; ev.stopPropagation(); }}
        onTouchEnd={ev => { const w = wisch.current; wisch.current = null; ev.stopPropagation(); if (!w || ev.target.closest('textarea, input')) return; const t = ev.changedTouches[0]; const dx = t.clientX - w.x, dy = t.clientY - w.y; if (Math.abs(dx) > 70 && Math.abs(dy) < 50) { const n = schritt + (dx < 0 ? 1 : -1); if (n >= 0 && n <= 4) geh(n); } }}>
        {fertig && schritt >= 5 ? <Abschluss e={e} onWahl={onWahl} geh={geh} /> : <Schritt i={schritt} e={e} m={m} faellig={faellig} onWahl={onWahl} geh={geh} />}
      </article>

      <div className="zweispalt" style={{ marginTop: 22 }}>
        <div className="karte klein"><span className="label">Ihre letzten zwölf Wochen</span><Kalender /></div>
        <div className="karte klein"><span className="label">Warum dieser Ablauf wirkt</span>
          <ul className="warum">
            <li><b>Ankommen</b> · Ein ruhiger Atem und eine gewählte Haltung richten die Aufmerksamkeit aus. Was im Fokus steht, wird leichter verarbeitet.</li>
            <li><b>Erinnern</b> · Aus dem Gedächtnis abrufen festigt Wissen deutlich stärker als erneutes Lesen, in wachsenden Abständen umso mehr.</li>
            <li><b>Entdecken</b> · Erst selbst vermuten und formulieren, dann vergleichen. Auch eine falsche Vermutung bahnt das Behalten.</li>
            <li><b>Übertragen</b> · Was mit einer eigenen Sitzung oder dem eigenen Körper verbunden wird, bleibt abrufbar.</li>
            <li><b>Ausklang</b> · Ein Satz am Ende bündelt das Gelernte. <a href="#evidenz" onClick={ev => { ev.preventDefault(); onWahl('evidenz'); }}>Zu den Belegen</a></li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function Schritt({ i, e, m, faellig, onWahl, geh }){
  const k = kd('mu:' + m.id);
  const [offen, setOffen] = useState(!!(k.wofuer && k.wofuer.trim()));
  const [atem, setAtem] = useState({ cls: '', text: 'Bereit' });
  const lauf = useRef(null);
  useEffect(() => () => clearTimeout(lauf.current), []);
  useEffect(() => { setOffen(!!(kd('mu:' + m.id).wofuer || '').trim()); }, [m.id]);

  const atmen = () => {
    clearTimeout(lauf.current); let n = 0;
    const phase = ein => { setAtem({ cls: ein ? 'ein' : 'aus', text: ein ? 'einatmen' : 'ausatmen' });
      lauf.current = setTimeout(() => { if (!ein) n++; if (n >= 3) { setAtem({ cls: '', text: 'angekommen' }); return; } phase(!ein); }, ein ? 4000 : 6000); };
    phase(true);
  };
  const Weiter = ({ t = 'Weiter' }) => (
    <div className="aktionen">
      <button className="btn btn-haupt" onClick={() => geh(i + 1)}>{t} →</button>
      {i ? <button className="btn btn-leise" onClick={() => geh(i - 1)}>← Zurück</button> : null}
    </div>
  );

  if (i === 0) return (
    <>
      <span className="schrittnr">Schritt 1 · Ankommen</span>
      <h3 className="titel">Drei Atemzüge, dann eine Haltung</h3>
      <div className="atemfeld">
        <div className={'atemkreis ' + atem.cls}><span>{atem.text}</span></div>
        <div>
          <p>Stellen Sie beide Füße auf den Boden und spüren Sie den Kontakt. Lassen Sie den Atem dem Kreis folgen: vier Sekunden ein, sechs Sekunden aus. Das längere Ausatmen bringt Ruhe in den Körper.</p>
          <button className="btn btn-leise" onClick={atmen}>Atemkreis starten</button>
        </div>
      </div>
      <span className="label" style={{ marginTop: 20 }}>Aus welcher Haltung möchten Sie heute lernen?</span>
      <div className="chips gross">
        {['Neugier', 'Gelassenheit', 'Klarheit', 'Spielfreude', 'Würde', 'Zuversicht'].map(h => (
          <button key={h} className={'hs-chip' + (e.haltung === h ? ' an' : '')} onClick={() => { e.haltung = h; aendern(); }}>{h}</button>
        ))}
      </div>
      <Weiter />
    </>
  );

  if (i === 1) return (
    <>
      <span className="schrittnr">Schritt 2 · Erinnern</span>
      <h3 className="titel">{faellig ? `${faellig} Abruffragen warten auf Sie` : 'Für heute ist alles wiederholt'}</h3>
      <p>{faellig ? 'Antworten Sie aus dem Gedächtnis, bevor Sie aufdecken. Genau die Mühe des Suchens vertieft die Spur.' : 'Wunderbar. Dann gönnen Sie sich eine spielerische Runde, die Muster aus verschiedenen Bereichen mischt.'}</p>
      <div className="aktionen">
        <button className="btn btn-haupt" onClick={() => onWahl('runde')}>Zur Tagesrunde</button>
        <button className="btn btn-leise" onClick={() => onWahl('spiele', 'wofuer')}>Lernspiel: Wofür ist er gut?</button>
      </div>
      <Weiter t="Erledigt, weiter" />
    </>
  );

  if (i === 2) return (
    <>
      <span className="schrittnr">Schritt 3 · Entdecken</span>
      <h3 className="titel">{m.muster}</h3>
      <Marke k={karteVon('mu:' + m.id)} />
      <p style={{ marginTop: 14 }}>Ein Anteil zeigt sich als <b>„{m.anteil_alt}“</b>. Bevor Sie den Vorschlag lesen: Was vermuten Sie, wofür er gut ist? Ihre eigene Vermutung, auch eine ungenaue, macht den Vorschlag danach leichter behaltbar.</p>
      <label className="label" htmlFor="hWofuer">Wofür ist dieser Anteil gut? Was will er schützen?</label>
      <textarea id="hWofuer" placeholder="Er will …" value={k.wofuer || ''} onChange={ev => { k.wofuer = ev.target.value; aendern(); }} />
      <label className="label" htmlFor="hName">Wie würden Sie ihn nach seiner Fähigkeit benennen?</label>
      <input type="text" id="hName" placeholder="der …" value={k.name || ''} onChange={ev => { k.name = ev.target.value; aendern(); }} />
      {!offen ? (
        <div className="aktionen"><button className="btn btn-haupt" onClick={() => setOffen(true)}>Mit dem Vorschlag vergleichen</button></div>
      ) : (
        <div className="hs-block" style={{ marginTop: 18 }}>
          <span className="label">Ursprungsintention</span><div className="kern">{m.ursprungsintention}</div>
          <span className="label" style={{ marginTop: 14 }}>Würdigende Umbenennung</span><div className="kern"><b>{m.anteil_alt}</b> wird zu <b>{m.anteil_neu}</b>. {m.schutzfunktion}</div>
          <div className="aktionen">
            <button className={'btn ' + (k.verstanden ? 'btn-gut' : 'btn-leise')} onClick={() => { k.verstanden = !k.verstanden; k.datum = heute(); aendern(); }}>{k.verstanden ? '✓ Verstanden' : 'Als verstanden markieren'}</button>
            <button className="btn btn-leise" onClick={() => { const rest = MUSTER.filter(x => x.id !== m.id && !(D.karten['mu:' + x.id] || {}).verstanden); const n = (rest.length ? rest : MUSTER)[Math.floor(Math.random() * (rest.length || MUSTER.length))]; e.muster = n.id; aendern(); }}>Anderes Muster</button>
            <button className="btn btn-leise" onClick={() => onWahl('kartei', m.id)}>In der Kartei öffnen</button>
          </div>
        </div>
      )}
      <Weiter />
    </>
  );

  if (i === 3) return (
    <>
      <span className="schrittnr">Schritt 4 · Übertragen</span>
      <h3 className="titel">Wo begegnet Ihnen „{m.anteil_neu}“?</h3>
      <div className="praxis"><span>„{m.embodiment_frage}“</span></div>
      <p style={{ marginTop: 14 }}>Denken Sie an eine konkrete Situation: eine Sitzung, in der dieses Muster sichtbar wurde, oder einen Moment bei Ihnen selbst. Wie würde die würdigende Sicht dort wirken, und welche erste Frage würden Sie stellen?</p>
      <textarea placeholder="In dieser Situation …" value={e.uebertrag || ''} onChange={ev => { e.uebertrag = ev.target.value; aendern(); }} />
      <Weiter />
    </>
  );

  return (
    <>
      <span className="schrittnr">Schritt 5 · Ausklang</span>
      <h3 className="titel">Ein Satz, den Sie mitnehmen</h3>
      <p>Was ist heute ein Stück klarer geworden? Ein Satz genügt.</p>
      <textarea placeholder="Heute nehme ich mit …" value={e.satz || ''} onChange={ev => { e.satz = ev.target.value; aendern(); }} />
      <div className="aktionen">
        <button className="btn btn-haupt" onClick={() => { D.begleiter[heute()] = true; e.schritt = 5; aendern(); }}>Lernweg abschließen ✓</button>
        <button className="btn btn-leise" onClick={() => geh(3)}>← Zurück</button>
      </div>
    </>
  );
}

function Abschluss({ e, onWahl, geh }){
  return (
    <div className="abschluss">
      <div className="konfetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
      <span className="schrittnr">Heute abgeschlossen</span>
      <h3 className="titel">Schön, dass Sie sich diese Zeit genommen haben.</h3>
      {e.satz ? <blockquote className="zitat">„{e.satz}“</blockquote> : null}
      <p>Morgen wartet ein neuer Lernweg. Wenn Sie mögen, vertiefen Sie jetzt noch spielerisch.</p>
      <div className="aktionen">
        <button className="btn btn-haupt" onClick={() => onWahl('spiele')}>Zu den Lernspielen</button>
        <button className="btn btn-leise" onClick={() => onWahl('kartei')}>Kartei der Muster</button>
        <button className="btn btn-leise" onClick={() => geh(0)}>Lernweg noch einmal ansehen</button>
      </div>
    </div>
  );
}

/* ---------- TAGESRUNDE ---------- */
export function Tagesrunde({ onWahl }){
  useLernstand();
  const [runde, setRunde] = useState(() => ({ tag: heute(), liste: faelligeListe(), pos: 0, erledigt: 0 }));
  const [offen, setOffen] = useState(false);
  const [antwort, setAntwort] = useState('');
  let r = runde;
  if (r.tag !== heute() || r.pos >= r.liste.length) {
    const neu = faelligeListe();
    if (neu.length && (r.tag !== heute() || r.pos >= r.liste.length)) { r = { tag: heute(), liste: neu, pos: 0, erledigt: r.tag === heute() ? r.erledigt : 0 }; }
  }
  const f = r.liste[r.pos];
  const kopf = <Kopf titel="Tagesrunde" lead="Erst aus dem Gedächtnis antworten, dann aufdecken und ehrlich einschätzen. Das Abrufen selbst ist das Lernen, die Abstände passen sich Ihrem Stand an." />;
  if (!f || r.pos >= r.liste.length) return (
    <div className="lernraum">{kopf}
      <div className="karte"><h3 className="titel">Für heute ist alles wiederholt.</h3>
        <p>{r.erledigt ? `Sie haben heute ${r.erledigt} Fragen bearbeitet. ` : ''}Die nächsten Fragen stehen morgen bereit. Wenn Sie mögen: ein Lernspiel oder ein Blick in die Kartei.</p>
        <div className="aktionen"><button className="btn btn-haupt" onClick={() => onWahl('spiele')}>Zu den Lernspielen</button><button className="btn btn-leise" onClick={() => onWahl('kartei')}>Kartei der Muster</button></div>
      </div>
    </div>
  );
  const neu = !D.srs[f.key];
  const weiter = wert => {
    bewerten(f, wert);
    const liste = r.liste.slice(); if (wert === 1) liste.push(f);
    setRunde({ ...r, liste, pos: r.pos + 1, erledigt: r.erledigt + 1 }); setOffen(false); setAntwort('');
  };
  return (
    <div className="lernraum">{kopf}
      <article className="karte">
        <div className="zaehler"><span>Frage {r.pos + 1} von {r.liste.length}</span><span className={'badge' + (neu ? ' hell' : '')}>{neu ? 'neu' : 'Wiederholung'}</span><span>{f.k.titel}</span></div>
        <Marke k={f.k} />
        <p className="frage">{f.a.frage}</p>
        <textarea placeholder="Ihre Antwort in eigenen Worten …" value={antwort} onChange={ev => setAntwort(ev.target.value)} />
        {!offen ? (
          <div className="aktionen">
            <button className="btn btn-haupt" onClick={() => setOffen(true)}>Aufdecken</button>
            <button className="btn btn-leise" onClick={() => { const liste = r.liste.slice(); liste.push(liste.splice(r.pos, 1)[0]); setRunde({ ...r, liste }); setAntwort(''); }}>Später</button>
          </div>
        ) : (
          <div>
            <div className="hs-block" style={{ marginTop: 20 }}><span className="label">Kernantwort</span><div className="kern">{f.a.antwort}</div></div>
            <span className="label">Wie gut ist Ihnen der Abruf gelungen?</span>
            <div className="bewertung">
              <button className="btn btn-nochmal" onClick={() => weiter(1)}>Nochmal<small>heute erneut</small></button>
              <button className="btn btn-leise" onClick={() => weiter(2)}>Schwer<small>bald wieder</small></button>
              <button className="btn btn-gut" onClick={() => weiter(3)}>Gut<small>später</small></button>
              <button className="btn btn-haupt" onClick={() => weiter(4)}>Leicht<small>viel später</small></button>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}

/* ---------- LERNSPIELE ---------- */
const SPIELE = [
  ['wofuer', 'Wofür ist er gut?', 'Sie lesen eine Ursprungsintention und finden das Muster dazu. Ähnliche Muster stehen nebeneinander, denn gerade das Unterscheiden schärft den Blick.', '◎'],
  ['paare', 'Alter und neuer Name', 'Jeder Anteil bekommt seinen würdigenden Namen. Fünf Paare, gemischt aus allen Bereichen.', '⇄'],
  ['stimmt', 'Stimmt das?', 'Passt der Satz zur Methode, zum Kriterium oder zum Wirkprinzip? Schnelle Entscheidungen, sofortige Rückmeldung.', '✓✗'],
  ['ordnen', 'Den Prozess ordnen', 'Bringen Sie die Phasen des Utilisations-Prozesses in die richtige Reihenfolge.', '↕'],
  ['erklaeren', 'Erklären Sie es einem Klienten', 'Eine Methode in Alltagssprache fassen, in höchstens drei Sätzen. Wer erklären kann, hat verstanden.', '✎']
];

export function Lernspiele({ start }){
  useLernstand();
  const [sp, setSp] = useState(start || null);
  const [lauf, setLauf] = useState(0);
  useEffect(() => { if (start) setSp(start); }, [start]);
  if (!sp) return (
    <div className="lernraum">
      <Kopf titel="Lernspiele" lead="Kurz, spielerisch, wirksam. Jedes Spiel mischt die Bereiche, damit Sie Unterschiede sicher erkennen lernen." />
      <div className="gitter">
        {SPIELE.map(s => (
          <div key={s[0]} className="kachel spielkachel" role="button" tabIndex={0} onClick={() => setSp(s[0])} onKeyDown={ev => { if (ev.key === 'Enter') setSp(s[0]); }}>
            <span className="spielsymbol">{s[3]}</span><h3>{s[1]}</h3><p>{s[2]}</p>
            <div className="meta">{D.spiele[s[0]] ? `bester Stand: ${D.spiele[s[0]]}` : 'noch nicht gespielt'}</div>
          </div>
        ))}
      </div>
    </div>
  );
  const def = SPIELE.find(s => s[0] === sp);
  const neu = () => setLauf(n => n + 1);
  return (
    <div className="lernraum">
      <div className="brot"><a onClick={() => setSp(null)}>Lernspiele</a> › {def[1]}</div>
      <Kopf titel={def[1]} lead={def[2]} />
      <div className="modell" key={sp + lauf}>
        {sp === 'wofuer' && <SpielWofuer neu={neu} />}
        {sp === 'paare' && <SpielPaare neu={neu} />}
        {sp === 'stimmt' && <SpielStimmt neu={neu} />}
        {sp === 'ordnen' && <SpielOrdnen neu={neu} />}
        {sp === 'erklaeren' && <SpielErklaeren neu={neu} />}
      </div>
    </div>
  );
}

function SpielWofuer({ neu }){
  const RUNDEN = 8;
  const [n, setN] = useState(0), [richtig, setRichtig] = useState(0), [wahl, setWahl] = useState(null);
  const [frage, setFrage] = useState(() => baue());
  function baue(){
    const m = MUSTER[Math.floor(Math.random() * MUSTER.length)];
    const gleich = mischen(MUSTER.filter(x => x.kategorie === m.kategorie && x.id !== m.id)).slice(0, 2);
    const andere = mischen(MUSTER.filter(x => x.kategorie !== m.kategorie)).slice(0, 3 - gleich.length);
    return { m, optionen: mischen([m, ...gleich, ...andere]) };
  }
  if (n >= RUNDEN) {
    const best = rekord('wofuer', `${richtig} von ${RUNDEN}`, (a, b) => parseInt(a) > parseInt(b));
    return (<><h3 className="titel">{richtig} von {RUNDEN} richtig</h3><p>{richtig >= 7 ? 'Sehr sicher unterschieden.' : richtig >= 4 ? 'Ein guter Stand. Die Muster, die gewackelt haben, kommen in der Tagesrunde wieder.' : 'Jede Verwechslung macht die feinen Unterschiede deutlicher. Genau so lernt das Gehirn zu unterscheiden.'}{best ? ' Neuer Bestwert.' : ''}</p><div className="aktionen"><button className="btn btn-haupt" onClick={neu}>Noch eine Runde</button></div></>);
  }
  const { m, optionen } = frage;
  return (
    <>
      <div className="zaehler"><span>Frage {n + 1} von {RUNDEN}</span><span>{richtig} richtig</span></div>
      <div className="balken"><div style={{ width: (n / RUNDEN * 100) + '%' }} /></div>
      <p className="frage" style={{ marginTop: 16 }}>„{m.ursprungsintention}“</p>
      <div className="wahlliste">
        {optionen.map(o => {
          const zu = wahl && o.id === m.id ? ' ok' : wahl === o.id && o.id !== m.id ? ' falsch' : '';
          return <button key={o.id} disabled={!!wahl} className={'paar' + zu} onClick={() => { setWahl(o.id); if (o.id === m.id) setRichtig(x => x + 1); }}><b>{o.muster}</b><small>{o.anteil_alt}</small></button>;
        })}
      </div>
      {wahl ? (
        <>
          <div className={'rueck ' + (wahl === m.id ? 'ok' : 'nein')}>{wahl === m.id ? 'Stimmig. ' : 'Nicht ganz. '}„{m.anteil_alt}“ heißt nach seiner Fähigkeit <b>{m.anteil_neu}</b>.</div>
          <div className="aktionen"><button className="btn btn-haupt" onClick={() => { setN(x => x + 1); setWahl(null); setFrage(baue()); }}>Weiter →</button></div>
        </>
      ) : null}
    </>
  );
}

function SpielPaare({ neu }){
  const [ks] = useState(() => mischen(MUSTER).slice(0, 5));
  const [links] = useState(() => mischen(ks)), [rechts] = useState(() => mischen(ks));
  const [wahl, setWahl] = useState(null), [ok, setOk] = useState([]), [fehler, setFehler] = useState(0), [falsch, setFalsch] = useState(null);
  const [meldung, setMeldung] = useState({ t: 'Wählen Sie links den alten Namen und rechts die würdigende Umbenennung.', c: '' });
  const [fertigMeldung, setFertig] = useState('');
  const klick = (seite, id) => {
    if (ok.includes(id)) return;
    if (seite === 'l') { setWahl(id); return; }
    if (!wahl) { setMeldung({ t: 'Wählen Sie zuerst links einen Anteil.', c: '' }); return; }
    if (id === wahl) {
      const neuOk = [...ok, id]; setOk(neuOk); setWahl(null); setMeldung({ t: 'Stimmig.', c: 'ok' });
      if (neuOk.length === 5) { const best = rekord('paare', `${5 - fehler} von 5 auf Anhieb`, (a, b) => parseInt(a) > parseInt(b)); setFertig(`Alle Paare gefunden. ${fehler ? fehler + ' Umwege, jeder davon hat mitgelernt.' : 'Ohne einen einzigen Umweg.'}${best ? ' Neuer Bestwert.' : ''}`); }
    } else { setFehler(x => x + 1); setFalsch(id); setTimeout(() => setFalsch(null), 450); setMeldung({ t: 'Noch nicht. Fragen Sie sich: Welche Fähigkeit steckt in diesem Anteil?', c: 'nein' }); }
  };
  return (
    <>
      <div className="paare">
        <div>{links.map(m => <button key={m.id} className={'paar l' + (wahl === m.id ? ' wahl' : '') + (ok.includes(m.id) ? ' ok' : '')} style={{ '--mf': '#2f6d92' }} onClick={() => klick('l', m.id)}>{m.anteil_alt}<small style={{ display: 'block', fontFamily: 'Montserrat', fontSize: '.68rem', fontWeight: 600, color: 'var(--grey)' }}>{m.muster}</small></button>)}</div>
        <div>{rechts.map(m => <button key={m.id} className={'paar r' + (ok.includes(m.id) ? ' ok' : '') + (falsch === m.id ? ' falsch' : '')} onClick={() => klick('r', m.id)}>{m.anteil_neu}</button>)}</div>
      </div>
      <div className={'rueck ' + (fertigMeldung ? 'ok' : meldung.c)}>{fertigMeldung ? <b>{fertigMeldung}</b> : meldung.t}</div>
      <div className="aktionen"><button className="btn btn-leise" onClick={neu}>Neue Runde</button></div>
    </>
  );
}

function SpielStimmt({ neu }){
  const RUNDEN = 10;
  const pool = KARTEN.filter(k => ['methoden', 'kriterien', 'prinzip', 'steuer', 'nlp'].includes(k.bereich) && k.kern && k.kern.length < 300);
  const baue = () => { const k = pool[Math.floor(Math.random() * pool.length)], passt = Math.random() < 0.5; const andere = pool.filter(x => x.id !== k.id); return { k, passt, satz: passt ? k.kern : andere[Math.floor(Math.random() * andere.length)].kern }; };
  const [n, setN] = useState(0), [richtig, setRichtig] = useState(0), [q, setQ] = useState(baue), [antw, setAntw] = useState(null);
  if (n >= RUNDEN) {
    const best = rekord('stimmt', `${richtig} von ${RUNDEN}`, (a, b) => parseInt(a) > parseInt(b));
    return (<><h3 className="titel">{richtig} von {RUNDEN} richtig</h3><p>{richtig >= 8 ? 'Sehr sicher unterschieden.' : 'Ein guter Stand. Was gewackelt hat, kommt in der Tagesrunde wieder.'}{best ? ' Neuer Bestwert.' : ''}</p><div className="aktionen"><button className="btn btn-haupt" onClick={neu}>Noch eine Runde</button></div></>);
  }
  const ok = antw !== null && antw === q.passt;
  return (
    <>
      <div className="zaehler"><span>Frage {n + 1} von {RUNDEN}</span><span>{richtig} richtig</span></div>
      <div className="balken"><div style={{ width: (n / RUNDEN * 100) + '%' }} /></div>
      <div style={{ marginTop: 16 }}><Marke k={q.k} /></div>
      <h3 className="titel" style={{ marginTop: 10, fontSize: '1.25rem' }}>{q.k.titel}</h3>
      <p className="frage">„{q.satz}“</p>
      <div className="aktionen">
        <button className="btn btn-gut" disabled={antw !== null} onClick={() => { setAntw(true); if (q.passt) setRichtig(x => x + 1); }}>Passt</button>
        <button className="btn btn-nochmal" disabled={antw !== null} onClick={() => { setAntw(false); if (!q.passt) setRichtig(x => x + 1); }}>Passt nicht</button>
      </div>
      {antw !== null ? (
        <>
          <div className={'rueck ' + (ok ? 'ok' : 'nein')}>{ok ? 'Richtig. ' : 'Nicht ganz. '}{q.passt ? 'Der Satz gehört genau hierher.' : <>Zu „{q.k.titel}“ gehört: „{q.k.kern}“</>}</div>
          <div className="aktionen"><button className="btn btn-haupt" onClick={() => { setN(x => x + 1); setAntw(null); setQ(baue()); }}>Weiter →</button></div>
        </>
      ) : null}
    </>
  );
}

function SpielOrdnen({ neu }){
  const [reihe, setReihe] = useState(() => mischen(PHASEN.map(p => p.nr)));
  const [geprueft, setGeprueft] = useState(null), [versuche, setVersuche] = useState(0), [von, setVon] = useState(null);
  const tausch = (i, j) => { if (j < 0 || j >= reihe.length) return; const r = reihe.slice(); [r[i], r[j]] = [r[j], r[i]]; setReihe(r); setGeprueft(null); };
  const pruefen = () => { const v = versuche + 1; setVersuche(v); const ok = reihe.filter((nr, i) => nr === i + 1).length; setGeprueft(ok); if (ok === PHASEN.length) rekord('ordnen', `${v} ${v === 1 ? 'Versuch' : 'Versuche'}`, (a, b) => parseInt(a) < parseInt(b)); };
  return (
    <>
      <ol className="zeitliste">
        {reihe.map((nr, i) => { const p = PHASEN.find(x => x.nr === nr); const st = geprueft === null ? '' : nr === i + 1 ? ' richtig' : ' falsch';
          return (
            <li key={nr} className={st} draggable onDragStart={() => setVon(i)} onDragOver={ev => ev.preventDefault()} onDrop={ev => { ev.preventDefault(); if (von === null || von === i) return; const r = reihe.slice(); const [x] = r.splice(von, 1); r.splice(i, 0, x); setReihe(r); setVon(null); setGeprueft(null); }}>
              <span className="griff">⋮⋮</span><span className="t">{p.titel}</span>
              <span className="pfeile"><button aria-label="nach oben" onClick={() => tausch(i, i - 1)}>▲</button><button aria-label="nach unten" onClick={() => tausch(i, i + 1)}>▼</button></span>
            </li>
          ); })}
      </ol>
      <div className="aktionen"><button className="btn btn-haupt" onClick={pruefen}>Prüfen</button><button className="btn btn-leise" onClick={neu}>Neu mischen</button></div>
      {geprueft !== null ? (
        <div className={'rueck ' + (geprueft === PHASEN.length ? 'ok' : 'nein')}>
          {geprueft === PHASEN.length ? <><b>Alle {PHASEN.length} Phasen stehen richtig.</b> {versuche === 1 ? 'Auf Anhieb.' : `Nach ${versuche} Versuchen.`}</> : `${geprueft} von ${PHASEN.length} stehen schon an ihrem Platz. Grün bleibt, die anderen dürfen wandern.`}
        </div>
      ) : null}
    </>
  );
}

function SpielErklaeren({ neu }){
  const [k] = useState(() => { const ks = KARTEN.filter(x => x.bereich === 'methoden' || x.bereich === 'prinzip'); return ks[Math.floor(Math.random() * ks.length)]; });
  const eintrag = (D.erklaerungen[k.id] = D.erklaerungen[k.id] || {});
  const [offen, setOffen] = useState(false);
  useLernstand();
  const t = (eintrag.text || '').trim();
  const saetze = t ? t.split(/[.!?]+(\s|$)/).filter(x => x && x.trim()).length : 0;
  const fach = [...new Set(t.match(/\b(Utilisation|Trance|Priming|Embodiment|Präsupposition\w*|Dissoziation|Anteil\w*|Submodalität\w*|Reframing)\b/gi) || [])];
  return (
    <>
      <Marke k={k} />
      <h3 className="titel" style={{ marginTop: 12 }}>{k.titel}</h3>
      <p>Stellen Sie sich einen Klienten vor, der davon noch nie gehört hat. Erklären Sie es ihm in höchstens drei Sätzen, ohne Fachwörter.</p>
      <textarea style={{ minHeight: 120 }} placeholder="Stellen Sie sich vor …" value={eintrag.text || ''} onChange={ev => { eintrag.text = ev.target.value; eintrag.datum = heute(); aendern(); }} />
      <div className="gespeichert">{saetze} {saetze === 1 ? 'Satz' : 'Sätze'}{saetze > 3 ? ' · etwas kürzer wäre leichter' : ''}{fach.length ? ' · Fachwörter: ' + fach.join(', ') : ''}</div>
      <div className="aktionen"><button className="btn btn-haupt" onClick={() => setOffen(true)}>Vergleichen</button><button className="btn btn-leise" onClick={neu}>Andere Methode</button></div>
      {offen ? (
        <>
          <div className="hs-block" style={{ marginTop: 18 }}><span className="label">Kernaussage</span><div className="kern">{k.kern}</div></div>
          <span className="label">Wie verständlich war Ihre Erklärung?</span>
          <div className="chips gross">
            {['noch holprig', 'brauchbar', 'klar', 'glasklar'].map((x, i) => (
              <button key={x} className={'hs-chip' + (eintrag.klar === i + 1 ? ' an' : '')} onClick={() => { eintrag.klar = i + 1; if (i >= 2) { const kk = kd(k.id); kk.verstanden = true; kk.datum = heute(); } aendern(); }}>{x}</button>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}

/* ---------- FORTSCHRITT ---------- */
export function Fortschritt({ onWahl }){
  useLernstand();
  const muster = MUSTER.length, verst = MUSTER.filter(m => (D.karten['mu:' + m.id] || {}).verstanden).length;
  const fragen = alleFragen().length, srs = Object.values(D.srs), neu = fragen - srs.length;
  const lernend = srs.filter(s => (s.iv || 0) < 7).length, fest = srs.filter(s => (s.iv || 0) >= 7).length;
  const eigene = Object.values(D.karten).filter(x => (x.wofuer || '').trim()).length + Object.values(D.erklaerungen).filter(x => (x.text || '').trim()).length;
  const tage = Object.keys(D.begleiter).length, s = serie();
  const proBereich = Object.entries(BEREICHE_LERNEN).map(([id, b]) => {
    const fs = alleFragen().filter(f => f.k.bereich === id); const g = fs.filter(f => D.srs[f.key] && D.srs[f.key].iv >= 1).length;
    return { id, b, g, n: fs.length };
  });
  return (
    <div className="lernraum">
      <Kopf titel="Fortschritt" lead="Was Sie sich schon zu eigen gemacht haben. Jede Zahl steht für Arbeit, die Sie geleistet haben." />
      <div className="kennzahlen">
        <div><Ring anteil={verst / muster} farbe="#2f6d92" groesse={110} text={Math.round(verst / muster * 100) + '%'} /><span>{verst} von {muster} Mustern verstanden</span></div>
        <div><Ring anteil={Math.min(1, s / 7)} farbe="#c9a227" groesse={110} text={s} /><span>Tage in Folge</span></div>
        <div><Ring anteil={Math.min(1, eigene / muster)} farbe="#006f6a" groesse={110} text={eigene} /><span>eigene Formulierungen</span></div>
        <div><Ring anteil={Math.min(1, tage / 30)} farbe="#b65c43" groesse={110} text={tage} /><span>Lernwege abgeschlossen</span></div>
      </div>
      <div className="karte" style={{ marginTop: 22 }}><span className="label">Gedächtnis-Stufen der {fragen} Abruffragen</span>
        <div className="stufen">
          {[['neu', neu, '#dfe6ea', ''], ['im Aufbau', lernend, '#9cc9df', ''], ['gefestigt', fest, '#006f6a', '#fff']].map(([t, z, bg, c]) => z ? <div key={t} style={{ flex: z, background: bg, color: c || 'inherit' }} title={`${t}: ${z}`}>{z / fragen > 0.12 ? `${t} ${z}` : ''}</div> : null)}
        </div>
        <div className="kleg" style={{ marginTop: 6 }}><i className="kt" style={{ background: '#dfe6ea' }} />neu {neu} <i className="kt s1" />im Aufbau {lernend} <i className="kt s3" />gefestigt {fest}</div>
        <p className="hinweis">„Gefestigt“ heißt: Die nächste Wiederholung liegt mindestens eine Woche entfernt.</p>
      </div>
      <h3 className="unterkopf">Bereiche</h3>
      <div className="gitter">
        {proBereich.map(({ id, b, g, n }) => (
          <div key={id} className="kachel modring" style={{ '--mf': b.farbe }} role="button" tabIndex={0} onClick={() => onWahl(b.tab)}>
            <Ring anteil={n ? g / n : 0} farbe={b.farbe} groesse={72} text={`${g}/${n}`} />
            <div><span className="nr"><span className="msym">{b.zeichen}</span> geübt</span><h3>{b.name}</h3></div>
          </div>
        ))}
      </div>
      <div className="karte" style={{ marginTop: 22 }}><span className="label">Lernkalender</span><Kalender wochen={16} /></div>
    </div>
  );
}

/* ---------- EVIDENZ ---------- */
const BELEGE = [
  ['Abrufen statt Wiederlesen', 'Wer Wissen aktiv aus dem Gedächtnis holt, behält es deutlich länger als beim erneuten Lesen. Der Effekt ist einer der am besten gesicherten der Lernforschung, auch im Unterricht und bei Erwachsenen.', 'Roediger & Karpicke 2006; Adesope, Trevisan & Sundararajan 2017; Yang u. a. 2021, Psychological Bulletin', 'gut belegt', 'Tagesrunde, Schritt 2'],
  ['Verteilte Wiederholung', 'Wiederholungen mit wachsenden Abständen führen zu dauerhafterem Behalten als gebündeltes Üben am Stück.', 'Cepeda u. a. 2006, Psychological Bulletin; Latimier, Peyre & Ramus 2021, Educational Psychology Review', 'gut belegt', 'Tagesrunde: Abstände von zehn Minuten bis zu mehreren Wochen'],
  ['Verschränktes Üben', 'Wer ähnliche Kategorien gemischt übt, lernt sie besser zu unterscheiden. Der Vorteil ist am größten, wenn sich die Dinge ähnlich sehen, wie Muster aus derselben Kategorie.', 'Brunmair & Richter 2019, Psychological Bulletin', 'gut belegt, abhängig vom Material', 'Lernspiel „Wofür ist er gut?“, gemischte Tagesrunde'],
  ['Selbst erzeugen', 'Selbst formulierte Antworten werden besser behalten als gelesene.', 'Slamecka & Graf 1978; Bertsch u. a. 2007, Memory & Cognition', 'gut belegt', 'Schritt 3: erst vermuten, dann vergleichen'],
  ['Vorfragen und Vermuten', 'Wer vor dem Lernen eine Frage beantwortet, auch falsch, behält die richtige Antwort danach besser.', 'Richland, Kornell & Kao 2009; Pan & Carpenter 2023, Educational Psychology Review', 'gut belegt', 'Schritt 3: Vermutung vor dem Vorschlag'],
  ['Erklären in eigenen Worten', 'Sich selbst oder anderen etwas erklären vertieft das Verständnis.', 'Dunlosky u. a. 2013, Psychological Science in the Public Interest', 'mittel belegt', 'Lernspiel „Erklären Sie es einem Klienten“'],
  ['Sicherheitsurteil nach dem Abruf', 'Die ehrliche Einschätzung des eigenen Abrufs steuert, wann eine Frage wiederkommt. Gerade sicher geglaubte Irrtümer werden nach Rückmeldung gut korrigiert.', 'Butterfield & Metcalfe 2001 (Hyperkorrektur); Metcalfe 2017, Annual Review of Psychology', 'gut belegt', 'Bewertung „Nochmal, Schwer, Gut, Leicht“'],
  ['Priming und Einstimmung', 'Gut gesichert ist, dass bereits Aktiviertes schneller verarbeitet wird (semantisches und Wiederholungspriming). Unsicher ist dagegen die Wirkung beiläufiger Reize auf späteres Verhalten: Viele bekannte Befunde dazu ließen sich nicht wiederholen. Die App nutzt deshalb die gesicherte Seite: Aufmerksamkeit bewusst ausrichten und Vorwissen aktivieren.', 'Meyer & Schvaneveldt 1971; Doyen u. a. 2012; Mac Giolla u. a., Meta-Psychology; Dai u. a. 2023, Psychological Bulletin', 'gemischt: kognitiv gut belegt, verhaltensbezogen unsicher', 'Schritt 1: Atem und gewählte Haltung'],
  ['Freude und Wirksamkeitserleben', 'Kleine, sichtbare Fortschritte und erlebte Kompetenz stärken die Motivation, dranzubleiben.', 'Ryan & Deci 2000 (Selbstbestimmungstheorie)', 'gut belegt als Motivationsmodell', 'Ringe, Lernkalender, Bestwerte ohne Wettbewerb']
];
export function Evidenz(){
  return (
    <div className="lernraum">
      <Kopf titel="Evidenz" lead="Worauf der Aufbau dieser App beruht. Jede Lernform ist mit der Forschungslage verbunden, und wo die Lage unsicher ist, steht das dabei." />
      <div className="gitter evidenzgitter">
        {BELEGE.map(b => (
          <div key={b[0]} className="kachel" style={{ cursor: 'default' }}>
            <span className="nr">{b[3]}</span><h3>{b[0]}</h3><p>{b[1]}</p>
            <div className="meta"><b>In der App:</b> {b[4]}</div>
            <div className="meta">{b[2]}</div>
          </div>
        ))}
      </div>
      <p className="hinweis" style={{ marginTop: 18 }}>Die Wirksamkeit hypnosystemischer Methoden selbst ist praxisbewährt, die empirische Forschung dazu ist dünn. Die Lernformen dieser App betreffen das Behalten und Anwenden des Wissens, nicht die Wirksamkeit der Methoden in der Sitzung.</p>
    </div>
  );
}
