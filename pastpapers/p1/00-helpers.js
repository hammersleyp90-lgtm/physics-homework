/* Helpers for writing papers compactly. S = structured part, M = multiple-choice part, QN = question, SB = Section B. */
const S = (id, m, q, ...ms) => ({ id, m, q, ms });
const M = (id, q, opts, a, why) => ({ id, m: 1, q, opts, a, why });
const QN = (n, topic, intro, parts, fig) => ({ n, topic, intro, parts, fig });
const SB = parts => ({ n: 'B', topic: 'Multiple choice', mcq: true, intro: 'Section B. For each question, choose the best answer.', parts });
const MKPAPER = (paper, year, questions, time) => ({ id: 'p' + paper + '-' + (year.replace(/\D/g, '') || 'spec'), paper, year, time: time || 120, questions,
  total: questions.reduce((t, q) => t + q.parts.reduce((s, x) => s + x.m, 0), 0) });
const ALLPAPERS = [];
/* Graph helpers. GRAPH draws a gridded graph students can read values from. SK draws a small sketch graph for multiple-choice options. */
function GRAPH(o){
  const W = o.w || 460, H = o.h || 280, L = o.L || 58, R = 16, T = 26, B = 46, [x0, x1, xs, xl] = o.x, [y0, y1, ys, yl] = o.y;
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => H - B - (y - y0) / (y1 - y0) * (H - T - B), f = n => String(+n.toFixed(6));
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.alt || 'Graph of ' + yl + ' against ' + xl}"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="var(--paper)"/>`;
  const sub = o.sub || 1;
  for (let i = 0, x = x0; x <= x1 + 1e-9; i++, x = x0 + i * xs / sub) s += `<line x1="${X(x)}" y1="${T}" x2="${X(x)}" y2="${H - B}" stroke="currentColor" stroke-width="${i % sub ? .4 : 1}" opacity="${i % sub ? .18 : .3}"/>` + (i % sub ? '' : `<text x="${X(x)}" y="${H - B + 16}" font-size="12" text-anchor="middle" fill="currentColor">${f(x)}</text>`);
  for (let i = 0, y = y0; y <= y1 + 1e-9; i++, y = y0 + i * ys / sub) s += `<line x1="${L}" y1="${Y(y)}" x2="${W - R}" y2="${Y(y)}" stroke="currentColor" stroke-width="${i % sub ? .4 : 1}" opacity="${i % sub ? .18 : .3}"/>` + (i % sub ? '' : `<text x="${L - 8}" y="${Y(y) + 4}" font-size="12" text-anchor="end" fill="currentColor">${f(y)}</text>`);
  s += `<path d="M${L} ${T} V${H - B} H${W - R}" fill="none" stroke="currentColor" stroke-width="2"/>`;
  if (y0 < 0 && y1 > 0) s += `<line x1="${L}" y1="${Y(0)}" x2="${W - R}" y2="${Y(0)}" stroke="currentColor" stroke-width="1.5"/>`;
  s += `<text x="${(L + W - R) / 2}" y="${H - 8}" font-size="13" text-anchor="middle" fill="currentColor">${xl}</text><text transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" font-size="13" text-anchor="middle" fill="currentColor">${yl}</text>`;
  (o.curves || []).forEach((c, k) => { let pts = c.pts; if (c.f){ pts = []; const n = c.n || 80; for (let i = 0; i <= n; i++){ const x = c.from + (c.to - c.from) * i / n; pts.push([x, c.f(x)]); } }
    s += `<path d="M${pts.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' L')}" fill="none" stroke="${c.col || ['#5B3DF5', '#D9534F', '#2E9E5B'][k % 3]}" stroke-width="2.5" ${c.dash ? 'stroke-dasharray="7 5"' : ''} stroke-linejoin="round"/>`;
    if (c.label){ const p = pts[Math.floor(pts.length * (c.at || .7))]; s += `<text x="${X(p[0]) + (c.dx ?? 6)}" y="${Y(p[1]) + (c.dy ?? -6)}" font-size="12" font-weight="700" fill="${c.col || ['#5B3DF5', '#D9534F', '#2E9E5B'][k % 3]}">${c.label}</text>`; } });
  if (o.eb) (o.points || []).forEach(p => { s += `<path d="M${X(p[0])} ${Y(p[1] - o.eb)} V${Y(p[1] + o.eb)} M${X(p[0]) - 4} ${Y(p[1] - o.eb)} h8 M${X(p[0]) - 4} ${Y(p[1] + o.eb)} h8" stroke="currentColor" stroke-width="1.4" fill="none"/>`; });
  (o.points || []).forEach(p => { s += `<path d="M${X(p[0]) - 4} ${Y(p[1]) - 4} l8 8 m0 -8 l-8 8" stroke="currentColor" stroke-width="1.8"/>`; });
  (o.marks || []).forEach(m => { s += `<circle cx="${X(m[0])}" cy="${Y(m[1])}" r="4" fill="#FFD23F" stroke="currentColor"/><text x="${X(m[0]) + 7}" y="${Y(m[1]) - 6}" font-size="13" font-weight="700" fill="currentColor">${m[2]}</text>`; });
  return `<figure class="fig">${o.title ? `<figcaption>${o.title}</figcaption>` : ''}${s}</svg></figure>`;
}
function SK(kind, xl, yl){
  const P = { 'lin+': 'M12 58 L88 10', 'lin-': 'M12 12 L88 58', 'flat': 'M12 30 H88', 'linoff': 'M40 58 L88 10', 'linint': 'M12 40 L88 10', 'up2': 'M12 58 Q64 56 88 10', 'sqrt': 'M12 58 Q20 20 88 12', 'inv': 'M16 8 Q22 50 88 54',
    'sin': 'M12.0 34.0 L13.9 27.2 L15.8 21.1 L17.7 16.2 L19.6 13.1 L21.5 12.0 L23.4 13.1 L25.3 16.2 L27.2 21.1 L29.1 27.2 L31.0 34.0 L32.9 40.8 L34.8 46.9 L36.7 51.8 L38.6 54.9 L40.5 56.0 L42.4 54.9 L44.3 51.8 L46.2 46.9 L48.1 40.8 L50.0 34.0 L51.9 27.2 L53.8 21.1 L55.7 16.2 L57.6 13.1 L59.5 12.0 L61.4 13.1 L63.3 16.2 L65.2 21.1 L67.1 27.2 L69.0 34.0 L70.9 40.8 L72.8 46.9 L74.7 51.8 L76.6 54.9 L78.5 56.0 L80.4 54.9 L82.3 51.8 L84.2 46.9 L86.1 40.8 L88.0 34.0', 'cos': 'M12.0 12.0 L13.9 13.1 L15.8 16.2 L17.7 21.1 L19.6 27.2 L21.5 34.0 L23.4 40.8 L25.3 46.9 L27.2 51.8 L29.1 54.9 L31.0 56.0 L32.9 54.9 L34.8 51.8 L36.7 46.9 L38.6 40.8 L40.5 34.0 L42.4 27.2 L44.3 21.1 L46.2 16.2 L48.1 13.1 L50.0 12.0 L51.9 13.1 L53.8 16.2 L55.7 21.1 L57.6 27.2 L59.5 34.0 L61.4 40.8 L63.3 46.9 L65.2 51.8 L67.1 54.9 L69.0 56.0 L70.9 54.9 L72.8 51.8 L74.7 46.9 L76.6 40.8 L78.5 34.0 L80.4 27.2 L82.3 21.1 L84.2 16.2 L86.1 13.1 L88.0 12.0', 'par-': 'M12 58 Q50 -34 88 58', 'par+': 'M12 10 Q50 102 88 10', 'decay': 'M12 10 Q30 52 88 56', 'sat': 'M12 58 Q24 14 88 12',
    'vline': 'M12 34 L50 10 L88 34', 'vinv': 'M12 12 L50 56 L88 12', 'step': 'M12 50 H50 V20 H88', 'peak': 'M12 56 Q44 54 50 12 Q56 54 88 56', 'diff': 'M12 8 Q24 54 42 54 Q54 36 62 46 Q72 56 88 56' }[kind];
  const mid = /sin|cos|vline|vinv/.test(kind);
  return `<svg class="sk" viewBox="-12 -2 112 80" width="124" role="img" aria-label="sketch graph: ${kind}"><path d="M12 6 V60 H92" fill="none" stroke="currentColor" stroke-width="1.5"/>${mid && /sin|cos/.test(kind) ? '<line x1="12" y1="34" x2="92" y2="34" stroke="currentColor" stroke-width=".8" stroke-dasharray="3 3"/>' : ''}<path d="${P}" fill="none" stroke="#5B3DF5" stroke-width="2.5"/><text x="52" y="74" font-size="10" text-anchor="middle" fill="currentColor">${xl || ''}</text><text x="8" y="12" font-size="10" text-anchor="end" fill="currentColor">${yl || ''}</text></svg>`;
}
