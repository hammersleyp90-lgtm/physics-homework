/* Circuit diagrams. CK(W, H, items, alt, opt) draws wires first, then components on top.
   items: ['w', x1,y1, x2,y2, ...] wire · ['R'|'VR'|'TH'|'LDR'|'C'|'B'|'V'|'A'|'uA'|'L'|'S'|'LED', x, y, 'h'|'v', label, [dx,dy,anchor]]
          ['d', x, y, label, [dx,dy]] junction dot · ['t', x, y, text, anchor] · ['raw', svg] */
function CK(W, H, items, alt, opt){
  opt = opt || {};
  const st = 'stroke="currentColor" stroke-width="2.2" fill="none"', bg = 'fill="var(--ckbg, var(--bg))"';
  let wires = '', comps = '', texts = '';
  const lab = (x, y, t, a) => t ? `<text x="${x}" y="${y}" font-size="13" text-anchor="${a || 'middle'}" fill="currentColor">${t}</text>` : '';
  items.forEach(it => {
    const k = it[0], x = it[1], y = it[2];
    if (k === 'w'){ wires += `<polyline points="${it.slice(1).join(' ')}" ${st} stroke-linejoin="round"/>`; return; }
    if (k === 'raw'){ comps += it[1]; return; }
    if (k === 'd'){ const o = it[4] || [8, -8]; comps += `<circle cx="${x}" cy="${y}" r="3.5" fill="currentColor"/>`; texts += lab(x + o[0], y + o[1], it[3], o[2] || 'start'); return; }
    if (k === 't'){ texts += lab(x, y, it[3], it[4]); return; }
    const v = it[3] === 'v', meter = /^(V|A|uA|AC|CRO)$/.test(k), off = it[5] || (v ? [22, 5, 'start'] : [0, meter ? -20 : -17]);
    let g = '';
    if (/^(R|VR|TH|LDR)$/.test(k)){
      g = `<rect x="${x - 22}" y="${y - 9}" width="44" height="18" ${bg} stroke="currentColor" stroke-width="2.2"/>`;
      if (k === 'VR') g += `<path d="M${x - 18} ${y + 17} L${x + 16} ${y - 17} m-8 1 l8 -1 l-1 8" ${st}/>`;
      if (k === 'TH') g += `<path d="M${x - 27} ${y + 16} h10 L${x + 18} ${y - 16}" ${st}/>`;
      if (k === 'LDR') g += `<path d="M${x - 20} ${y - 32} l9 13 m-7 -2 l7 2 l1 -7 M${x - 5} ${y - 32} l9 13 m-7 -2 l7 2 l1 -7" ${st} stroke-width="1.6"/>`;
    }
    if (k === 'C') g = `<rect x="${x - 5}" y="${y - 14}" width="10" height="28" ${bg}/><path d="M${x - 5} ${y - 14} v28" ${st}/><path d="M${x + 5} ${y - 7} v14" ${st} stroke-width="5"/>`;
    if (k === 'B') g = `<rect x="${x - 15}" y="${y - 14}" width="30" height="28" ${bg}/><path d="M${x - 15} ${y - 14} v28 M${x + 7} ${y - 14} v28" ${st}/><path d="M${x - 7} ${y - 7} v14 M${x + 15} ${y - 7} v14" ${st} stroke-width="5"/><path d="M${x - 3} ${y} h7" ${st} stroke-dasharray="2 2" stroke-width="1.4"/>`;
    if (/^(V|A|uA)$/.test(k)) g = `<circle cx="${x}" cy="${y}" r="14" ${bg} stroke="currentColor" stroke-width="2.2"/><text x="${x}" y="${y + 5}" font-size="14" font-weight="700" text-anchor="middle" fill="currentColor">${k === 'uA' ? 'μA' : k}</text>`;
    if (k === 'CAP') g = `<rect x="${x - 5}" y="${y - 13}" width="10" height="26" ${bg}/><path d="M${x - 5} ${y - 13} v26 M${x + 5} ${y - 13} v26" ${st} stroke-width="2.8"/>`;
    if (k === 'AC') g = `<circle cx="${x}" cy="${y}" r="14" ${bg} stroke="currentColor" stroke-width="2.2"/><path d="M${x - 8} ${y} q4 -9 8 0 t8 0" ${st}/>`;
    if (k === 'CRO') g = `<rect x="${x - 34}" y="${y - 13}" width="68" height="26" rx="4" ${bg} stroke="currentColor" stroke-width="2.2"/><text x="${x}" y="${y + 4}" font-size="11" text-anchor="middle" fill="currentColor">oscilloscope</text>`;
    if (k === 'L') g = `<circle cx="${x}" cy="${y}" r="13" ${bg} stroke="currentColor" stroke-width="2.2"/><path d="M${x - 9} ${y - 9} l18 18 M${x - 9} ${y + 9} l18 -18" ${st}/>`;
    if (k === 'S') g = `<rect x="${x - 16}" y="${y - 12}" width="32" height="24" ${bg}/><path d="M${x - 16} ${y} L${x + 12} ${y - 15}" ${st}/><circle cx="${x - 16}" cy="${y}" r="3.2" fill="currentColor"/><circle cx="${x + 16}" cy="${y}" r="3.2" fill="currentColor"/>`;
    if (k === 'LED') g = `<rect x="${x - 10}" y="${y - 11}" width="20" height="22" ${bg}/><path d="M${x - 10} ${y - 11} L${x + 10} ${y} L${x - 10} ${y + 11} Z M${x + 10} ${y - 11} v22" ${st}/><path d="M${x - 2} ${y - 17} l9 -11 m-6 1 l6 -1 l1 6 M${x + 9} ${y - 15} l9 -11 m-6 1 l6 -1 l1 6" ${st} stroke-width="1.6"/>`;
    comps += v && !meter ? `<g transform="rotate(90 ${x} ${y})">${g}</g>` : g;
    texts += lab(x + off[0], y + off[1], it[4], off[2]);
  });
  const svg = `<svg ${opt.small ? 'class="ck" width="' + opt.small + '" ' : ''}viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}">${wires}${comps}${texts}</svg>`;
  return opt.small ? svg : `<figure class="fig ckf">${opt.title ? `<figcaption>${opt.title}</figcaption>` : ''}${svg}</figure>`;
}
/* FIG wraps a hand-drawn SVG. ARW draws an arrow from (x1,y1) to (x2,y2). */
function FIG(W, H, inner, alt, title){ return `<figure class="fig ckf">${title ? `<figcaption>${title}</figcaption>` : ''}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}" font-size="13" fill="currentColor">${inner}</svg></figure>`; }
function ARW(x1, y1, x2, y2, col, wd){ const a = Math.atan2(y2 - y1, x2 - x1), p = (d, r) => (x2 - r * Math.cos(a + d)).toFixed(1) + ' ' + (y2 - r * Math.sin(a + d)).toFixed(1);
  return `<path d="M${x1} ${y1} L${x2} ${y2} M${p(.45, 9)} L${x2} ${y2} L${p(-.45, 9)}" fill="none" stroke="${col || 'currentColor'}" stroke-width="${wd || 2.2}" stroke-linecap="round"/>`; }
