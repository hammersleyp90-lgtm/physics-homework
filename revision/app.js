/* ---------- app ---------- */
const app = document.getElementById('app');
const TOPICS = [
  { id: 'waves', name: 'Waves', tag: 'Year 12 · AQA 3.3', subs: SUBS, engine: window.BANK_PQW, gen: 'waves.html' },
  { id: 'efields', name: 'Electric fields', tag: 'Year 13 · AQA 3.7.3', subs: EF_SUBS, engine: window.BANK_EFD, gen: 'electric-fields.html',
    data: [['permittivity of free space <i>ε</i><sub>0</sub>', '8.85 × 10<sup>−12</sup> F m<sup>−1</sup>'], ['1 / 4π<i>ε</i><sub>0</sub>', '8.99 × 10<sup>9</sup> m F<sup>−1</sup>'], ['charge of electron <i>e</i>', '−1.60 × 10<sup>−19</sup> C'], ['electron rest mass', '9.11 × 10<sup>−31</sup> kg'], ['proton rest mass', '1.67 × 10<sup>−27</sup> kg'], ['alpha particle', 'charge +2<i>e</i>, mass 6.64 × 10<sup>−27</sup> kg'], ['gravitational constant <i>G</i>', '6.67 × 10<sup>−11</sup> N m<sup>2</sup> kg<sup>−2</sup>'], ['<i>g</i>', '9.81 N kg<sup>−1</sup>']] },
  { id: 'caps', name: 'Capacitors', tag: 'Year 13 · AQA 3.7.4', subs: CAP_SUBS, engine: window.BANK_EFD, gen: 'electric-fields.html', genName: 'Electric fields and capacitors',
    data: [['permittivity of free space <i>ε</i><sub>0</sub>', '8.85 × 10<sup>−12</sup> F m<sup>−1</sup>'], ['1 μF, 1 nF, 1 pF', '10<sup>−6</sup> F, 10<sup>−9</sup> F, 10<sup>−12</sup> F']] },
  { id: 'gfields', name: 'Gravitational fields', tag: 'Year 13 · AQA 3.7.2', subs: GRAV_SUBS, engine: window.BANK_GRV, gen: 'gravitational-fields.html',
    data: [['gravitational constant <i>G</i>', '6.67 × 10<sup>−11</sup> N m<sup>2</sup> kg<sup>−2</sup>'], ['mass of the Earth', '5.97 × 10<sup>24</sup> kg'], ['radius of the Earth', '6.37 × 10<sup>6</sup> m'], ['<i>g</i> at the Earth’s surface', '9.81 N kg<sup>−1</sup>']] },
  { id: 'mfields', name: 'Magnetic fields', tag: 'Year 13 · AQA 3.7.5', subs: MAG_SUBS, engine: window.BANK_MF, gen: 'magnetic-fields.html',
    data: [['charge of electron <i>e</i>', '−1.60 × 10<sup>−19</sup> C'], ['electron rest mass', '9.11 × 10<sup>−31</sup> kg'], ['proton rest mass', '1.67 × 10<sup>−27</sup> kg'], ['alpha particle', 'charge +2<i>e</i>, mass 6.64 × 10<sup>−27</sup> kg'], ['<i>g</i>', '9.81 N kg<sup>−1</sup>']] },
  { id: 'particles', name: 'Particles and radiation', tag: 'Year 12 · AQA 3.2.1', subs: PART_SUBS, engine: window.BANK_PQW, gen: 'particles-and-quantum.html', genName: 'Particles and quantum',
    data: [['Planck constant <i>h</i>', '6.63 × 10<sup>−34</sup> J s'], ['speed of light <i>c</i>', '3.00 × 10<sup>8</sup> m s<sup>−1</sup>'], ['charge of electron <i>e</i>', '−1.60 × 10<sup>−19</sup> C'], ['electron rest mass', '9.11 × 10<sup>−31</sup> kg'], ['proton and neutron rest mass', '1.67 × 10<sup>−27</sup> kg'], ['rest energies', 'electron 0.511 MeV, muon 105.7 MeV, proton 938.3 MeV, neutron 939.6 MeV'], ['quark charges', 'u +⅔, d −⅓, s −⅓ (strange quark has strangeness −1)']] },
  { id: 'quantum', name: 'Quantum phenomena', tag: 'Year 12 · AQA 3.2.2', subs: QUANT_SUBS, engine: window.BANK_PQW, gen: 'particles-and-quantum.html', genName: 'Particles and quantum', data: [['Planck constant <i>h</i>', '6.63 × 10<sup>−34</sup> J s'], ['speed of light <i>c</i>', '3.00 × 10<sup>8</sup> m s<sup>−1</sup>'], ['charge of electron <i>e</i>', '−1.60 × 10<sup>−19</sup> C'], ['electron rest mass', '9.11 × 10<sup>−31</sup> kg'], ['proton and neutron rest mass', '1.67 × 10<sup>−27</sup> kg']] },
  { id: 'electricity', name: 'Electricity', tag: 'Year 12 · AQA 3.5.1', subs: ELEC_SUBS, engine: window.BANK_EL, gen: 'electricity.html', data: [['charge of electron <i>e</i>', '−1.60 × 10<sup>−19</sup> C']] }];
