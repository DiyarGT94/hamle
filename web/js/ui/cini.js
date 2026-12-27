/*
 * Kütahya / İznik tile ornament generator.
 * The same primitive list is rendered as SVG (2D UI) and onto a canvas
 * (3D frame texture), so both views share one design.
 * Kütahya palette: cobalt, turquoise, tomato red, manganese purple and the
 * characteristic Kütahya yellow on a warm white glaze.
 */
export const PALETTES = {
  kutahya: { bg: '#FBF6EA', cob: '#1E4FA6', cob2: '#3C6FC4', tq: '#1FA39A', red: '#D94A32', pur: '#7A4A8C', yel: '#E2B13C', ink: '#1B2238' },
  iznik: { bg: '#FCFAF4', cob: '#1A3F8F', cob2: '#2E5DB3', tq: '#2BA6A0', red: '#B8322A', pur: '#2F7D46', yel: '#2F7D46', ink: '#14203A' }
};

// primitives: [type, ...args, styleKey] — tile is 48 × 14 units
function tilePrims(P, variant) {
  const t = [
    ['rect', 0, 0, 48, 14, P.bg],
    ['rect', 0, 0, 48, 1.25, P.cob], ['rect', 0, 12.75, 48, 1.25, P.cob],
    ['rect', 0, 1.9, 48, 0.42, P.yel], ['rect', 0, 11.68, 48, 0.42, P.yel],
    ['stroke', 'M0 7 C4.5 3.6 8.5 3.6 12 7 S19.5 10.4 24 7 S31.5 3.6 36 7 S43.5 10.4 48 7', P.cob, 0.7]
  ];
  // leaves on the vine
  t.push(['path', 'M5.6 4.9 C6.8 3.6 8.6 3.4 9.6 4.2 C8.4 5.2 6.9 5.6 5.6 4.9Z', P.tq]);
  t.push(['path', 'M17.6 9.1 C18.8 10.4 20.6 10.6 21.6 9.8 C20.4 8.8 18.9 8.4 17.6 9.1Z', P.tq]);
  t.push(['path', 'M29.6 4.9 C30.8 3.6 32.6 3.4 33.6 4.2 C32.4 5.2 30.9 5.6 29.6 4.9Z', P.tq]);
  t.push(['path', 'M41.6 9.1 C42.8 10.4 44.6 10.6 45.6 9.8 C44.4 8.8 42.9 8.4 41.6 9.1Z', P.tq]);
  if (variant === 'iznik') {
    // saz leaf + rumi
    t.push(['path', 'M8 7 C9.5 4 14.5 4 16 7 C14.5 10 9.5 10 8 7Z', P.red]);
    t.push(['stroke', 'M8.6 7 H15.4', P.bg, 0.45]);
    t.push(['path', 'M32 9.6 C33 6 35 4 36 3.2 C37 4 39 6 40 9.6 C38.6 8.6 37.2 8.4 36 9.4 C34.8 8.4 33.4 8.6 32 9.6Z', P.cob]);
    t.push(['circle', 36, 7.6, 0.8, P.red]);
  } else {
    // carnation (karanfil) at 12
    t.push(['path', 'M12 9.6 C10.3 9.4 9.4 7.8 9.6 6.2 C10.4 6.8 11 6.6 11.3 5.6 C11.8 6.4 12.2 6.4 12.7 5.6 C13 6.6 13.6 6.8 14.4 6.2 C14.6 7.8 13.7 9.4 12 9.6Z', P.red]);
    t.push(['path', 'M10.6 9.4 C11.2 10.7 12.8 10.7 13.4 9.4 C12.6 9.8 11.4 9.8 10.6 9.4Z', P.tq]);
    // tulip (lale) at 36
    t.push(['path', 'M36 3.3 C37.6 4.3 38.4 6.2 37.6 8 L36 9.6 L34.4 8 C33.6 6.2 34.4 4.3 36 3.3Z', P.red]);
    t.push(['stroke', 'M36 4.6 V8.4', P.pur, 0.5]);
    t.push(['stroke', 'M33.4 10.2 C34.4 8.8 35.4 9.2 36 9.8 C36.6 9.2 37.6 8.8 38.6 10.2', P.tq, 0.65]);
  }
  // rosettes at 0, 24, 48
  for (const x of [0, 24, 48]) {
    t.push(['circle', x, 7, 2.35, P.cob]);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; t.push(['circle', x + Math.cos(a) * 1.45, 7 + Math.sin(a) * 1.45, 0.42, P.bg]); }
    t.push(['circle', x, 7, 0.75, P.yel]);
  }
  return t;
}

