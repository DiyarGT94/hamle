// Builds the single-file app bundle (works from https://, the Android app and file://).
// Usage:  npm install && npm run build      (or: node tools/build.mjs --watch)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const watch = process.argv.includes('--watch');
const opts = {
  entryPoints: [path.join(root, 'web/js/main.js')],
  bundle: true, format: 'iife', minify: !watch, sourcemap: true, target: ['es2020'],
  outfile: path.join(root, 'web/dist/hamle.js'), legalComments: 'linked', logLevel: 'info'
};
// the piece gallery is also a page of its own (pieces.html), without the engine and the rest of the app
const gallery = { ...opts, entryPoints: [path.join(root, 'web/js/pieces-page.js')], outfile: path.join(root, 'web/dist/pieces.js') };
if (watch) { for (const o of [opts, gallery]) { const ctx = await esbuild.context(o); await ctx.watch(); } console.log('watching…'); }
else {
  await esbuild.build(opts);
  await esbuild.build(gallery);
  // refresh the service-worker precache list
  const sw = path.join(root, 'web/sw.js');
  if (fs.existsSync(sw)) {
    const files = [];
    const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const rel = path.relative(path.join(root, 'web'), p).split(path.sep).join('/'); if (fs.statSync(p).isDirectory()) { if (!['_dev', 'js'].includes(rel)) walk(p); } else if (!/\.map$|sf-embedded|supabase|engine-test|\.DS_Store|three\.bundle|chess\.min|COPYING|LEGAL/.test(rel)) files.push(rel); } };
    walk(path.join(root, 'web'));
    files.sort();
    // the version is the content itself: the same files always give the same service worker
    const sum = crypto.createHash('sha256');
    for (const f of files) if (f !== 'sw.js') sum.update(f).update(fs.readFileSync(path.join(root, 'web', f)));
    const ver = 'hamle-' + sum.digest('hex').slice(0, 10);
    let src = fs.readFileSync(sw, 'utf8');
    src = src.replace(/const VERSION = '[^']*';/, `const VERSION = '${ver}';`).replace(/const PRECACHE = \[[\s\S]*?\];/, 'const PRECACHE = ' + JSON.stringify(['./', ...files.filter((f) => f !== 'index.html'), 'index.html'], null, 0) + ';');
    fs.writeFileSync(sw, src);
    console.log('sw.js precache:', files.length, 'files,', ver);
  }
}