TOPICS.push({ id: 'mechanics', name: 'Mechanics', tag: 'Year 12 · AQA 3.4.1', subs: MECH_SUBS, engine: window.BANK_MECH, gen: 'mechanics.html', data: [['acceleration of free fall <i>g</i>', '9.81 m s<sup>−2</sup>'], ['gravitational field strength <i>g</i>', '9.81 N kg<sup>−1</sup>']] },
  { id: 'measurements', name: 'Measurements and their errors', tag: 'Year 12 · AQA 3.1', subs: MEAS_SUBS, engine: window.BANK_MEA, gen: 'measurements-and-errors.html', data: [['T, G, M, k', '10<sup>12</sup>, 10<sup>9</sup>, 10<sup>6</sup>, 10<sup>3</sup>'], ['c, m, μ, n, p, f', '10<sup>−2</sup>, 10<sup>−3</sup>, 10<sup>−6</sup>, 10<sup>−9</sup>, 10<sup>−12</sup>, 10<sup>−15</sup>'], ['<i>g</i>', '9.81 m s<sup>−2</sup>'], ['charge of electron <i>e</i>', '1.60 × 10<sup>−19</sup> C (magnitude)']] });
TOPICS.push({ id: 'fmech', name: 'Further mechanics', tag: 'Year 13 · AQA 3.6.1', subs: FM_SUBS, engine: window.BANK_FMX, gen: 'further-mechanics.html', data: [['<i>g</i>', '9.81 m s<sup>−2</sup>'], ['full circle', '2π rad = 360°'], ['radius of the Earth', '6.37 × 10<sup>6</sup> m']] });
TOPICS.push({ id: 'nuclear', name: 'Nuclear physics', tag: 'Year 13 · AQA 3.8.1', subs: NUC_SUBS, engine: window.BANK_NUC, gen: 'nuclear-physics.html', data: [['atomic mass unit u', '1.661 × 10<sup>−27</sup> kg ≡ 931.5 MeV'], ['1 MeV', '1.60 × 10<sup>−13</sup> J'], ['proton, neutron', '1.00728 u, 1.00867 u'], ['Avogadro constant <i>N</i><sub>A</sub>', '6.02 × 10<sup>23</sup> mol<sup>−1</sup>'], ['1 / 4π<i>ε</i><sub>0</sub>', '8.99 × 10<sup>9</sup> m F<sup>−1</sup>'], ['Planck constant <i>h</i>, speed of light <i>c</i>', '6.63 × 10<sup>−34</sup> J s, 3.00 × 10<sup>8</sup> m s<sup>−1</sup>'], ['alpha particle', 'charge +2<i>e</i>, mass 6.64 × 10<sup>−27</sup> kg']] });
TOPICS.push({ id: 'materials', name: 'Materials', tag: 'Year 12 · AQA 3.4.2', subs: MAT_SUBS, engine: window.BANK_MAT, gen: 'materials.html', data: [['<i>g</i>', '9.81 N kg<sup>−1</sup>'], ['density of water', '1000 kg m<sup>−3</sup>'], ['Young modulus of steel, copper', '2.0 × 10<sup>11</sup> Pa, 1.3 × 10<sup>11</sup> Pa'], ['1 mm<sup>2</sup>', '10<sup>−6</sup> m<sup>2</sup>']] },
  { id: 'thermal', name: 'Thermal physics', tag: 'Year 13 · AQA 3.6.2', subs: THM_SUBS, engine: window.BANK_THM, gen: 'thermal-physics.html', data: [['molar gas constant <i>R</i>', '8.31 J mol<sup>−1</sup> K<sup>−1</sup>'], ['Boltzmann constant <i>k</i>', '1.38 × 10<sup>−23</sup> J K<sup>−1</sup>'], ['Avogadro constant <i>N</i><sub>A</sub>', '6.02 × 10<sup>23</sup> mol<sup>−1</sup>'], ['specific heat capacity of water', '4200 J kg<sup>−1</sup> K<sup>−1</sup>'], ['specific latent heat of fusion of ice', '3.34 × 10<sup>5</sup> J kg<sup>−1</sup>'], ['specific latent heat of vaporisation of water', '2.26 × 10<sup>6</sup> J kg<sup>−1</sup>'], ['absolute zero', '0 K = −273 °C']] });
