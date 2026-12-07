/* Backgrounds for the scribble pad, for parts where the student draws, plots or annotates.
   Value: a figure caption in the same paper ('Figure 2'), 'name:<fig>' for a named app figure, or SVG/figure HTML. */
function AX(xl, yl, o){
  o = o || {}; const W = o.w || 480, H = o.h || 280, T = 18, B = H - 36, R = W - 18, L = o.cross ? W / 2 : 50, X0 = o.cross ? 18 : L, y0 = (o.mid || o.cross) ? (T + B) / 2 : B;
  let s = `<svg viewBox="0 0 ${W} ${H}" font-size="13" fill="currentColor"><path d="M${X0} ${y0} H${R} m-9 -5 l9 5 l-9 5 M${L} ${B} V${T} m-5 9 l5 -9 l5 9" fill="none" stroke="currentColor" stroke-width="1.8"/>`;
  s += `<text x="${R}" y="${y0 + (o.mid || o.cross ? -10 : 30)}" text-anchor="end">${xl}</text><text x="${L + 10}" y="${T + 6}">${yl}</text>`;
  (o.xt || []).forEach(([f, l]) => { const x = L + f * (R - 14 - L); s += `<path d="M${x} ${y0} v6" stroke="currentColor" stroke-width="1.5"/><text x="${x}" y="${y0 + 20}" text-anchor="middle">${l}</text>`; });
  (o.yt || []).forEach(([f, l]) => { const y = y0 - f * (y0 - T - 12); s += `<path d="M${L} ${y} h-6" stroke="currentColor" stroke-width="1.5"/><text x="${L - 9}" y="${y + 4}" text-anchor="end">${l}</text>`; });
  return s + (o.extra || '') + '</svg>';
}
const PADS = {
  '1|June 2024': { '07.4': AX('time', 'displacement', { w: 600, h: 220, mid: true }) },
  '1|June 2023': { '03.4': AX('position of C', 'pd between A and C', { xt: [[0, 'A'], [1, 'B']], yt: [[1, '3.0 V']] }), '04.3': 'name:prism' },
  '1|June 2025': { '03.1': AX('displacement', 'acceleration', { cross: true }) },
  '1|Specimen': { '02.3': 'Figure 1' },
  '2|June 2017': { '06.6': 'Figure 5' },
  '2|June 2018': { '03.3': GRAPH({ x: [0, 4, 1, 't / s'], y: [0, 7, 1, 'pd across capacitor / V'], sub: 5 }), '07.1': GRAPH({ x: [79, 85, 1, 'proton number Z'], y: [124, 131, 1, 'neutron number N'], points: [[82, 130]], marks: [[82, 130, 'lead-212']] }) },
  '2|June 2019': { '04.2': 'Figure 2', '05.4': 'Figure 3' },
  '2|June 2020': { '04.3': 'Figure 5', '05.2': 'Figure 9' },
  '2|June 2021': { '01.4': AX('θ / °', 'C', { xt: [[0, '0'], [.5, '180'], [1, '360']] }), '04.3': 'Figure 3' },
  '2|June 2022': { '02.4': 'Figure 1', '03.2': 'Figure 2', '04.4': AX('r', 'g', { xt: [[0, '0'], [1 / 3, 'R'], [2 / 3, '2R'], [1, '3R']] }), '06.3': 'Figure 7' },
  '2|June 2023': { '04.1': AX('d', 'E', { xt: [[0, 'mesh'], [1, 'wire']] }), '06.2': AX('θ', 'intensity') },
  '2|June 2024': { '02.1': 'Figure 2' },
  '2|June 2025': { '01.3': AX('angle', 'intensity'), '05.4': GRAPH({ x: [0, 150, 25, 't / s'], y: [-70, 70, 10, 'current / μA'], sub: 5 }), '06.2': 'Figure 4' },
  '3|June 2017': { '01.4': 'Figure 2', '02.5': 'Figure 5', '02.6': 'Figure 5', '03.3': GRAPH({ x: [0, 14, 2, 'n'], y: [3.4, 5.4, 0.2, 'ln (x / cm)'], sub: 5 }) },
  '3|June 2018': { '03.4': GRAPH({ w: 520, x: [-350, 100, 50, 'θ / °C'], y: [0, 250, 50, 'V / cm³'], sub: 5 }), '03.5': GRAPH({ w: 520, x: [-350, 100, 50, 'θ / °C'], y: [0, 250, 50, 'V / cm³'], sub: 5 }) },
  '3|June 2019': { '02.7': 'Figure 3' },
  '3|June 2020': { '01.6': GRAPH({ x: [0, 16, 2, 'n'], y: [-1.86, -1.6, 0.02, 'ln (Aₙ / m)'], sub: 2, L: 66 }), '03.1': 'Figure 4', '03.7': 'Figure 5' },
  '3|June 2021': { '02.3': 'Figure 3' },
  '3|June 2022': { '04.3': 'Figure 3', '04.6': 'Figure 4' },
  '3|June 2023': { '02.5': GRAPH({ x: [0, 6.4, 0.8, 'V / V'], y: [0, 4.5, 0.5, 'P / W'], sub: 4 }), '03.7': GRAPH({ x: [0, 1, 0.25, 'x ÷ r'], y: [-0.6, 0.6, 0.2, 'horizontal flux density / mT'], sub: 5 }) },
  '3|June 2024': { '03.5': 'Figure 4a: two magnets' },
  '3|June 2025': { '03.4': GRAPH({ x: [6.8, 7.6, 0.1, 'ln (T / K)'], y: [0, 3, 0.5, 'ln (P₁ / W)'], sub: 5 }) },
  '3|Specimen': { '03.2': 'Figure 2', '03.4': GRAPH({ w: 500, x: [0, 9, 1, '(1 ÷ λ²) / 10⁻⁶ nm⁻²'], y: [1.5, 1.545, 0.005, 'n'], sub: 5, L: 66 }) }
};