const CKT = {};
(() => {
  const loop = (a, b, c, d) => ['w', a, b, c, b, c, d, a, d, a, b];
  const below = [0, 30], B = 'below';
  // battery, two resistors, voltmeter across the first, switch across the second
  const twoR = (o) => CK(400, 225, [loop(50, 50, 350, 150), ['w', 100, 150, 100, 195, 180, 195, 180, 150], ['w', 220, 150, 220, 195, 300, 195, 300, 150],
    ['B', o.am ? 130 : 200, 50, 'h', o.emf || ''], ...(o.am ? [['A', 270, 50, 'h']] : []), ['R', 140, 150, 'h', o.r1 || ''], ['R', 260, 150, 'h', o.r2 || ''], ['V', 140, 195, 'h', '', [0, 0]], ['S', 260, 195, 'h'],
    ['d', 100, 150], ['d', 180, 150], ['d', 220, 150], ['d', 300, 150]], 'Circuit: a battery' + (o.am ? ' and ammeter' : '') + ' in series with two resistors. A voltmeter is across the first resistor and a switch is across the second.');
  const twoCells = (c, r) => CK(400, 200, [['w', 80, 45, 320, 45], ['w', 80, 100, 320, 100], ['w', 80, 45, 80, 160, 320, 160, 320, 45], ['C', 200, 45, 'h', c, [0, -20]], ['C', 200, 100, 'h', c, [0, -20]], ['R', 200, 160, 'h', r, below], ['d', 80, 100], ['d', 320, 100]],
    'Circuit: two cells in parallel, connected across one resistor.');
  const cellVS = (o) => CK(400, 215, [['w', 80, 45, 320, 45], ['w', 80, 105, 320, 105], ['w', 80, 45, 80, 170, 320, 170, 320, 45], ['V', 200, 45, 'h'], ['C', 200, 105, 'h', o.cell || '', [0, -20]], o.left, o.right, ['d', 80, 105], ['d', 320, 105]], o.alt);
  const bridge = (o) => CK(400, 225, [['w', 70, 40, 330, 40], ['w', 70, 105, 330, 105], ['w', 70, 185, 330, 185], ['w', 70, 40, 70, 185], ['w', 330, 40, 330, 185], ['w', 200, 105, 200, 185],
    [o.batt ? 'B' : 'C', 200, 40, 'h', o.emf || '', [0, -19]], ['R', 135, 105, 'h', o.l[0]], [o.kind || 'R', 265, 105, 'h', o.l[1], o.kind === 'LDR' ? [0, 30] : null], ['R', 135, 185, 'h', o.l[2]], ['R', 265, 185, 'h', o.l[3]], ['V', 200, 145, 'h', '', [0, 0]],
    ['d', 200, 105, o.x || '', [7, -8]], ['d', 200, 185, o.y || '', [7, 18]], ['d', 70, 105], ['d', 330, 105]], o.alt);
  const track = (a, b, emf) => CK(400, 230, [loop(70, 40, 330, 130), ['w', 90, 130, 90, 200, 235, 200, 235, 168], ['B', 200, 40, 'h', emf, [0, -19]],
    ['raw', '<rect x="115" y="121" width="170" height="18" fill="var(--ckbg, var(--bg))" stroke="currentColor" stroke-width="2.2"/><path d="M235 168 V143 m-5 8 l5 -8 l5 8" stroke="currentColor" stroke-width="2.2" fill="none"/>'],
    ['V', 160, 200, 'h', '', [0, 0]], ['d', 90, 130], ['t', 108, 158, a], ['t', 292, 158, b], ['t', 248, 164, 'C', 'start'], ['t', 200, 114, 'uniform resistance track']],
    'Circuit: a battery connected across a uniform resistance track from ' + a + ' to ' + b + '. A voltmeter is connected between ' + a + ' and a sliding contact C on the track.');
  const series = (items, alt, extra) => CK(400, extra ? 225 : 185, [loop(60, 50, 340, 150)].concat(items), alt);
  const earth = (x, y) => ['raw', `<path d="M${x} ${y} v14 m-13 0 h26 m-21 6 h16 m-11 6 h6" stroke="currentColor" stroke-width="2.2" fill="none"/>`];
  const mini = (items, alt) => CK(230, 150, items, alt, { small: 190 });
  const top = [['w', 20, 25, 210, 25], ['C', 75, 25, 'h'], ['A', 150, 25, 'h', 'A₁', [22, -6, 'start']]];

  CKT['June 2017'] = {
    '04.2': CK(660, 185, [loop(40, 50, 300, 130), ...[80, 115, 150, 185, 220, 255].map(x => ['C', x, 50, 'h']), ['L', 170, 130, 'h'], ['t', 170, 172, 'Circuit 1'],
      ['w', 360, 40, 620, 40], ['w', 360, 85, 620, 85], ['w', 360, 40, 360, 140, 620, 140, 620, 40], ...[430, 490, 550].flatMap(x => [['C', x, 40, 'h'], ['C', x, 85, 'h']]), ['L', 490, 140, 'h'], ['t', 490, 178, 'Circuit 2'], ['d', 360, 85], ['d', 620, 85]],
      'Circuit 1: six cells in series connected to a lamp. Circuit 2: two rows of three cells, the rows in parallel, connected to a lamp.'),
    '25': series([['B', 200, 50, 'h', '6.0 V', [0, -19]], ['LED', 140, 150, 'h', 'LED', below], ['R', 260, 150, 'h', 'R']], 'Circuit: a 6.0 V supply in series with an LED and a resistor R.'),
    '28': track('P', 'Q', ''),
    '29': bridge({ batt: 1, emf: '12 V', l: ['2.0 Ω', '4.0 Ω', '3.0 Ω', '3.0 Ω'], x: 'X', y: 'Y', alt: 'Circuit: a 12 V supply across two parallel branches. The top branch has a 2.0 ohm resistor then a 4.0 ohm resistor, with X between them. The bottom branch has two 3.0 ohm resistors, with Y between them. A voltmeter is connected between X and Y.' })
  };
  CKT['June 2019'] = {
    'Q07': cellVS({ cell: 'cell', left: ['L', 150, 170, 'h'], right: ['VR', 250, 170, 'h'], alt: 'Circuit: a cell in series with a lamp and a variable resistor. A voltmeter is connected across the cell.' }),
    '23': CK(420, 200, [['w', 40, 90, 200, 90], ['w', 200, 90, 200, 45, 360, 45, 360, 135, 200, 135, 200, 90], ['w', 360, 135, 360, 150], earth(360, 150), ['R', 120, 90, 'h', '30 Ω'], ['R', 280, 45, 'h', '20 Ω'], ['R', 280, 135, 'h', ''],
      ['d', 40, 90, 'P', [-4, -10, 'middle']], ['d', 200, 90], ['d', 360, 135], ['t', 70, 110, '2.0 A →'], ['t', 225, 36, '1.5 A →']],
      'Circuit: a current of 2.0 A flows from P through a 30 ohm resistor to a junction. From there 1.5 A flows through a 20 ohm resistor to earth, and the rest flows through another resistor to earth.'),
    '24': series([['B', 200, 50, 'h', '12 V', [0, -19]], ['V', 140, 150, 'h', '10 kΩ', below], ['R', 260, 150, 'h', '']], 'Circuit: a 12 V supply in series with a voltmeter of resistance 10 kilohms and a resistor.'),
    '26': bridge({ kind: 'LDR', l: ['P', 'LDR', 'Q', 'R'], alt: 'Bridge circuit: a cell across two parallel branches. The top branch has resistor P then an LDR. The bottom branch has resistor Q then resistor R. A voltmeter joins the mid-points of the branches.' })
  };
  CKT['June 2020'] = {
    'Q02': CK(420, 230, [loop(60, 70, 360, 180), ['raw', '<ellipse cx="210" cy="70" rx="78" ry="34" fill="var(--ckbg, var(--bg))" stroke="currentColor" stroke-width="2.2"/><path d="M150 70 h28 M178 50 q14 20 0 40 M270 70 h-28 M242 56 v28" stroke="currentColor" stroke-width="2.6" fill="none"/><path d="M150 8 l22 36 m-9 -4 l9 4 l0 -10 M172 8 l22 36 m-9 -4 l9 4 l0 -10" stroke="#5B3DF5" stroke-width="1.8" fill="none"/>'],
      ['uA', 130, 180, 'h'], ['B', 270, 180, 'h', 'variable pd V', [0, 32]], ['raw', '<path d="M250 198 L290 160 m-9 1 l9 -1 l-1 9" stroke="currentColor" stroke-width="2.2" fill="none"/>'],
      ['t', 128, 16, 'light'], ['t', 150, 126, 'metal surface'], ['t', 272, 126, 'collecting electrode'], ['t', 262, 28, 'vacuum tube', 'start']],
      'Circuit: a vacuum tube containing a metal surface and a collecting electrode. Light shines on the metal surface. The tube is in series with a microammeter and a variable supply.'),
    'Q05': CK(420, 200, [['w', 60, 45, 360, 45], ['w', 60, 165, 360, 165], ['w', 60, 45, 60, 165], ['w', 160, 45, 160, 165], ['w', 260, 45, 260, 165], ['w', 360, 45, 360, 165], ['B', 60, 105, 'v', '9.0 V', [-22, 5, 'end']], ['L', 160, 105, 'v'], ['L', 260, 105, 'v'], ['L', 360, 105, 'v'],
      ['d', 160, 45], ['d', 260, 45], ['d', 160, 165], ['d', 260, 165]], 'Circuit: a 9.0 V supply connected to three lamps in parallel.'),
    '27': bridge({ kind: 'TH', l: ['P', 'T', 'Q', 'R'], alt: 'Bridge circuit: a cell across two parallel branches. The top branch has resistor P then thermistor T. The bottom branch has resistor Q then resistor R. A voltmeter joins the mid-points of the branches.' }),
    '28': twoCells('E, r', 'R'),
    '29': cellVS({ left: ['S', 150, 170, 'h'], right: ['R', 250, 170, 'h', '4.0 Ω', below], alt: 'Circuit: a cell with a voltmeter across it. A switch and a 4.0 ohm resistor in series are connected across the cell.' })
  };
  CKT['June 2021'] = {
    'Q06': series([['B', 200, 50, 'h', '6.0 V', [0, -19]], ['LDR', 140, 150, 'h', 'LDR', below], ['R', 260, 150, 'h', '60 kΩ']], 'Circuit: a 6.0 V supply in series with an LDR and a 60 kilohm resistor.'),
    '27': twoR({ emf: '4.5 V', r1: 'R₁', r2: 'R₂' }),
    '28': twoCells('1.2 V, 2.0 Ω', '5.0 Ω'),
    '29': CK(400, 225, [loop(60, 50, 340, 150), ['w', 220, 150, 220, 195, 300, 195, 300, 150], ['B', 200, 50, 'h', '20 V', [0, -19]], ['R', 140, 150, 'h', 'X'], ['R', 260, 150, 'h', 'Y'], ['V', 260, 195, 'h', '', [0, 0]], ['d', 220, 150], ['d', 300, 150]],
      'Circuit: a 20 V supply in series with resistors X and Y. A voltmeter is connected across Y.')
  };
  const lampCkt = par => CK(400, par ? 235 : 190, [loop(60, 50, 340, 150), ...(par ? [['w', 140, 150, 140, 205, 260, 205, 260, 150], ['d', 140, 150], ['d', 260, 150]] : []),
    ['raw', '<rect x="120" y="22" width="160" height="52" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="5 4"/>'], ['B', 160, 50, 'h'], ['R', 235, 50, 'h', '1.5 Ω', [0, -13]], ['t', 200, 90, 'battery'],
    ...(par ? [['L', 200, 150, 'h'], ['VR', 200, 205, 'h']] : [['L', 140, 150, 'h'], ['VR', 260, 150, 'h']])],
    par ? 'Circuit: a battery with internal resistance connected to a lamp, with a variable resistor in parallel with the lamp.' : 'Circuit: a battery with internal resistance in series with a lamp and a variable resistor.');
  CKT['June 2022'] = { '04.4': lampCkt(false), '04.5': lampCkt(true) };
  CKT['June 2023'] = {
    'Q03': series([['C', 200, 50, 'h', 'ε, r', [0, -20]], ['R', 140, 150, 'h', 'V₁'], ['R', 260, 150, 'h', 'V₂'], ['t', 300, 42, 'I →']], 'Circuit: a cell of emf epsilon and internal resistance r in series with two resistors, which have pds V1 and V2 across them. The current is I.'),
    '03.2': track('A', 'B', '4.50 V, r'),
    '27': { opts: [
      mini([...top, ['w', 20, 25, 20, 120, 210, 120, 210, 25], ['w', 20, 75, 210, 75], ['R', 75, 75, 'h'], ['A', 150, 75, 'h', 'A₂', [22, -6, 'start']], ['R', 115, 120, 'h']], 'two resistors in parallel, with ammeter A2 in one branch'),
      mini([...top, ['w', 20, 25, 20, 135, 210, 135, 210, 25], ['w', 20, 65, 210, 65], ['w', 20, 100, 210, 100], ['R', 75, 65, 'h'], ['A', 150, 65, 'h', 'A₂', [22, -6, 'start']], ['R', 115, 100, 'h'], ['R', 115, 135, 'h']], 'three resistors in parallel, with ammeter A2 in one branch'),
      mini([...top, ['w', 20, 25, 20, 100, 210, 100, 210, 25], ['R', 60, 100, 'h'], ['A', 115, 100, 'h', 'A₂', [0, 32]], ['R', 170, 100, 'h']], 'two resistors in series, with ammeter A2 between them'),
      mini([...top, ['w', 20, 25, 20, 100, 90, 100], ['w', 90, 100, 90, 75, 210, 75], ['w', 90, 100, 90, 125, 210, 125], ['w', 210, 25, 210, 125], ['R', 52, 100, 'h'], ['A', 122, 75, 'h', 'A₂', [0, -20]], ['R', 172, 75, 'h'], ['R', 150, 125, 'h']], 'one resistor in series with a parallel pair, with ammeter A2 in one branch of the pair')] }
  };
  CKT['June 2025'] = { '28': twoR({ am: 1 }) };
  CKT['Specimen'] = {
    '15': CK(400, 225, [loop(60, 50, 340, 150), ['w', 220, 150, 220, 195, 300, 195, 300, 150], ['C', 140, 50, 'h'], ['A', 260, 50, 'h'], ['R', 140, 150, 'h'], ['VR', 260, 150, 'h', 'R', [30, -14]], ['V', 260, 195, 'h', '', [0, 0]], ['d', 220, 150], ['d', 300, 150]],
      'Circuit: a cell in series with an ammeter, a fixed resistor and a variable resistor R. A voltmeter is connected across R.'),
    '16': cellVS({ cell: 'cell: emf ε, internal resistance r', left: ['S', 150, 170, 'h'], right: ['R', 250, 170, 'h', 'resistance r', below], alt: 'Circuit: a cell with a voltmeter across it. A switch and a resistor in series are connected across the cell.' })
  };
})();
/* FLINES traces gravitational (or electric, for like negative charges) field lines that end on point masses. masses: [[x, y, relative mass, number of lines]] */
function FLINES(masses, W, H, col){
  let out = '';
  masses.forEach(([mx, my, mm, n]) => { for (let i = 0; i < n; i++){
    const a = 2 * Math.PI * (i + .5) / n; let x = mx + 9 * Math.cos(a), y = my + 9 * Math.sin(a); const pts = [[x, y]];
    for (let s = 0; s < 600; s++){ let gx = 0, gy = 0; masses.forEach(([px, py, pm]) => { const dx = px - x, dy = py - y, r = Math.hypot(dx, dy) + 1e-6; gx += pm * dx / r ** 3; gy += pm * dy / r ** 3; });
      const g = Math.hypot(gx, gy); if (g < 1e-9) break; x -= 3 * gx / g; y -= 3 * gy / g; pts.push([x, y]); if (x < 4 || x > W - 4 || y < 4 || y > H - 4) break; }
    out += `<path d="M${pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L')}" fill="none" stroke="${col || '#5B3DF5'}" stroke-width="1.4"/>`;
    const k = Math.min(pts.length - 2, 14); if (k > 3) out += ARW(pts[k + 1][0], pts[k + 1][1], pts[k][0], pts[k][1], col || '#5B3DF5', 1.4); } });
  return out;
}
/* ELINES traces electric field lines out of positive charges. charges: [[x, y, q, lines]] (lines only used for q > 0) */
function ELINES(ch, W, H, col, rev){
  let out = '';
  ch.filter(c => c[2] > 0).forEach(([mx, my, mq, n]) => { for (let i = 0; i < n; i++){
    const a = 2 * Math.PI * (i + .5) / n; let x = mx + 9 * Math.cos(a), y = my + 9 * Math.sin(a); const pts = [[x, y]];
    for (let s = 0; s < 900; s++){ let ex = 0, ey = 0, hit = false; ch.forEach(([px, py, pq]) => { const dx = x - px, dy = y - py, r = Math.hypot(dx, dy) + 1e-6; if (pq < 0 && r < 9) hit = true; ex += pq * dx / r ** 3; ey += pq * dy / r ** 3; });
      const e = Math.hypot(ex, ey); if (hit || e < 1e-12) break; x += 3 * ex / e; y += 3 * ey / e; pts.push([x, y]); if (x < 4 || x > W - 4 || y < 4 || y > H - 4) break; }
    out += `<path d="M${pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L')}" fill="none" stroke="${col || '#5B3DF5'}" stroke-width="1.4"/>`;
    const k = Math.min(pts.length - 2, 12); if (k > 3) out += rev ? ARW(pts[k + 1][0], pts[k + 1][1], pts[k][0], pts[k][1], col || '#5B3DF5', 1.4) : ARW(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], col || '#5B3DF5', 1.4); } });
  return out;
}