TOPICS.push({ id: 'astro', name: 'Astrophysics', tag: 'Year 13 · AQA 3.9 (option)', subs: AST_SUBS, engine: window.BANK_AST, gen: 'astrophysics.html', data: [['Stefan constant <i>σ</i>', '5.67 × 10<sup>−8</sup> W m<sup>−2</sup> K<sup>−4</sup>'], ['Wien constant', '2.90 × 10<sup>−3</sup> m K'], ['1 parsec', '3.08 × 10<sup>16</sup> m = 3.26 light years'], ['1 light year', '9.46 × 10<sup>15</sup> m'], ['1 AU', '1.50 × 10<sup>11</sup> m'], ['Hubble constant <i>H</i>', '65 km s<sup>−1</sup> Mpc<sup>−1</sup>'], ['Sun: mass, radius, power', '1.99 × 10<sup>30</sup> kg, 6.96 × 10<sup>8</sup> m, 3.85 × 10<sup>26</sup> W'], ['<i>G</i>, <i>c</i>', '6.67 × 10<sup>−11</sup> N m<sup>2</sup> kg<sup>−2</sup>, 3.00 × 10<sup>8</sup> m s<sup>−1</sup>']] });
const TOPIC_ORDER = ['measurements', 'particles', 'quantum', 'waves', 'mechanics', 'materials', 'electricity', 'fmech', 'thermal', 'efields', 'caps', 'gfields', 'mfields', 'nuclear', 'astro']; TOPICS.sort((p, q) => TOPIC_ORDER.indexOf(p.id) - TOPIC_ORDER.indexOf(q.id));
TOPICS.forEach(T => T.subs.forEach(s => { s.topic = T; }));
const ALLSUBS = TOPICS.flatMap(T => T.subs), topicOf = id => TOPICS.find(T => T.id === id);
function h(tag, attrs, ...kids){ const e = document.createElement(tag);
  for (const k in (attrs || {})){ const v = attrs[k]; if (v == null || v === false) continue;
    if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
  kids.flat().forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); }); return e; }
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const subOf = c => ALLSUBS.find(s => s.code === c);

/* progress: kept on this device only in the preview */
/* Inside the homework platform this page runs in a frame: the platform hands over the student's saved progress and stores every change against their login.
   Opened on its own (a teacher trying it), progress is kept on this device only. */
