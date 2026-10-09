// Lernstoff der Prozessqualität: aus den vorhandenen Bausteinen werden Lernkarten mit Abruffragen.
// Jede Karte gehört zu einem Bereich (Farbe und Zeichen wie die Module der Hypnosystemik-App).
import MUSTER_DATA from '../data/muster.json';
import METHODEN_DATA from '../data/methodenbox.json';
import NLP_DATA from '../data/nlp-glossar.json';
import LANGLOTZ_DATA from '../data/langlotz-ssi.json';
import GRUNDLAGEN_DATA from '../data/theoretische-grundlagen.json';
import PROZESS_DATA from '../data/utilisationsprozess.json';
import STEUER_DATA from '../data/steuerposition-ueben.json';
import { KRITERIEN } from '../data/kriterien.js';

export const BEREICHE_LERNEN = {
  muster:    { name: 'Muster und Anteile', farbe: '#2f6d92', zeichen: '◎', tab: 'kartei' },
  kriterien: { name: 'Zehn Kriterien', farbe: '#c9a227', zeichen: '✦', tab: 'pruefung' },
  methoden:  { name: 'Methodenbox', farbe: '#1f9aa6', zeichen: '⌘', tab: 'methodenbox' },
  prinzip:   { name: 'Wirkprinzipien', farbe: '#4f8f5f', zeichen: '◉', tab: 'wirkprinzipien' },
  steuer:    { name: 'Steuerposition', farbe: '#006f6a', zeichen: '⚭', tab: 'steuerposition' },
  nlp:       { name: 'NLP-Techniken', farbe: '#6a5acd', zeichen: '∿', tab: 'nlp' },
  langlotz:  { name: 'Ero Langlotz · SSI', farbe: '#8e6c9e', zeichen: '❦', tab: 'langlotz' }
};

const kurz = (t, n = 330) => { const s = String(t || '').trim(); if (s.length <= n) return s; const c = s.slice(0, n); const p = Math.max(c.lastIndexOf('. '), c.lastIndexOf('; ')); return (p > 120 ? c.slice(0, p + 1) : c.replace(/\s+\S*$/, '') + ' …'); };

export const MUSTER = MUSTER_DATA.muster;

const karten = [];

MUSTER.forEach(m => karten.push({
  id: 'mu:' + m.id, bereich: 'muster', titel: m.muster, unter: m.kategorie, ref: m.id,
  alt: m.anteil_alt, neu: m.anteil_neu,
  kern: m.ursprungsintention, schutz: m.schutzfunktion, praxis: m.embodiment_frage, wuerdigung: m.wuerdigung,
  abruf: [
    { frage: `Wofür ist „${m.anteil_alt}“ eigentlich gut? Welche Ursprungsintention trägt das Muster „${m.muster}“?`, antwort: m.ursprungsintention },
    { frage: `Wie heißt „${m.anteil_alt}“, wenn Sie ihn nach seiner Fähigkeit benennen, und was hält er fest?`, antwort: `${m.anteil_neu}. ${m.schutzfunktion}` }
  ]
}));

KRITERIEN.forEach(k => karten.push({
  id: 'kr:' + k.nr, bereich: 'kriterien', titel: `${k.nr}. ${k.titel}`, unter: 'Qualitäts-Check', kern: k.frage, praxis: k.hinweis,
  abruf: [{ frage: `Kriterium ${k.nr}, „${k.titel}“: Mit welcher Frage prüfen Sie es nach der Sitzung?`, antwort: `${k.frage} ${k.hinweis}` }]
}));

METHODEN_DATA.elemente.forEach(e => karten.push({
  id: 'mb:' + e.id, bereich: 'methoden', titel: e.titel, unter: e.kategorie, ref: e.id, kern: kurz(e.kernaussage), erklaerung: kurz(e.erklaerung, 600),
  abruf: [{ frage: `Was ist der Kern von „${e.titel}“, und wofür setzen Sie es ein?`, antwort: kurz(e.kernaussage) }]
}));

