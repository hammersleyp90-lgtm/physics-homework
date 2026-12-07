/* Paper 3 Section B: Astrophysics. Each year adds questions B1, B2 ... to that year's Paper 3. */
const SEC3B = {};
const B3 = (year, questions, pads) => { SEC3B[year] = questions; if (pads) PADS['3|' + year] = Object.assign(PADS['3|' + year] || {}, pads); };
const lens = (x, hh, l) => `<path d="M${x} ${100 - hh} Q${x + 14} 100 ${x} ${100 + hh} Q${x - 14} 100 ${x} ${100 - hh} Z" fill="#5B3DF5" fill-opacity=".18" stroke="currentColor" stroke-width="1.6"/><text x="${x}" y="${100 + hh + 18}" text-anchor="middle">${l}</text>`;
const TELE = `<svg viewBox="0 0 560 220" font-size="13" fill="currentColor"><line x1="10" y1="100" x2="550" y2="100" stroke="currentColor" stroke-width="1" stroke-dasharray="6 4"/>${lens(130, 70, 'objective lens')}${lens(440, 42, 'eyepiece lens')}<text x="14" y="20">light from a distant object</text></svg>`;
// Hertzsprung–Russell axes. o.regions adds the main sequence, giants, supergiants and white dwarfs; o.pts = [[class index 0-7, M, label]]
function HR(o){
  o = o || {}; const W = 500, H = 330, L = 56, R = 480, T = 16, B = 280, X = c => L + c * (R - L) / 7, Y = m => T + (m + 10) * (B - T) / 25;
  let s = `<svg viewBox="0 0 ${W} ${H}" font-size="12" fill="currentColor"><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" fill="var(--paper)" stroke="currentColor" stroke-width="1.5"/>`;
  [-10, -5, 0, 5, 10, 15].forEach(m => { s += `<line x1="${L}" y1="${Y(m)}" x2="${R}" y2="${Y(m)}" stroke="currentColor" stroke-opacity=".18"/>` + (o.noscale ? `<line x1="${L - 5}" y1="${Y(m)}" x2="${L}" y2="${Y(m)}" stroke="currentColor"/>` : `<text x="${L - 7}" y="${Y(m) + 4}" text-anchor="end">${m > 0 ? '+' + m : m < 0 ? '−' + -m : 0}</text>`); });
  'OBAFGKM'.split('').forEach((c, i) => { s += `<line x1="${X(i + .5)}" y1="${T}" x2="${X(i + .5)}" y2="${B}" stroke="currentColor" stroke-opacity=".12"/><text x="${X(i + .5)}" y="${B + 16}" text-anchor="middle">${c}</text>`; });
  s += `<text x="${(L + R) / 2}" y="${B + 36}" text-anchor="middle">spectral class</text><text transform="translate(16 ${(T + B) / 2}) rotate(-90)" text-anchor="middle">absolute magnitude</text>`;
  if (o.regions) s += `<g fill="#5B3DF5" fill-opacity=".16" stroke="#5B3DF5" stroke-width="1.2"><path d="M${X(.2)} ${Y(-7)} Q${X(3)} ${Y(1)} ${X(6.9)} ${Y(13)} L${X(6.9)} ${Y(15)} Q${X(3)} ${Y(4.5)} ${X(.2)} ${Y(-4)} Z"/><ellipse cx="${X(5.3)}" cy="${Y(-.5)}" rx="${X(1.2) - X(0)}" ry="26"/><ellipse cx="${X(4)}" cy="${Y(-7)}" rx="${X(2.8) - X(0)}" ry="16"/><ellipse cx="${X(1.8)}" cy="${Y(11.5)}" rx="${X(1.1) - X(0)}" ry="18"/></g>` + (o.labels === false ? '' : `<g fill="#5B3DF5" font-size="11"><text x="${X(2.2)}" y="${Y(4.6)}">main sequence</text><text x="${X(5.3)}" y="${Y(-3.6)}" text-anchor="middle">giants</text><text x="${X(4)}" y="${Y(-9)}" text-anchor="middle">supergiants</text><text x="${X(1.8)}" y="${Y(14.6)}" text-anchor="middle">white dwarfs</text></g>`);
  (o.pts || []).forEach(([c, m, l]) => { s += `<circle cx="${X(c)}" cy="${Y(m)}" r="4.5" fill="#D9534F"/><text x="${X(c) + 8}" y="${Y(m) + 4}" font-weight="700" fill="#D9534F">${l}</text>`; });
  return s + '</svg>';
}
const FIGS = (svg, title, alt) => `<figure class="fig ckf">${title ? `<figcaption>${title}</figcaption>` : ''}${svg.replace('<svg ', `<svg role="img" aria-label="${alt}" `)}</figure>`;
// Planck curve: intensity at wavelength l (in μm) for temperature T, scaled so that a body at Tref peaks at 1
const PLANCK = (T, Tref) => { const raw = (l, t) => 1 / (l ** 5 * (Math.exp(14388 / (l * t)) - 1)), lp = 2898 / (Tref || T), pk = raw(lp, Tref || T); return l => l <= 0.02 ? 0 : raw(l, T) / pk; };
// One converging lens on a principal axis (background for a spherical or chromatic aberration sketch)
const ONELENS = `<svg viewBox="0 0 560 220" font-size="13" fill="currentColor"><line x1="10" y1="100" x2="550" y2="100" stroke="currentColor" stroke-width="1" stroke-dasharray="6 4"/>${lens(200, 78, 'converging lens')}<text x="548" y="92" text-anchor="end">principal axis</text></svg>`;
// Light curve of an eclipsing binary, magnitude axis inverted (brighter is higher). o: {T, t0, m0, mp, ms, hw, days, y:[top, bottom, step], title}
function LCURVE(o){
  const W = 520, H = 300, L = 62, R = 500, T = 18, B = 240, X = t => L + t * (R - L) / o.days, Y = m => T + (m - o.y[0]) * (B - T) / (o.y[1] - o.y[0]);
  let s = `<svg viewBox="0 0 ${W} ${H}" font-size="12" fill="currentColor"><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" fill="var(--paper)" stroke="currentColor" stroke-width="1.5"/>`;
  for (let t = 0; t <= o.days + 1e-9; t += 0.5) s += `<line x1="${X(t)}" y1="${T}" x2="${X(t)}" y2="${B}" stroke="currentColor" stroke-opacity="${t % 1 ? .08 : .2}"/>` + (t % 1 ? '' : `<text x="${X(t)}" y="${B + 16}" text-anchor="middle">${t}</text>`);
  for (let m = o.y[0]; m <= o.y[1] + 1e-9; m += o.y[2] / 2){ const major = Math.abs(Math.round((m - o.y[0]) / o.y[2]) * o.y[2] - (m - o.y[0])) < 1e-6; s += `<line x1="${L}" y1="${Y(m)}" x2="${R}" y2="${Y(m)}" stroke="currentColor" stroke-opacity="${major ? .2 : .08}"/>` + (major ? `<text x="${L - 7}" y="${Y(m) + 4}" text-anchor="end">${m.toFixed(1)}</text>` : ''); }
  const ev = []; for (let t = o.t0; t < o.days + o.hw; t += o.T / 2) ev.push(t);
  let d = `M${X(0)} ${Y(o.m0)}`; ev.forEach((t, i) => { const dip = i % 2 ? o.ms : o.mp, a = Math.max(0, t - o.hw), b = Math.min(o.days, t + o.hw); if (t - o.hw >= 0) d += ` L${X(a)} ${Y(o.m0)}`; d += ` L${X(Math.max(0, t - o.hw * .35))} ${Y(dip)} L${X(Math.min(o.days, t + o.hw * .35))} ${Y(dip)}`; if (t + o.hw <= o.days) d += ` L${X(b)} ${Y(o.m0)}`; }); d += ` L${X(o.days)} ${Y(o.m0)}`;
  return FIGS(s + `<path d="${d}" fill="none" stroke="#5B3DF5" stroke-width="2"/><text x="${(L + R) / 2}" y="${B + 38}" text-anchor="middle">time / days</text><text transform="translate(16 ${(T + B) / 2}) rotate(-90)" text-anchor="middle">apparent magnitude</text></svg>`, o.title, o.alt);
}
// Small light curve with an inverted absolute magnitude axis. f(t) gives M for t from 0 to 300 (in the units named by xl).
function SNG(letter, f, xl){
  const W = 250, H = 190, L = 46, R = 238, T = 22, B = 150, X = t => L + t * (R - L) / 300, Y = m => T + (m + 20) * (B - T) / 8;
  let s = `<svg class="sk" viewBox="0 0 ${W} ${H}" width="250" font-size="11" fill="currentColor"><text x="${L}" y="14" font-weight="700">${letter}</text><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" fill="var(--paper)" stroke="currentColor" stroke-width="1.3"/>`;
  [-20, -18, -16, -14, -12].forEach(m => { s += `<line x1="${L}" y1="${Y(m)}" x2="${R}" y2="${Y(m)}" stroke="currentColor" stroke-opacity=".15"/><text x="${L - 5}" y="${Y(m) + 4}" text-anchor="end">−${-m}</text>`; });
  [0, 100, 200, 300].forEach(t => { s += `<line x1="${X(t)}" y1="${T}" x2="${X(t)}" y2="${B}" stroke="currentColor" stroke-opacity=".15"/><text x="${X(t)}" y="${B + 14}" text-anchor="middle">${t}</text>`; });
  const p = Array.from({ length: 151 }, (_, i) => [i * 2, Math.min(-12, Math.max(-20, f(i * 2)))]);
  return s + `<path d="M${p.map(q => X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join(' L')}" fill="none" stroke="#5B3DF5" stroke-width="2"/><text x="${(L + R) / 2}" y="${B + 30}" text-anchor="middle">${xl}</text><text transform="translate(12 ${(T + B) / 2}) rotate(-90)" text-anchor="middle">absolute magnitude</text></svg>`;
}
// Cassegrain layout to draw rays on: concave primary mirror with a central hole, small convex secondary mirror, eyepiece lens
const CASS = `<svg viewBox="0 0 560 220" font-size="13" fill="currentColor"><line x1="10" y1="110" x2="550" y2="110" stroke="currentColor" stroke-width="1" stroke-dasharray="6 4"/><path d="M400 20 Q424 62 426 98 M400 200 Q424 158 426 122" fill="none" stroke="currentColor" stroke-width="4"/><path d="M156 86 Q166 110 156 134" fill="none" stroke="currentColor" stroke-width="4"/><path d="M500 80 Q512 110 500 140 Q488 110 500 80 Z" fill="#5B3DF5" fill-opacity=".18" stroke="currentColor" stroke-width="1.6"/><text x="412" y="216" text-anchor="middle">concave primary mirror</text><text x="156" y="160" text-anchor="middle">convex secondary mirror</text><text x="500" y="162" text-anchor="middle">eyepiece</text><text x="14" y="20">light from a distant object</text><text x="290" y="102" text-anchor="middle" font-size="11">principal axis</text></svg>`;