function cornerPrims(P) {
  // 8-point star medallion in a 14×14 square
  const c = [['rect', 0, 0, 14, 14, P.bg]];
  const sq = (r, rot) => { const pts = []; for (let k = 0; k < 4; k++) { const a = rot + (k * Math.PI) / 2; pts.push([7 + Math.cos(a) * r, 7 + Math.sin(a) * r]); } return 'M' + pts.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L') + 'Z'; };
  c.push(['path', sq(5.9, Math.PI / 4), P.cob]);
  c.push(['path', sq(5.9, 0), P.cob]);
  c.push(['circle', 7, 7, 3.1, P.tq]);
  c.push(['circle', 7, 7, 1.7, P.yel]);
  c.push(['circle', 7, 7, 0.7, P.red]);
  c.push(['rectline', 0.5, 0.5, 13, 13, P.cob, 0.9]);
  return c;
}

// ---------- SVG rendering ----------
function primsToSvg(prims) {
  return prims.map((p) => {
    switch (p[0]) {
      case 'rect': return `<rect x="${p[1]}" y="${p[2]}" width="${p[3]}" height="${p[4]}" fill="${p[5]}"/>`;
      case 'rectline': return `<rect x="${p[1]}" y="${p[2]}" width="${p[3]}" height="${p[4]}" fill="none" stroke="${p[5]}" stroke-width="${p[6]}"/>`;
      case 'stroke': return `<path d="${p[1]}" fill="none" stroke="${p[2]}" stroke-width="${p[3]}" stroke-linecap="round"/>`;
      case 'path': return `<path d="${p[1]}" fill="${p[2]}"/>`;
      case 'circle': return `<circle cx="${p[1].toFixed ? p[1].toFixed(2) : p[1]}" cy="${p[2].toFixed ? p[2].toFixed(2) : p[2]}" r="${p[3]}" fill="${p[4]}"/>`;
      default: return '';
    }
  }).join('');
}

/** Full frame (W×H) with a decorative band of thickness `band` (px). */
export function ciniFrameSVG(W, H, band, style = 'kutahya') {
  const P = PALETTES[style] || PALETTES.kutahya;
  const tile = primsToSvg(tilePrims(P, style));
  const corner = primsToSvg(cornerPrims(P));
  const s = band / 14;
  const parts = [];
  const side = (x, y, len, rot) => {
    const n = Math.max(1, Math.round(len / (48 * s)));
    const sx = len / (n * 48);
    for (let i = 0; i < n; i++) {
      if (rot) parts.push(`<g transform="translate(${x + band} ${y + i * 48 * sx}) rotate(90) scale(${sx} ${s})">${tile}</g>`);
      else parts.push(`<g transform="translate(${x + i * 48 * sx} ${y}) scale(${sx} ${s})">${tile}</g>`);
    }
  };
  side(band, 0, W - 2 * band, false);
  side(band, H - band, W - 2 * band, false);
  side(0, band, H - 2 * band, true);
  side(W - band, band, H - 2 * band, true);
  for (const [x, y] of [[0, 0], [W - band, 0], [0, H - band], [W - band, H - band]]) parts.push(`<g transform="translate(${x} ${y}) scale(${s})">${corner}</g>`);
  parts.push(`<rect x="0.6" y="0.6" width="${W - 1.2}" height="${H - 1.2}" fill="none" stroke="${P.ink}" stroke-opacity=".55" stroke-width="1.2" rx="2"/>`);
  parts.push(`<rect x="${band - 0.6}" y="${band - 0.6}" width="${W - 2 * band + 1.2}" height="${H - 2 * band + 1.2}" fill="none" stroke="${P.cob}" stroke-width="1.2"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}

export function ciniBandSVG(style = 'kutahya') {
  const P = PALETTES[style] || PALETTES.kutahya;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="14" viewBox="0 0 48 14">${primsToSvg(tilePrims(P, style))}</svg>`;
}

export const svgURI = (svg) => 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';

// ---------- Canvas rendering (for WebGL textures) ----------
function drawPrims(g, prims) {
  for (const p of prims) {
    switch (p[0]) {
      case 'rect': g.fillStyle = p[5]; g.fillRect(p[1], p[2], p[3], p[4]); break;
      case 'rectline': g.strokeStyle = p[5]; g.lineWidth = p[6]; g.strokeRect(p[1], p[2], p[3], p[4]); break;
      case 'stroke': g.strokeStyle = p[2]; g.lineWidth = p[3]; g.lineCap = 'round'; g.stroke(new Path2D(p[1])); break;
      case 'path': g.fillStyle = p[2]; g.fill(new Path2D(p[1])); break;
      case 'circle': g.fillStyle = p[4]; g.beginPath(); g.arc(p[1], p[2], p[3], 0, Math.PI * 2); g.fill(); break;
      default: break;
    }
  }
}

/** Draw a band strip (length × thickness px) onto a canvas context at (x,y), optionally rotated. */
export function drawBand(g, x, y, len, thick, style = 'kutahya', vertical = false) {
  const P = PALETTES[style] || PALETTES.kutahya;
  const prims = tilePrims(P, style);
  const s = thick / 14;
  const n = Math.max(1, Math.round(len / (48 * s)));
  const sx = len / (n * 48);
  for (let i = 0; i < n; i++) {
    g.save();
    if (vertical) { g.translate(x + thick, y + i * 48 * sx); g.rotate(Math.PI / 2); }
    else g.translate(x + i * 48 * sx, y);
    g.scale(sx, s);
    drawPrims(g, prims);
    g.restore();
  }
}
export function drawCorner(g, x, y, size, style = 'kutahya') {
  const P = PALETTES[style] || PALETTES.kutahya;
  g.save(); g.translate(x, y); g.scale(size / 14, size / 14); drawPrims(g, cornerPrims(P)); g.restore();
}
