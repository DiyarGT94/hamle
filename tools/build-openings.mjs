import { Chess } from '../web/vendor/chess.min.js';
import fs from 'fs';
const rows = [];
for (const f of ['a','b','c','d','e']) for (const line of fs.readFileSync(`./openings-src/${f}.tsv`,'utf8').trim().split('\n').slice(1)) { const [eco,name,pgn] = line.split('\t'); rows.push({eco,name,pgn}); }
const epdOf = fen => fen.split(' ').slice(0,4).join(' ');
const named = {}, next = {}, count = {};
for (const r of rows) {
  const c = new Chess(); const toks = r.pgn.replace(/\d+\.(\.\.)?/g,' ').trim().split(/\s+/);
  let prev = epdOf(c.fen());
  for (const t of toks) { const m = c.move(t); next[prev] ??= {}; const k = m.san; const cur = next[prev][k];
    if (!cur) next[prev][k] = { eco:r.eco, name:r.name, len:toks.length, n:1 }; else { cur.n++; if (toks.length < cur.len) Object.assign(cur, {eco:r.eco, name:r.name, len:toks.length}); }
    prev = epdOf(c.fen()); }
  const e = epdOf(c.fen()); if (!named[e] || named[e][1].length > r.name.length) named[e] = [r.eco, r.name];
}
const names = [], idx = new Map(); const nid = (eco,name) => { const k=eco+'|'+name; if(!idx.has(k)){idx.set(k,names.length);names.push([eco,name]);} return idx.get(k); };
const N = {}; for (const [e,[eco,name]] of Object.entries(named)) N[e] = nid(eco,name);
const X = {}; for (const [e,obj] of Object.entries(next)) X[e] = Object.entries(obj).sort((a,b)=>b[1].n-a[1].n || a[1].len-b[1].len).slice(0,8).map(([san,v])=>[san, nid(v.eco,v.name), v.n]);
fs.writeFileSync('../web/data/openings.js', '/* Opening names: lichess-org/chess-openings (CC0). next[epd] = [san, nameIndex, popularity] */\nwindow.HAMLE_OPENINGS=' + JSON.stringify({v:2, names, named:N, next:X}) + ';\n');
console.log('ok', Object.keys(X).length, X[epdOf(new Chess().fen())].slice(0,6));