const EMBED = (() => { try { return window.parent !== window && window.parent.location.origin === location.origin; } catch (e) { return false; } })();
const blankP = () => ({ read: {}, sim: {}, known: {}, q: {}, at: {} });
let P = blankP(), P_READY = !EMBED;
const fillP = s => { P = blankP(); if (s && typeof s === 'object') ['read', 'sim', 'known', 'q', 'at'].forEach(k => { if (s[k] && typeof s[k] === 'object') P[k] = s[k]; }); if (s && s.last) P.last = s.last; if (s && s.upd) P.upd = s.upd; };
if (!EMBED) try { fillP(JSON.parse(localStorage.getItem('rev-preview-v1'))); } catch (e) {}
const toHost = m => { if (EMBED) window.parent.postMessage(Object.assign({ rev: true }, m), location.origin); };
const saveP = code => { P.upd = Date.now(); if (code) P.at[code] = P.upd;
  if (EMBED) toHost({ type: 'save', P: JSON.parse(JSON.stringify(P)) }); else try { localStorage.setItem('rev-preview-v1', JSON.stringify(P)); } catch (e) {} };
if (EMBED){
  addEventListener('message', e => { if (e.origin !== location.origin || !e.data || !e.data.rev) return;
    if (e.data.type === 'init'){ fillP(e.data.P); P_READY = true; route(); } });
  new ResizeObserver(() => toHost({ type: 'h', h: Math.ceil(document.documentElement.getBoundingClientRect().height) })).observe(document.documentElement);
  document.documentElement.classList.add('embed');
}
function prog(s, S = P){ const k = (S.known[s.code] || []).length, q = S.q[s.code] || { n: 0, got: 0, max: 0 };
  const parts = [S.read[s.code] ? 1 : 0, S.sim[s.code] === 2 ? 1 : 0, Math.min(1, k / s.cards.length), Math.min(1, q.n / 3)];
  return { parts, pct: Math.round(25 * parts.reduce((a, b) => a + b, 0)), k, q }; }

/* routing on a plain #name */
let stopSim = null; const keepScroll = { v: false };
function go(name){ if (location.hash.slice(1) === name) route(); else location.hash = name; }
function route(){ if (stopSim){ stopSim(); stopSim = null; }
  if (!P_READY) return; toHost({ type: 'top', at: location.hash.slice(1) });
  const n = location.hash.slice(1), m = n.match(/^([a-z]{2,3})(?:-(learn|sim|cards|questions))?$/);
  app.replaceChildren(); window.scrollTo(0, 0);
  if (typeof setNav === 'function') setNav(n === '' ? 'home' : n === 'homework' ? 'homework' : 'revise');
  if (n === 'homework' && typeof screenHW === 'function') return screenHW(); if (n === 'revise') return screenHome();
  if (m && subOf(m[1].toUpperCase())) return screenSub(subOf(m[1].toUpperCase()), m[2] || 'learn');
  if (topicOf(n)) return screenTopic(topicOf(n)); if (n.endsWith('-cards') && topicOf(n.slice(0, -6))) return screenAllCards(topicOf(n.slice(0, -6)));
  typeof screenDash === 'function' ? screenDash() : screenHome(); }
addEventListener('hashchange', route);
const back = (label, to) => h('button', { class: 'back', type: 'button', onclick: () => go(to) }, '← ' + label);

