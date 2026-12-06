import { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';
import './hs.css';
import './pq-hs.css';
import './hero-kompakt.css';
import './standard.css';
import Kartei from './components/Kartei.jsx';
import SteuerpositionUeben from './components/SteuerpositionUeben.jsx';
import UtilisationsBegleiter from './components/UtilisationsBegleiter.jsx';
import QualitaetsCheck from './components/QualitaetsCheck.jsx';
import MeinFokus from './components/MeinFokus.jsx';
import Methodenbox from './components/Methodenbox.jsx';
import NLPGlossar from './components/NLPGlossar.jsx';
import ChakrenAffirmationen from './components/ChakrenAffirmationen.jsx';
import LanglotzSSI from './components/LanglotzSSI.jsx';
import Modelle from './components/Modelle.jsx';
import Wirkprinzipien from './components/Wirkprinzipien.jsx';
import Ressourcen from './components/Ressourcen.jsx';
import FokusKompass from './components/FokusKompass.jsx';
import Videothek from './components/Videothek.jsx';
import SinnPopup from './components/SinnPopup.jsx';
import { Heute, Tagesrunde, Lernspiele, Fortschritt, Evidenz } from './lernen/Lernen.jsx';
import { MUSTER, alleFragen } from './lernen/inhalt.js';
import { D, useLernstand, faelligeListe } from './lernen/speicher.js';
import METHODEN_DATA from './data/methodenbox.json';
import { searchGlobal } from './searchIndex.js';
import logo from './assets/logo_mental.png';

// ---------------------------------------------------------------
// Aufbau strikt nach hypnosystemik.mentaltraining.at:
// Kopf im Stahlblau-Verlauf mit Kennzahlen und zwei Hauptknöpfen,
// Pillen-Navigation nach Lernweg gegliedert, schwebende Seitenleiste
// (ab 1360 px dauerhaft), goldener Knopf für das Werkzeug in der Sitzung.
// ---------------------------------------------------------------

const TABS = [
  ['heute', 'Heute', 'Ihr Lernweg in fünf Schritten.'],
  ['runde', 'Tagesrunde', 'Abrufen in wachsenden Abständen.'],
  ['spiele', 'Lernspiele', 'Unterscheiden, zuordnen, erklären.'],
  ['kartei', 'Kartei der Muster', 'Ursprungsintent, Schutzfunktion und würdigende Umbenennung jedes Anteils.'],
  ['steuerposition', 'Steuerposition üben', 'Die Haltung einüben, aus der heraus Sie steuern.'],
  ['pruefung', 'Qualitäts-Check', 'Zehn Kriterien, mit freundlichem Blick auf die eigene Sitzung angewendet.'],
  ['wirkprinzipien', 'Wirkprinzipien', 'Wie Erleben entsteht, nach Gunther Schmidt und Milton Erickson, wissenschaftlich eingeordnet.'],
  ['methodenbox', 'Methodenbox', 'Interventionen, nach ihrem Zweck geordnet.'],
  ['nlp', 'NLP-Techniken', 'Die wirksamsten Techniken, knapp erklärt.'],
  ['langlotz', 'Ero Langlotz · SSI', 'Abgrenzung und die Verbindung zum wahren Selbst.'],
  ['modelle', 'Weitere Modelle', 'EMDR, ACT, Schematherapie und Inner Game.'],
  ['chakren', 'Chakren-Affirmationen', 'Sätze, die den Körper als Ressource ansprechen.'],
  ['ressourcen', 'Ressourcen', 'Bilder und Videos, die hilfreiche Zustände wachrufen.'],
  ['videothek', 'Videothek', 'Ausgewählte Vorträge und Reihen.'],
  ['fokus', 'Mein Fokus', 'Ihre Vision, Ihr Muster, Ihre Startpunkte.'],
  ['fokuskompass', 'Fokus-Kompass', 'Ein Thema klären und den nächsten Schritt finden.'],
  ['fortschritt', 'Fortschritt', 'Was Sie sich zu eigen gemacht haben.'],
  ['evidenz', 'Evidenz', 'Worauf der Lernaufbau beruht.'],
  ['begleiter', 'Utilisations-Begleiter', 'Vom gezeigten Muster zum Ursprungsintent, Schritt für Schritt im Gespräch.']
];
const GRUPPEN = [
  ['Täglich üben', ['heute', 'runde', 'spiele']],
  ['In die Praxis', ['kartei', 'steuerposition', 'pruefung']],
  ['Wissen erkunden', ['wirkprinzipien', 'methodenbox', 'nlp', 'langlotz', 'modelle', 'chakren']],
  ['Material und eigener Raum', ['ressourcen', 'videothek', 'fokus', 'fokuskompass']],
  ['Rückblick', ['fortschritt', 'evidenz']]
];
const NAME = Object.fromEntries(TABS.map(t => [t[0], t[1]]));
const KURZ = Object.fromEntries(TABS.map(t => [t[0], t[2]]));
const GRUPPE = Object.fromEntries(GRUPPEN.flatMap(g => g[1].map(id => [id, g[0]])));
const REIHENFOLGE = GRUPPEN.flatMap(g => g[1]);
const LERNTABS = ['heute', 'runde', 'spiele', 'fortschritt', 'evidenz'];

function lies(k){ try { return localStorage.getItem(k); } catch { return null; } }
function schreib(k, v){ try { localStorage.setItem(k, v); } catch { /* ohne Speicher */ } }
const ausHash = () => { const h = (typeof location !== 'undefined' ? location.hash.replace(/^#\/?/, '') : '').split('/')[0]; return NAME[h] ? h : 'heute'; };

function torAktion(a){
  const k = document.getElementById('zt-knopf'); if (!k) return;
  k.click();
  setTimeout(() => { const b = document.querySelector('#zt-menue [data-a="' + a + '"]'); if (b) b.click(); }, 0);
}

function App(){
  useLernstand();
  const [tab, setTabRoh] = useState(ausHash);
  const [param, setParam] = useState(null);
  const [jump, setJump] = useState(null);
  const [slOffen, setSlOffen] = useState(false);
  const [erklOffen, setErklOffen] = useState(() => lies('pq_hero_erkl') === '1');
  const [breit, setBreit] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1360px)').matches);
  const [fest, setFest] = useState(() => { const v = lies('pq_sl'); return v === null ? true : v === '1'; });
  const [istAdmin, setIstAdmin] = useState(false);
  const [hatTor, setHatTor] = useState(false);
  const [suche, setSuche] = useState(false);
  const [q, setQ] = useState('');
  const [tief, setTief] = useState(false);
  const [besuch, setBesuch] = useState(0);
  const wisch = useRef(null);
  const navRef = useRef(null);

  const geh = useCallback((id, p = null) => {
    setParam(p); setSlOffen(false); setBesuch(n => n + 1);
    if (id === 'kartei' && p) setJump({ tab: 'kartei', openId: p, nonce: Date.now() });
    if (location.hash.replace(/^#\/?/, '') !== id) location.hash = '#' + id; else setTabRoh(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const f = () => setTabRoh(ausHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1360px)');
    const f = () => setBreit(mq.matches);
    mq.addEventListener('change', f); return () => mq.removeEventListener('change', f);
  }, []);
  const angeheftet = breit && fest;
  useEffect(() => { document.body.classList.toggle('sl-fest', angeheftet); }, [angeheftet]);
  useEffect(() => { document.body.classList.toggle('eingestiegen', tab !== 'heute'); }, [tab]);
  useEffect(() => {
    const f = () => { setTief(window.scrollY > 600); document.body.classList.toggle('gescrollt', window.scrollY > 320); };
    window.addEventListener('scroll', f, { passive: true }); f();
    return () => window.removeEventListener('scroll', f);
  }, []);
  useEffect(() => {
    const pruefe = () => { setHatTor(!!window.ZUGANGSTOR); setIstAdmin(!!(window.ZUGANGSTOR && window.ZUGANGSTOR.istAdmin)); };
    pruefe(); document.addEventListener('zugangstor:bereit', pruefe);
    const t = setTimeout(pruefe, 1500);
    return () => { document.removeEventListener('zugangstor:bereit', pruefe); clearTimeout(t); };
  }, []);
  useEffect(() => {
    const f = e => { if (e.key === 'Escape') { setSlOffen(false); setSuche(false); } };
    document.addEventListener('keydown', f); return () => document.removeEventListener('keydown', f);
  }, []);
  // aktive Pille in der waagrechten Leiste sichtbar halten
  useEffect(() => {
    const c = navRef.current; if (!c) return; const b = c.querySelector('button.active'); if (!b) return;
    c.scrollLeft = b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2;
  }, [tab]);

  // Wischen am Handy und Tablet: nach links zum nächsten Bereich, nach rechts zum vorigen.
  function wischStart(e){
    const z = e.target;
    if (z.closest('input, textarea, select, .chip-grid, .wf-nowisch, [data-nowisch], .paare, .zeitliste')) { wisch.current = null; return; }
    let el = z;
    while (el && el !== e.currentTarget) { if (el.scrollWidth > el.clientWidth + 4 && getComputedStyle(el).overflowX !== 'visible') { wisch.current = null; return; } el = el.parentElement; }
    const t = e.touches[0]; wisch.current = { x: t.clientX, y: t.clientY, zeit: Date.now() };
  }
  function wischEnde(e){
    const w = wisch.current; wisch.current = null; if (!w) return;
    const t = e.changedTouches[0]; const dx = t.clientX - w.x; const dy = t.clientY - w.y;
    if (Math.abs(dx) < 90 || Math.abs(dy) > 45 || Date.now() - w.zeit > 700) return;
    const i = REIHENFOLGE.indexOf(tab); if (i < 0) return;
    const n = dx < 0 ? Math.min(REIHENFOLGE.length - 1, i + 1) : Math.max(0, i - 1);
    if (n !== i) geh(REIHENFOLGE[n]);
  }

  function goToResult(r){
    setJump({ tab: r.tab, openId: r.openId || null, openNr: r.openNr || null, openView: r.openView || null, openThemaId: r.openThemaId || null, nonce: Date.now() });
    setSuche(false); setQ(''); geh(r.tab);
  }

  const zumStart = () => { if (tab !== 'heute') geh('heute'); else window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const slKnopf = () => {
    if (breit) { const neu = !fest; schreib('pq_sl', neu ? '1' : '0'); setFest(neu); setSlOffen(false); }
    else setSlOffen(o => !o);
  };

  const jumpForTab = jump && jump.tab === tab ? jump : null;
  const tabKey = jumpForTab ? tab + '-jump-' + jumpForTab.nonce : tab;
  const treffer = q ? searchGlobal(q) : [];
  const verst = MUSTER.filter(m => (D.karten['mu:' + m.id] || {}).verstanden).length;
  const faellig = faelligeListe().filter(f => D.srs[f.key]).length;
  const i = REIHENFOLGE.indexOf(tab);
  const vorher = i > 0 ? REIHENFOLGE[i - 1] : null, nachher = i >= 0 && i < REIHENFOLGE.length - 1 ? REIHENFOLGE[i + 1] : null;
  const leisteSichtbar = slOffen || angeheftet;

  return (
    <>
      <header className="hero klickbar" title="Zur Startseite" onClick={e => { if (e.target.closest('button, a, input')) return; zumStart(); }}>
        <div className="kopfaktion">
          {istAdmin ? <button type="button" onClick={() => window.ZUGANGSTOR.zugaenge()}>+ Zugänge</button> : null}
          {hatTor ? <><button type="button" onClick={() => torAktion('pw')}>Passwort ändern</button><button type="button" onClick={() => torAktion('ab')}>Abmelden</button></> : null}
        </div>
        <div className="wrap">
          <span className="privathinweis">Privater Lern- und Arbeitsraum · nur für Sie</span>
          <div className="herokopf-zeile">
            <div className="herokopf"><img className="logo" src={logo} alt="Mental Training" /><h1>Prozessqualität</h1><SinnPopup /></div>
            <div className="hero-knoepfe">
              <button className={'bu-hero' + (tab === 'kartei' ? ' an' : '')} type="button" onClick={() => geh('kartei')}><span className="bu-sym">◎</span><span><b>Kartei der Muster</b><small>{MUSTER.length} Anteile, würdigend benannt</small></span></button>
              <button className={'sb-hero' + (tab === 'begleiter' ? ' an' : '')} type="button" onClick={() => geh('begleiter')}><span className="sb-sym">◈</span><span><b>Utilisations-Begleiter</b><small>Schritt für Schritt im Gespräch</small></span></button>
            </div>
          </div>
          <button type="button" className="hero-erkl-knopf" aria-expanded={erklOffen} aria-controls="hero-erklaerung" onClick={() => setErklOffen(o => { schreib('pq_hero_erkl', o ? '0' : '1'); return !o; })}>
            <span className="hero-erkl-pfeil" aria-hidden="true">▸</span> Worum es hier geht
          </button>
          <div id="hero-erklaerung" className="hero-erklaerung" hidden={!erklOffen}>
          <p className="claim">Ihr Lern- und Arbeitsraum für hypnosystemisch saubere Prozessführung. Hier lernen Sie, jedes Muster als besten bisher verfügbaren Lösungsversuch zu würdigen, seinen positiven Ursprungsintent zu erkennen und den Anteil nach seiner Fähigkeit neu zu benennen.</p>
          <p className="claim pq-claim2">Sie üben die Steuerposition, aus der heraus Sie Sitzungen ruhig und klar führen. Während des Gesprächs begleitet Sie der Utilisations-Begleiter Schritt für Schritt, danach prüfen Sie Ihre Sitzung mit freundlichem Blick anhand von zehn Kriterien. Ein täglicher Lernweg von etwa fünfzehn Minuten verankert das Wissen dauerhaft: abrufen, in wachsenden Abständen wiederholen, selbst formulieren und in die eigene Praxis übertragen.</p>
          </div>
          <div className="hero-zeile">
            <div className="kennz">
              <button type="button" title="Alle Muster in der Kartei" onClick={() => geh('kartei')}><b>{MUSTER.length}</b><span>Muster</span></button>
              <button type="button" title="Die Methodenbox" onClick={() => geh('methodenbox')}><b>{METHODEN_DATA.elemente.length}</b><span>Methoden</span></button>
              <button type="button" title="Der Qualitäts-Check" onClick={() => geh('pruefung')}><b>10</b><span>Kriterien</span></button>
              <button type="button" title="Zur Tagesrunde" onClick={() => geh('runde')}><b>{alleFragen().length}</b><span>Abruffragen</span></button>
              <button type="button" title="Ihr Fortschritt" onClick={() => geh('fortschritt')}><b>{verst}</b><span>Verstanden</span></button>
            </div>
          </div>
        </div>
      </header>

      <nav className="haupt" aria-label="Bereiche">
        <div className="inner" ref={navRef}>
          <button className="nav-home" type="button" aria-label="Zur Startseite" onClick={zumStart}><img src={logo} alt="" /></button>
          {GRUPPEN.map((g, gi) => [
            gi ? <span key={'t' + gi} className="nav-trenn" aria-hidden="true" /> : null,
            ...g[1].map(id => (
              <button key={id} type="button" data-tab={id} title={g[0]} className={tab === id ? 'active' : ''} onClick={() => geh(id)}>
                {NAME[id]}{id === 'runde' && faellig ? <span className="zahl">{faellig}</span> : null}
              </button>
            ))
          ])}
          <span className="nav-trenn" aria-hidden="true" />
          <button type="button" className={'pq-suchknopf' + (suche ? ' active' : '')} onClick={() => setSuche(s => !s)} aria-expanded={suche}>⌕ Suchen</button>
        </div>
      </nav>

      <main className="hs-main" onTouchStart={wischStart} onTouchEnd={wischEnde}>
        <div className="wrap ansicht" key={tab}>
          {suche ? (
            <div className="pq-suche">
              <input type="search" autoFocus placeholder="Alles durchsuchen: Muster, Methode, Reframing, Phase …" value={q} onChange={e => setQ(e.target.value)} aria-label="Alles durchsuchen" />
              {q ? (
                <div className="pq-treffer">
                  {treffer.length === 0 ? <p className="hinweis">Keine Treffer. Vielleicht passt ein verwandter Begriff.</p> :
                    treffer.map(r => (
                      <button key={r.key} type="button" className="liste-karte" onClick={() => goToResult(r)}>
                        <div className="t"><b>{r.titel}</b><small>{r.kontext}</small><span className="pq-snippet">{r.snippet}</span></div>
                      </button>
                    ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {!LERNTABS.includes(tab) ? (
            <div className="pq-kopf">
              <span className="ueberzeile">{tab === 'begleiter' ? 'Während der Sitzung' : GRUPPE[tab]}</span>
              <h2 className="abschnitt">{NAME[tab]}</h2>
              <p className="lead">{KURZ[tab]}</p>
            </div>
          ) : null}

          {tab === 'heute' && <Heute onWahl={geh} />}
          {tab === 'runde' && <Tagesrunde onWahl={geh} />}
          {tab === 'spiele' && <Lernspiele start={param} key={'sp' + (param || '') + besuch} />}
          {tab === 'fortschritt' && <Fortschritt onWahl={geh} />}
          {tab === 'evidenz' && <Evidenz />}
          {tab === 'begleiter' && <div className="pq-baustein"><UtilisationsBegleiter /></div>}
          {tab === 'steuerposition' && <div className="pq-baustein"><SteuerpositionUeben /></div>}
          {tab === 'kartei' && <div className="pq-baustein"><Kartei key={tabKey} initialOpenId={jumpForTab ? jumpForTab.openId : undefined} initialAnsicht={jumpForTab ? jumpForTab.openView : undefined} /></div>}
          {tab === 'wirkprinzipien' && <div className="pq-baustein"><Wirkprinzipien key={tabKey} initialThemaId={jumpForTab ? jumpForTab.openThemaId : undefined} initialOpenId={jumpForTab ? jumpForTab.openId : undefined} initialOpenNr={jumpForTab ? jumpForTab.openNr : undefined} /></div>}
          {tab === 'pruefung' && <div className="pq-baustein"><QualitaetsCheck /></div>}
          {tab === 'methodenbox' && <div className="pq-baustein"><Methodenbox key={tabKey} initialOpenId={jumpForTab ? jumpForTab.openId : undefined} /></div>}
          {tab === 'nlp' && <div className="pq-baustein"><NLPGlossar key={tabKey} initialOpenId={jumpForTab ? jumpForTab.openId : undefined} /></div>}
          {tab === 'chakren' && <div className="pq-baustein"><ChakrenAffirmationen /></div>}
          {tab === 'langlotz' && <div className="pq-baustein"><LanglotzSSI key={tabKey} initialOpenId={jumpForTab ? jumpForTab.openId : undefined} /></div>}
          {tab === 'modelle' && <div className="pq-baustein"><Modelle key={tabKey} initialThemaId={jumpForTab ? jumpForTab.openThemaId : undefined} initialOpenId={jumpForTab ? jumpForTab.openId : undefined} initialOpenNr={jumpForTab ? jumpForTab.openNr : undefined} /></div>}
          {tab === 'ressourcen' && <div className="pq-baustein"><Ressourcen /></div>}
          {tab === 'videothek' && <div className="pq-baustein"><Videothek key={tabKey} initialSammlungId={jumpForTab ? jumpForTab.openId : undefined} /></div>}
          {tab === 'fokus' && <div className="pq-baustein"><MeinFokus /></div>}
          {tab === 'fokuskompass' && <div className="pq-baustein"><FokusKompass /></div>}

          {tab !== 'heute' ? (
            <nav className="blaettern" aria-label="Bereiche blättern">
              {vorher ? <button type="button" className="btn btn-leise" onClick={() => geh(vorher)}>← {NAME[vorher]}</button> : <span />}
              <button type="button" className="btn btn-leise" onClick={zumStart}>Zur Startansicht</button>
              {nachher ? <button type="button" className="btn btn-leise" onClick={() => geh(nachher)}>{NAME[nachher]} →</button> : <span />}
            </nav>
          ) : null}
        </div>
      </main>

      <footer>Utilisations-Kanon · Steuerposition-Methodik · Lernaufbau nach gesicherten Befunden der Lern- und Gedächtnisforschung.<br /><a href="https://www.mentaltraining.at" target="_blank" rel="noopener noreferrer">www.mentaltraining.at</a></footer>

      <button className={'sl-knopf' + (leisteSichtbar ? ' offen' : '')} type="button" aria-label="Inhalte öffnen" aria-expanded={leisteSichtbar} onClick={slKnopf}><i><span /><span /><span /></i><em>Inhalte</em></button>
      <button className={'sb-schwebe' + (tab === 'begleiter' ? ' an' : '')} type="button" aria-label="Utilisations-Begleiter öffnen" onClick={() => geh('begleiter')}><span className="sb-sym">◈</span><em>Begleiter</em></button>
      {slOffen && !angeheftet ? <div className="sl-schleier" onClick={() => setSlOffen(false)} /> : null}
      <aside className={'seitenleiste' + (leisteSichtbar ? ' offen' : '')} aria-label="Inhalte">
        <div className="sl-kopf">
          <a className="sl-start" href="#heute" title="Zur Startansicht" onClick={e => { e.preventDefault(); zumStart(); setSlOffen(false); }}><img src={logo} alt="" /><b>Prozessqualität</b></a>
          <button type="button" aria-label="Schließen" onClick={() => { if (breit) { schreib('pq_sl', '0'); setFest(false); } setSlOffen(false); }}>×</button>
        </div>
        <a className={'sl-sb' + (tab === 'begleiter' ? ' an' : '')} href="#begleiter" onClick={e => { e.preventDefault(); geh('begleiter'); }}><span className="sb-sym">◈</span><span><b>Utilisations-Begleiter</b><small>Schritt für Schritt im Gespräch</small></span></a>
        {GRUPPEN.map(g => [
          <div key={'g' + g[0]} className="sl-gruppe">{g[0]}</div>,
          ...g[1].map(id => <a key={id} className={'sl-link' + (tab === id ? ' an' : '')} href={'#' + id} onClick={e => { e.preventDefault(); geh(id); }}>{NAME[id]}{id === 'runde' && faellig ? <span className="sl-zahl">{faellig}</span> : null}</a>)
        ])}
        {istAdmin ? [<div key="ga" className="sl-gruppe">Verwaltung</div>, <a key="zg" className="sl-link" href="#zugaenge" onClick={e => { e.preventDefault(); window.ZUGANGSTOR.zugaenge(); }}>+ Zugänge freigeben</a>] : null}
      </aside>
      {tief ? <button className="nach-oben" type="button" aria-label="Nach oben" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button> : null}
    </>
  );
}

export default App;
