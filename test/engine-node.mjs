// The same Stockfish 19 WebAssembly file that the app ships, run as a child process so that the tests need no browser.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const vendor = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web/vendor/stockfish');

export function startEngine() {
  // the glue file is CommonJS and this project is made of modules, so it gets a folder of its own
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hamle-engine-'));
  for (const f of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) fs.copyFileSync(path.join(vendor, f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"commonjs"}');
  const p = spawn(process.execPath, [path.join(dir, 'stockfish-19-lite-single.js')], { cwd: dir, stdio: ['pipe', 'pipe', 'inherit'] });
  let onLine = () => {}, rest = '';
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', (d) => { rest += d; let i; while ((i = rest.indexOf('\n')) >= 0) { onLine(rest.slice(0, i).trim()); rest = rest.slice(i + 1); } });
  const send = (s) => p.stdin.write(s + '\n');
  const until = (word) => new Promise((res) => { onLine = (l) => { if (l.startsWith(word)) res(l); }; });
  return {
    name: 'Stockfish 19 Lite',
    async ready() { const a = until('uciok'); send('uci'); await a; const b = until('readyok'); send('isready'); await b; return this; },
    /** the interface of the app's EngineManager: scores from the side to move */
    async analyze(fen, { depth = 10, multipv = 3 } = {}) {
      const lines = [];
      const done = new Promise((res) => {
        onLine = (l) => {
          if (l.startsWith('bestmove')) return res();
          const m = l.match(/\bdepth (\d+)\b.*?\bmultipv (\d+)\b.*?\bscore (cp|mate) (-?\d+)(?! (?:lower|upper)bound).*?\bpv (.+)$/);
          if (m) lines[m[2] - 1] = { depth: +m[1], cp: m[3] === 'cp' ? +m[4] : null, mate: m[3] === 'mate' ? +m[4] : null, pv: m[5].split(' ') };
        };
      });
      send(`setoption name MultiPV value ${multipv}`); send(`position fen ${fen}`); send(`go depth ${depth}`);
      await done;
      return { lines: lines.filter(Boolean), depth, engine: this.name };
    },
    stop() { p.kill(); fs.rmSync(dir, { recursive: true, force: true }); },
  };
}