function screenHome(){
  app.append(h('h1', {}, 'Revise a topic'), h('p', { class: 'muted' }, 'Pick a topic. Each one takes you through short notes and worked examples, a simulation, flashcards and exam-style questions.'));
  app.append(h('div', { class: 'grid' },
    TOPICS.map(T => { const total = Math.round(T.subs.reduce((a, s) => a + prog(s).pct, 0) / T.subs.length);
      return h('button', { class: 'card tile', type: 'button', onclick: () => go(T.id) }, h('span', { class: 'spec' }, T.tag), h('h2', {}, T.name), h('span', { class: 'muted' }, `${T.subs.length} sub-topics · ${T.subs.reduce((a, s) => a + SIMS[s.code].length, 0)} simulations · ${T.subs.reduce((a, s) => a + s.cards.length, 0)} flashcards · ${T.engine.TEMPLATES.filter(t => T.subs.some(s => s.code === t.replace(/\d+/, ''))).length} question types`), h('div', { class: 'bar', role: 'img', 'aria-label': `${total}% complete` }, h('span', { style: `width:${total}%` }))); }),
    OTHER_TOPICS.map(t => h('div', { class: 'card tile soon' }, h('span', { class: 'spec' }, 'Coming later'), h('h2', {}, t), h('span', { class: 'muted' }, 'Not built yet')))));
  if (!EMBED) app.append(h('p', { class: 'note' }, typeof screenDash === 'function' ? 'Preview: progress here is saved on this device only. On the platform it would be saved to each student’s login.' : 'You have opened the revision pages on their own, so progress is saved on this device only. Students revise from the Revise a topic tab after logging in, which saves their progress to their login.'));
}
function screenTopic(T){
  app.append(back('All topics', typeof screenDash === 'function' ? 'revise' : ''), h('h1', {}, T.name), h('p', { class: 'muted' }, 'Work through each sub-topic in order, or jump to the part you need.'));
  app.append(h('div', { class: 'grid' }, T.subs.map(s => { const p = prog(s);
    return h('button', { class: 'card tile', type: 'button', onclick: () => go(s.code.toLowerCase()) }, h('span', { class: 'spec' }, 'AQA ' + s.spec), h('h2', {}, s.name), h('span', { class: 'muted' }, s.blurb),
      h('div', { class: 'steps' }, ['Learn', 'Simulation', 'Flashcards', 'Questions'].map((t, i) => h('span', { class: 'pill' + (p.parts[i] >= 1 ? ' done' : '') }, (p.parts[i] >= 1 ? '✓ ' : '') + t))),
      h('div', { class: 'bar', role: 'img', 'aria-label': `${p.pct}% complete` }, h('span', { style: `width:${p.pct}%` }))); })));
  app.append(h('div', { class: 'card row', style: 'justify-content:space-between' }, h('div', {}, h('h2', {}, `All ${T.name} flashcards`), h('span', { class: 'muted' }, 'Every card from these sub-topics, shuffled.')), h('button', { class: 'ghost', type: 'button', onclick: () => go(T.id + '-cards') }, 'Start mixed deck')));
}
function screenSub(s, tab){
  const tabs = [['learn', 'Learn'], ['sim', 'Simulation'], ['cards', 'Flashcards'], ['questions', 'Questions']], lc = s.code.toLowerCase();
  const SUBS = s.topic.subs; P.last = { code: s.code, tab }; saveP();
  app.append(back(s.topic.name, s.topic.id), h('div', {}, h('span', { class: 'spec' }, 'AQA ' + s.spec), h('h1', {}, s.name)),
    h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([k, t]) => h('button', { class: 'tab', role: 'tab', type: 'button', 'aria-selected': String(k === tab), onclick: () => go(lc + '-' + k) }, t))));
  const body = h('div', { class: 'stack', role: 'tabpanel' }); app.append(body);
  ({ learn: tabLearn, sim: tabSim, cards: (s, b) => tabCards(s.cards.map((c, i) => ({ id: s.code + i, sub: s, f: c[0], b: c[1] })), b), questions: tabQuestions })[tab](s, body);
  const i = tabs.findIndex(t => t[0] === tab), nx = tabs[i + 1], si = SUBS.indexOf(s), ns = SUBS[si + 1];
  app.append(h('div', { class: 'row', style: 'justify-content:flex-end' }, nx ? h('button', { class: 'primary', type: 'button', onclick: () => go(lc + '-' + nx[0]) }, 'Next: ' + nx[1] + ' →') : ns ? h('button', { class: 'primary', type: 'button', onclick: () => go(ns.code.toLowerCase()) }, 'Next sub-topic: ' + ns.name + ' →') : h('button', { class: 'primary', type: 'button', onclick: () => go(s.topic.id) }, 'Back to ' + s.topic.name)));
}

