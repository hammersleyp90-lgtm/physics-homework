/* A made-up finished attempt by the example student, so the example shows what a completed, marked paper looks like. */
function sampleStrokes(kind){
  let seed = 7; const j = () => { seed = (seed * 9301 + 49297) % 233280; return (seed / 233280 - .5) * 3; };
  const line = (x1, y1, x2, y2, n) => Array.from({ length: (n || 14) + 1 }, (_, i) => [x1 + (x2 - x1) * i / (n || 14) + j(), y1 + (y2 - y1) * i / (n || 14) + j()]);
  const dash = (x1, y1, x2, y2, k) => Array.from({ length: k }, (_, i) => line(x1 + (x2 - x1) * i / k, y1 + (y2 - y1) * i / k, x1 + (x2 - x1) * (i + .55) / k, y1 + (y2 - y1) * (i + .55) / k, 3));
  const head = (x, y, a) => [line(x, y, x - 14 * Math.cos(a - .45), y - 14 * Math.sin(a - .45), 4), line(x, y, x - 14 * Math.cos(a + .45), y - 14 * Math.sin(a + .45), 4)];
  if (kind === 'ray') return [line(60, 110, 420, 110, 24), ...dash(240, 20, 240, 200, 9), line(125, 15, 240, 110), ...head(190, 69, .69), line(240, 110, 345, 205), ...head(300, 164, .74),
    line(215, 80, 228, 70, 4), line(228, 70, 240, 74, 4), line(252, 142, 262, 150, 4), line(240, 150, 262, 150, 4)];
  if (kind === 'tri') return [line(300, 25, 300, 195), ...head(300, 195, Math.PI / 2), line(300, 195, 115, 135), ...head(115, 135, Math.PI + .31), line(115, 135, 300, 25), ...head(300, 25, -.54),
    line(312, 100, 326, 100, 3), line(319, 93, 319, 107, 3)];
  if (kind === 'sine') return [line(50, 20, 50, 200), line(50, 110, 560, 110, 30), Array.from({ length: 81 }, (_, i) => [50 + i * 6 + j() * .6, 110 - 70 * Math.cos(i * 6 / 240 * 2 * Math.PI) + j() * .6]),
    line(40, 40, 60, 40, 3), line(40, 180, 60, 180, 3), line(290, 100, 290, 120, 3), line(530, 100, 530, 120, 3)];
  return [];
}
const SAMPLE_ATTEMPT = () => ({ locked: true, done: true, step: 0, started: Date.now() - 6900000, timed: true, sample: true,
  answers: {
    '01.1': 'gravity, electromagnetic, strong nuclear, weak nuclear',
    '01.2': 'proton, electron and a neutrino',
    '01.3': 'The weak interaction, because a down quark changes into an up quark.',
    '01.4': 'Virtual photons are exchanged between the protons. This causes a repulsive force so they move apart.',
    '02.1': 'π⁻ meson, hadron\nK⁰ meson, hadron\np baryon, hadron\nΛ⁰ baryon, hadron',
    '02.2': 'Strangeness must be conserved.\nBefore = 0, after = −1 + −1 = −2, so it can’t happen.',
    '02.3': 'K⁰ = 497.8 MeV, two pions = 2 × 139.6 = 279.2 MeV\nKaon is bigger by 218.6 MeV. The extra becomes kinetic energy of the pions.',
    '02.4': 'The positron meets an electron and they annihilate, making two photons.',
    '03.1': '1.52 sin 40 = 1.33 sin r\nsin r = 0.7346\nr = 47.3°',
    '03.2': 'sin c = 1.52 ÷ 1.33 = 1.14 ?? can’t do sin⁻¹ of this',
    '03.3': 'In a spectrometer, to work out which elements are in a sample from its spectrum.',
    '03.4': 'd = λ / sin θ = 589 × 10⁻⁹ / sin 20.7 = 1.67 × 10⁻⁶ m\nN = 1/d = 6.0 × 10⁵ lines per metre',
    '03.5': 'In second order the angles are bigger so the lines are more spread out.',
    '04.1': 'Momentum before = 0, so He-3 and neutron have equal and opposite momentum.\nKE = p²/2m. He-3 is 3 times heavier so it gets 1/4. Neutron gets 3/4 = 75%.',
    '04.2': 'KE = 0.75 × 5.2 × 10⁻¹³ = 3.9 × 10⁻¹³ J\nv = √(2 × 3.9 × 10⁻¹³ / 1.675 × 10⁻²⁷) = 2.16 × 10⁷ m/s',
    '05.1': 'T₁ cos 12 = T₂ cos 18  →  T₁ = 0.972 T₂\nT₁ sin 12 + T₂ sin 18 = 720\n0.202 T₂ + 0.309 T₂ = 720\nT₂ = 1410 N, T₁ = 1370 N\n(triangle of forces drawn below)',
    '05.2': 'GPE lost = 720 × 6.0 = 4320 J\nm = 720 / 10 = 72 kg\nKE = ½ × 72 × 8.2² = 2421 J\nwork against resistance = 4320 − 2421 = 1899 J\nF = 1899 / 45 = 42 N',
    '05.3': 'The padding squashes so the rider takes longer to stop. Force = change in momentum ÷ time, so the force is smaller.',
    '06.1': 'R total = 9.0 / 0.015 = 600 Ω\n600 − 420 = 180 Ω',
    '06.2': 'R = 4.2 / 0.015 = 280 Ω\nln(280/420) = B(1/333 − 1/293)\n−0.405 = B × −4.10 × 10⁻⁴\nB = 989',
    '06.3': 'The current heats up the thermistor so its resistance changes.',
    '06.4': 'Put ammeters at X, Y and Z. They all read the same, so charge is conserved.\nPut a voltmeter across the resistor and one across the thermistor. They add up to 9 V, so energy is conserved.',
    '07.1': '6.0 mm',
    '07.2': 'λ = 1.20 / 2 = 0.60 m\nv = 480 × 0.60 = 288 m/s',
    '07.3': 'in phase',
    '07.4': 'Starts at +6 mm, down to −6 mm and back (sketch below).',
    ...Object.fromEntries(SECB['June 2024'].map(x => [x.id, ['11', '15', '19', '24', '27', '31'].includes(x.id) ? (x.a + 1) % 4 : x.a])) },
  marks: { '01.1': 1, '01.2': 0, '01.3': 2, '01.4': 2, '02.1': 2, '02.2': 2, '02.3': 2, '02.4': 1, '03.1': 2, '03.2': 0, '03.3': 1, '03.4': 3, '03.5': 1, '04.1': 2, '04.2': 2,
    '05.1': 4, '05.2': 4, '05.3': 2, '06.1': 2, '06.2': 3, '06.3': 1, '06.4': 3, '07.1': 0, '07.2': 2, '07.3': 1, '07.4': 2 },
  green: { '01.2': 'It’s an electron ANTIneutrino, not a neutrino.', '01.4': 'The photons carry momentum, so each proton’s momentum changes.',
    '02.2': 'Also say charge and baryon number ARE conserved.', '02.4': 'Two photons in opposite directions, to conserve momentum.',
    '03.2': 'Upside down! sin c = n₂/n₁ = 1.33/1.52, so c = 61°.', '03.5': 'sin θ = nλ/d, so the difference in sin θ doubles for n = 2.',
    '05.2': 'Use g = 9.81: m = 73.4 kg, KE = 2470 J, F = 41 N.', '05.3': 'Say the change in momentum is the same.',
    '06.2': 'Forgot the unit: K.', '06.3': '…so it no longer measures the temperature of its surroundings.',
    '07.1': 'Each progressive wave has HALF the antinode amplitude: 3.0 mm.', '07.4': 'Add the period: T = 1/480 = 2.1 ms.' },
  pads: { '03.1': sampleStrokes('ray'), '05.1': sampleStrokes('tri'), '07.4': sampleStrokes('sine') } });
// scores for other papers the example student has finished (shown in the lists; only June 2024 Paper 1 opens)
const SAMPLE_DONE = {};
