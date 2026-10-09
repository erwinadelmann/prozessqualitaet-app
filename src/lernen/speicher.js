// Lernstand: bleibt auf diesem Gerät. Das Zugangstor trennt die Browserdaten je Konto,
// deshalb sieht jede Person nur ihren eigenen Stand.
import { useEffect, useState } from 'react';
import { alleFragen, verschraenkt } from './inhalt.js';

const SCHLUESSEL = 'pq_lernen_v1';
const LEER = () => ({ karten: {}, srs: {}, verlauf: {}, aktiv: {}, begleiter: {}, tagebuch: {}, spiele: {}, erklaerungen: {} });

function laden(){
  try { const v = JSON.parse(localStorage.getItem(SCHLUESSEL) || 'null'); return Object.assign(LEER(), v || {}); } catch { return LEER(); }
}
export const D = laden();
const hoerer = new Set();
let zeit = null;

export const TAG = 86400000;
export const heute = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export const tagKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export function aendern(){
  D.aktiv[heute()] = (D.aktiv[heute()] || 0) + 1;
  clearTimeout(zeit);
  zeit = setTimeout(() => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(D)); } catch { /* ohne Speicher */ } }, 250);
  hoerer.forEach(f => f());
}

export function useLernstand(){
  const [, setN] = useState(0);
  useEffect(() => { const f = () => setN(n => n + 1); hoerer.add(f); return () => hoerer.delete(f); }, []);
  return D;
}

export const kd = id => (D.karten[id] = D.karten[id] || {});

export function faelligeListe(){
  const jetzt = Date.now(), alle = alleFragen();
  const faellig = alle.filter(f => D.srs[f.key] && D.srs[f.key].due <= jetzt).sort((a, b) => D.srs[a.key].due - D.srs[b.key].due);
  const neuHeute = (D.verlauf[heute()] || {}).neu || 0, platz = Math.max(0, 8 - neuHeute);
  const neu = verschraenkt(alle.filter(f => !D.srs[f.key])).slice(0, platz);
  return faellig.concat(neu);
}

// Verteilte Wiederholung: Abstände wachsen, solange der Abruf gelingt.
export function bewerten(f, r){
  const s = D.srs[f.key] || { iv: 0, ease: 2.5, n: 0 };
  const v = D.verlauf[heute()] = D.verlauf[heute()] || { neu: 0, wdh: 0 };
  if (!D.srs[f.key]) v.neu++; else v.wdh++;
  if (r === 1) { s.iv = 0; s.ease = Math.max(1.3, s.ease - 0.2); s.due = Date.now() + 10 * 60000; }
  else {
    s.n++;
    if (r === 2) { s.iv = Math.max(1, Math.round((s.iv || 1) * 1.2)); s.ease = Math.max(1.3, s.ease - 0.15); }
    if (r === 3) s.iv = s.iv ? Math.round(s.iv * s.ease) : 1;
    if (r === 4) { s.iv = s.iv ? Math.round(s.iv * s.ease * 1.3) : 4; s.ease += 0.15; }
    s.due = Date.now() + s.iv * TAG;
  }
  D.srs[f.key] = s; aendern();
}

export function serie(){
  let n = 0; const d = new Date();
  if (!D.aktiv[tagKey(d)] && !D.begleiter[tagKey(d)]) d.setDate(d.getDate() - 1);
  while (D.aktiv[tagKey(d)] || D.begleiter[tagKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function rekord(sp, wert, besser){
  if (D.spiele[sp] == null || besser(wert, D.spiele[sp])) { D.spiele[sp] = wert; aendern(); return true; }
  return false;
}