/* ----- Learn ----- */
function exBox(w, label){ let shown = 0; const ol = h('ol'), btn = h('button', { class: 'ghost', type: 'button' }, 'Show first step'), box = h('div', { class: 'we' }, h('p', { html: `<b>${label}.</b> ` + w.q }), ol, h('div', {}, btn));
  btn.addEventListener('click', () => { if (shown < w.steps.length){ ol.append(h('li', { html: w.steps[shown++] })); btn.textContent = shown < w.steps.length ? 'Show next step' : 'Show answer'; }
    else { box.append(h('div', { class: 'ans', html: 'Answer: ' + w.ans })); btn.remove(); } });
  return box; }
function tabLearn(s, body){
  const sheets = s.sections.map((sec, i) => { const a = h('article', { class: 'sheet', tabindex: '-1' }, h('div', {}, h('span', { class: 'spec' }, `Section ${i + 1} of ${s.sections.length}`), h('h2', {}, sec.t)), h('div', { class: 'stack', html: sec.html }));
    ((FIGMAP[s.code] || {})[i] || []).forEach(k => { const [g, cap] = FIGS[k](); a.append(h('figure', { class: 'dg' }, h('div', { html: g }), h('figcaption', {}, cap))); });
    (sec.eqs || []).forEach(([e, w]) => a.append(h('div', { class: 'eqn' }, h('b', { html: e }), h('span', { html: w }))));
    (sec.ex || []).forEach((w, n) => a.append(exBox(w, 'Worked example' + (sec.ex.length > 1 ? ' ' + (n + 1) : '')))); return a; });
  body.append(h('nav', { class: 'card stack', 'aria-label': 'Sections' }, h('b', {}, 'In this sub-topic'), h('div', { class: 'row' }, s.sections.map((sec, i) => h('button', { class: 'chip', type: 'button', onclick: () => { sheets[i].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); sheets[i].focus({ preventScroll: true }); } }, `${i + 1}. ${sec.t}`))),
    h('span', { class: 'muted', style: 'font-size:.9rem' }, 'In each worked example, try the step yourself before you reveal it.')), ...sheets);
  body.append(h('div', { class: 'trap' }, h('h3', {}, 'Where marks are lost'), h('ul', { style: 'margin:0;padding-left:1.2em' }, s.traps.map(t => h('li', { html: t })))));
  const done = h('button', { class: P.read[s.code] ? 'ghost' : 'primary', type: 'button', onclick: () => { P.read[s.code] = !P.read[s.code]; saveP(s.code); route(); } }, P.read[s.code] ? '✓ Marked as read (undo)' : 'I’ve read and understood this');
  body.append(h('div', {}, done));
}