GRUNDLAGEN_DATA.abschnitte.forEach(a => karten.push({
  id: 'wp:' + a.id, bereich: 'prinzip', titel: a.titel, unter: 'Wirkprinzip', ref: a.id, kern: a.kurz, erklaerung: kurz(a.text, 600),
  abruf: [{ frage: `Wirkprinzip „${a.titel}“: Was besagt es in einem Satz?`, antwort: a.kurz }]
}));

STEUER_DATA.schritte.forEach((s, i) => karten.push({
  id: 'sp:' + i, bereich: 'steuer', titel: `Steuerposition · ${s.titel}`, unter: 'Steuerposition üben', kern: kurz(s.text), praxis: s.formulierung,
  abruf: [{ frage: `Steuerposition, Schritt ${i + 1} „${s.titel}“: Was geschieht in diesem Schritt?`, antwort: kurz(s.text) }]
}));
karten.push({
  id: 'sp:kernsatz', bereich: 'steuer', titel: 'Der Kernsatz der Steuerposition', unter: 'Steuerposition üben', kern: STEUER_DATA.kernsatz.text,
  abruf: [{ frage: 'Wie lautet der Kernsatz der Steuerposition sinngemäß?', antwort: STEUER_DATA.kernsatz.text }]
});

NLP_DATA.elemente.forEach(e => karten.push({
  id: 'nlp:' + e.id, bereich: 'nlp', titel: e.titel, unter: e.autor || 'NLP', ref: e.id, kern: kurz(e.kernaussage),
  abruf: [{ frage: `NLP-Technik „${e.titel}“: Was geschieht darin im Kern?`, antwort: kurz(e.kernaussage) }]
}));
NLP_DATA.grundbegriffe.forEach(g => karten.push({
  id: 'nlpb:' + g.id, bereich: 'nlp', titel: g.begriff, unter: 'NLP-Grundbegriff', ref: g.id, kern: kurz(g.erklaerung, 260),
  abruf: [{ frage: `Was bedeutet „${g.begriff}“?`, antwort: kurz(g.erklaerung, 260) }]
}));

LANGLOTZ_DATA.elemente.filter(e => (e.kernaussage || '').length > 40 && e.teil !== 'Widmung').forEach(e => karten.push({
  id: 'll:' + e.id, bereich: 'langlotz', titel: e.titel, unter: e.teil || 'SSI', ref: e.id, kern: kurz(e.kernaussage),
  abruf: [{ frage: `Langlotz, „${e.titel}“: Was ist die Kernaussage?`, antwort: kurz(e.kernaussage) }]
}));

export const KARTEN = karten;
export const karteVon = id => KARTEN.find(k => k.id === id);

export const PHASEN = PROZESS_DATA.modi[0].phasen.map((p, i) => ({ nr: i + 1, titel: p.titel, text: p.text }));

export function alleFragen(){
  const r = [];
  KARTEN.forEach(k => k.abruf.forEach((a, i) => r.push({ key: k.id + '#' + i, k, a })));
  return r;
}

// Neue Fragen werden über die Bereiche verschränkt (Interleaving), Muster zuerst.
const REIHE = ['muster', 'kriterien', 'muster', 'methoden', 'prinzip', 'muster', 'steuer', 'nlp', 'langlotz'];
export function verschraenkt(liste){
  const toepfe = {}; liste.forEach(f => { (toepfe[f.k.bereich] = toepfe[f.k.bereich] || []).push(f); });
  const out = []; let rest = liste.length, i = 0;
  while (rest > 0 && i < 10000) {
    const b = REIHE[i % REIHE.length]; i++;
    if (toepfe[b] && toepfe[b].length) { out.push(toepfe[b].shift()); rest--; }
    else if (!REIHE.some(x => toepfe[x] && toepfe[x].length)) { Object.values(toepfe).forEach(t => { while (t.length) { out.push(t.shift()); rest--; } }); }
  }
  return out;
}

export const mischen = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