/* ----- Flashcards ----- */
function tabCards(cards, body){
  const known = c => (P.known[c.sub.code] || []).includes(c.id);
  let deck = cards.filter(c => !known(c)).sort(() => Math.random() - .5), flipped = false;
  const wrap = h('div', { class: 'fcwrap' }); body.append(wrap);
  function draw(){ wrap.replaceChildren(); const nk = cards.filter(known).length;
    wrap.append(h('div', { class: 'muted' }, `${nk} of ${cards.length} known · ${deck.length} left in this round`));
    if (!deck.length){ wrap.append(h('div', { class: 'fc back' }, h('b', {}, nk === cards.length ? 'You know every card in this deck.' : 'Round finished.'), h('span', { class: 'muted' }, 'Come back to these in a few days: spacing out your practice is what makes it stick.')),
      h('button', { class: 'ghost', type: 'button', onclick: () => { cards.forEach(c => { P.known[c.sub.code] = (P.known[c.sub.code] || []).filter(x => x !== c.id); }); [...new Set(cards.map(c => c.sub.code))].forEach(c => { P.at[c] = Date.now(); }); saveP(); deck = cards.slice().sort(() => Math.random() - .5); flipped = false; draw(); } }, 'Start again with all cards')); return; }
    const c = deck[0];
    const card = h('button', { class: 'fc' + (flipped ? ' back' : ''), type: 'button', 'aria-label': flipped ? 'Answer. Press to see the question again' : 'Question. Press to show the answer', onclick: () => { flipped = !flipped; draw(); wrap.querySelector('.fc').focus(); } },
      h('small', {}, (cards.length > 12 ? c.sub.name + ' · ' : '') + (flipped ? 'Answer' : 'Question')), h('span', { html: flipped ? c.b : c.f }), !flipped ? h('span', { class: 'muted', style: 'font-size:.86rem' }, 'Say your answer, then tap to check') : null);
    wrap.append(card);
    if (flipped) wrap.append(h('div', { class: 'row' },
      h('button', { class: 'ghost', type: 'button', onclick: () => { deck.push(deck.shift()); flipped = false; draw(); } }, 'Not yet: show it again'),
      h('button', { class: 'primary', type: 'button', onclick: () => { (P.known[c.sub.code] = P.known[c.sub.code] || []).push(c.id); saveP(c.sub.code); deck.shift(); flipped = false; draw(); } }, 'Got it')));
  }
  draw();
}
function screenAllCards(T){ const SUBS = T.subs; app.append(back(T.name, T.id), h('h1', {}, `All ${T.name} flashcards`)); const b = h('div', { class: 'stack' }); app.append(b);
  tabCards(SUBS.flatMap(s => s.cards.map((c, i) => ({ id: s.code + i, sub: s, f: c[0], b: c[1] }))), b); }

/* ----- Questions (from the platform's question bank) ----- */
const QS = {};
function parseNum(t){ t = t.trim().replace(/−/g, '-').replace(/\s+/g, '').replace(/[x×*]10\^?\(?(-?\d+)\)?/i, 'e$1'); const v = Number(t); return t !== '' && isFinite(v) ? v : null; }
function tabQuestions(s, body){ const E = s.topic.engine;
  const types = s.types || E.TEMPLATES.filter(t => t.replace(/\d+/, '') === s.code), st = QS[s.code] = QS[s.code] || { left: [], cur: null };
  const next = () => { if (!st.left.length) st.left = types.slice().sort(() => Math.random() - .5); const tpl = st.left.pop();
    let q; for (let k = 0; k < 6 && !(q && !q.errors.length); k++) q = E.makeQuestion(tpl, 10000 + Math.floor(Math.random() * 90000)); st.cur = { q, marks: {} }; };
  if (!st.cur) next();
  const tot = P.q[s.code] || { n: 0, got: 0, max: 0 };
  body.append(h('div', { class: 'card row', style: 'justify-content:space-between' },
    h('div', {}, h('b', {}, `${types.length} question types, with new numbers every time`), h('div', { class: 'muted' }, tot.n ? `So far: ${tot.n} question${tot.n === 1 ? '' : 's'} marked · ${tot.got} / ${tot.max} marks (${Math.round(100 * tot.got / tot.max)}%)` : 'Answer on paper, then reveal each mark scheme and mark yourself honestly.')),
    h('button', { class: 'ghost', type: 'button', onclick: () => { next(); route(); } }, 'Different question')));
  if (s.topic.data) body.append(h('details', { class: 'card' }, h('summary', { style: 'font-weight:600;cursor:pointer' }, 'Data you may need'), h('div', { class: 'read', style: 'margin-top:10px' }, s.topic.data.map(([a, b]) => h('div', {}, h('span', { html: a }), h('b', { html: b }))))));
  const { q, marks } = st.cur, figs = q.figures || [q.circuitSvg, q.graph].filter(Boolean);
  const sheet = h('article', { class: 'sheet' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('h2', {}, 'Question'), h('span', { class: 'marks' }, `${q.marks} marks · about ${Math.round(q.marks * 1.25)} minutes`)), h('div', { html: q.stem }),
    ...figs.map((f, i) => h('div', {}, h('b', {}, `Figure ${i + 1}`), h('div', { class: 'fig', html: f }))));
  const finish = h('div', { class: 'row' });
  const update = () => { finish.replaceChildren(); const done = Object.keys(marks).length === q.parts.length; if (!done) return finish.append(h('span', { class: 'muted' }, 'Mark every part to record this question.'));
    const got = Object.values(marks).reduce((a, b) => a + b, 0);
    finish.append(h('b', {}, `You scored ${got} / ${q.marks}.`), h('button', { class: 'primary', type: 'button', onclick: () => { const t = P.q[s.code] = P.q[s.code] || { n: 0, got: 0, max: 0 }; t.n++; t.got += got; t.max += q.marks; saveP(s.code); next(); route(); } }, 'Record and try another')); };
  q.parts.forEach((p, i) => { const L = String.fromCharCode(97 + i), box = h('div', { class: 'part' }, h('div', { class: 'row', style: 'justify-content:space-between;align-items:baseline' }, h('div', { html: `<b>(${L})</b> ` + p.q, style: 'max-width:62ch' }), h('span', { class: 'marks' }, `[${p.marks} mark${p.marks === 1 ? '' : 's'}]`)));
    if (p.options) box.append(h('ol', { type: 'A', style: 'margin:6px 0 2px 24px;padding:0' }, p.options.map(o => h('li', { html: o }))));
    const numeric = typeof p.ans === 'number' && !p.options;
    if (numeric){ const inp = h('input', { class: 'inp', inputmode: 'decimal', 'aria-label': `Your answer to part ${L}`, placeholder: 'your answer' }), fb = h('span', { role: 'status' });
      const chk = () => { const v = parseNum(inp.value); if (v === null) return fb.replaceChildren(h('span', { class: 'muted' }, 'Type a number, e.g. 2.5e-3 or 2.5 × 10^-3'));
        const ok = Math.abs(v - p.ans) <= Math.max(Math.abs(p.ans) * Math.max(.02, p.tol || 0), p.abs || 0) || Number(v.toPrecision(2)) === Number(p.ans.toPrecision(2)) || (p.show != null && v === parseNum(String(p.show).replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '')));
        fb.replaceChildren(h('span', { class: ok ? 'okk' : 'no' }, ok ? '✓ Matches the mark scheme' : '✗ Not the mark scheme answer. Check units and powers of ten, then try again.')); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') chk(); });
      box.append(h('div', { class: 'row' }, inp, p.unit ? h('span', { html: p.unit }) : null, h('button', { class: 'ghost', type: 'button', onclick: chk }, 'Check'), fb)); }
    const reveal = h('button', { class: 'linkbtn', type: 'button' }, 'Show mark scheme'), msBox = h('div', { class: 'stack' });
    reveal.addEventListener('click', () => { reveal.remove();
      const mk = h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Your mark:'), ...Array.from({ length: p.marks + 1 }, (_, m) => h('button', { class: 'mk', type: 'button', 'aria-pressed': 'false', onclick: ev => { marks[i] = m; mk.querySelectorAll('.mk').forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); update(); } }, String(m))));
      msBox.append(h('div', { class: 'ms', html: p.ms + (numeric ? `<br><b>Answer: ${p.show || E.disp(p.ans)}${p.unit ? (p.unit === '°' ? '' : ' ') + p.unit : ''}</b>` : '') + (p.guide && p.guide.length ? `<br><span class="muted">${p.guide.join('<br>')}</span>` : '') }), mk); });
    box.append(h('div', {}, reveal), msBox); sheet.append(box); });
  update(); sheet.append(finish); body.append(sheet);
  body.append(h('p', { class: 'note' }, h('span', {}, 'These come from the same question bank as the homework packs. For unlimited printable practice there is also the '), h('a', { href: 'https://hammersleyp90-lgtm.github.io/physics-homework/generators/' + s.topic.gen }, (s.topic.genName || s.topic.name) + ' question generator'), '.'));
}
