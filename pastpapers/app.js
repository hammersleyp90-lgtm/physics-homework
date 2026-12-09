/* Past Papers prototype: choose a paper, choose a year, answer the whole paper, lock it in,
   then go through the mark scheme one question at a time and self-mark. Everything stays in this page. */
'use strict';
const PAPERS = [
  { n: 1, name: 'Paper 1', covers: 'Particles, waves, mechanics, materials, electricity and periodic motion', time: '2 hours', marks: 85 },
  { n: 2, name: 'Paper 2', covers: 'Thermal physics, fields and their consequences, and nuclear physics', time: '2 hours', marks: 85 },
  { n: 3, name: 'Paper 3', covers: 'Section A: practical skills and data analysis. Section B: Astrophysics', time: '2 hours', marks: 80 }
];
const YEARS = ['June 2025', 'June 2024', 'June 2023', 'June 2022', 'June 2021', 'June 2020', 'June 2019', 'June 2018', 'June 2017', 'Specimen'];
// finish June 2024 (all 25 multiple-choice questions) and register every rewritten paper
P1_2024.questions[P1_2024.questions.length - 1].parts.push(...P1_2024_MORE);
P1_2024.total = 85; delete P1_2024.note;
const READY = { '1|June 2024': P1_2024 };
ALLPAPERS.forEach(P => {
  if (P.paper === 1 && SECA[P.year]){ P.questions = SECA[P.year].concat(P.questions.slice(-1)); P.total = P.questions.reduce((t, q) => t + q.parts.reduce((u, x) => u + x.m, 0), 0); }
  READY[P.paper + '|' + P.year] = P; });
// Paper 3 Section B (Astrophysics)
Object.values(READY).forEach(P => { const b = P.paper === 3 && SEC3B[P.year]; if (b){ P.questions = P.questions.concat(b); P.time = 120; P.total = P.questions.reduce((t, q) => t + q.parts.reduce((u, x) => u + x.m, 0), 0); } });
// significant figures: say how many, and one more than the value shown for "show that" (sfrules.js)
if (typeof SFRULES !== 'undefined') Object.values(READY).forEach(P => P.questions.forEach(q => (q.parts || []).forEach(x => { if (!x.opts) SFRULES.part(x, q); })));
const QL = q => /^B/.test(q.n) ? 'B' + q.n.slice(1) : +q.n;
// multiple choice matched question-by-question to each real paper
Object.values(READY).forEach(P => { const b = P.paper === 1 && SECB[P.year]; if (b){ P.questions[P.questions.length - 1].parts = b; P.total = P.questions.reduce((t, q) => t + q.parts.reduce((u, x) => u + x.m, 0), 0); } });
// circuit diagrams for questions that describe a circuit
Object.values(READY).forEach(P => { const F = P.paper === 1 && CKT[P.year]; if (!F) return; P.questions.forEach(q => { if (!q.mcq && F['Q' + q.n]) q.intro += F['Q' + q.n];
  q.parts.forEach(x => { const f = F[x.id]; if (!f) return; if (typeof f === 'string') x.q += f; else { if (f.q) x.q += f.q; if (f.opts) x.opts = f.opts; } }); }); });
const GOT = ['Nailed it!', 'Spot on.', 'That’s the one.', 'Right on the money.', 'Bang on.', 'Smashing work!'];
const $ = s => document.querySelector(s);
const app = $('#app');
const h = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  kids.flat().forEach(k => k != null && k !== false && e.append(k.nodeType ? k : document.createTextNode(k)));
  return e;
};
const say = (mood, text, size) => h('div', { html: HT.speak(mood, text, size || 90) });

// one attempt per paper, kept in memory: { answers: {partId: text|optionIndex}, locked, marks: {partId: n}, green: {partId: text}, step, started }
// On the live site (window.PP_LIVE, set by pastpapers.html) attempts come from the student's login and every change is saved back.
const LIVE = window.PP_LIVE || null;
const ATT = LIVE ? {} : { 'p1-2024': SAMPLE_ATTEMPT() };
const SENT = {};
function ppSync(){
  if (!LIVE || !LIVE.ready) return;
  // a paper that was opened but never started is not an attempt
  Object.keys(ATT).forEach(id => { if (!ATT[id].started) return; const j = JSON.stringify(ATT[id]); if (SENT[id] !== j){ SENT[id] = j; LIVE.save(id, ATT[id]); } });
  Object.keys(SENT).forEach(id => { if (!ATT[id] || !ATT[id].started){ delete SENT[id]; LIVE.save(id, null); } });
}
if (LIVE){ setInterval(ppSync, 1500); window.addEventListener('pagehide', ppSync); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') ppSync(); }); }
const NOTAQA = () => h('p', { class: 'card note notaqa', role: 'note' }, h('b', {}, 'These are not actual AQA past papers. '), 'They are practice papers written for HammerTime Physics and based on the AQA A-level Physics paper from each series: the same skills, style and marks, with different questions, numbers and diagrams. They are not produced or endorsed by AQA.');
let PAPER = null, CUR = null, Q = 0, TICK = null;
const allParts = p => p.questions.flatMap(q => q.parts.map(x => Object.assign({}, x, { qq: q })));
// refresh the answered count and question chips without redrawing the page
function upd(){ const c = document.getElementById('cnt'); if (!c) return; const ps = allParts(PAPER); c.textContent = `${ps.filter(x => answered(CUR, x)).length} of ${ps.length} parts answered`; const ch = document.querySelector('.chips'); if (ch) ch.replaceWith(chips()); }
const answered = (a, x) => (x.qq || {}).mcq ? a.answers[x.id] != null : !!String(a.answers[x.id] || '').trim() || !!((a.pads || {})[x.id] || []).length;
const scoreOf = a => allParts(PAPER).reduce((s, x) => s + (x.qq.mcq ? (a.answers[x.id] === x.a ? 1 : 0) : (+a.marks[x.id] || 0)), 0);
const qScore = (a, q) => q.parts.reduce((s, x) => s + (q.mcq ? (a.answers[x.id] === x.a ? 1 : 0) : (+a.marks[x.id] || 0)), 0);
const qMax = q => q.parts.reduce((s, x) => s + x.m, 0);

function nav(){
  if ($('#tabs')) $('#tabs').querySelectorAll('button').forEach(b => b.toggleAttribute('aria-current', b.dataset.t === 'pp'));
}
function screen(...kids){ clearInterval(TICK); ppSync(); app.replaceChildren(...kids.flat().filter(k => k != null && k !== false)); window.scrollTo(0, 0); nav(); }

// 1. choose a paper
function screenPapers(){
  screen(
    h('section', { class: 'ht-hero' }, h('div', {}, h('h1', {}, 'Past papers'), h('p', { class: 'sub' }, 'Full exam-style practice papers. Pick a paper, then a year.')),
      say('happy', 'Full papers are the best exam prep there is. Which one are we smashing today?', 104)),
    h('div', { class: 'grid3' }, PAPERS.map(p => h('button', { class: 'card paper', onclick: () => screenYears(p) },
      h('span', { class: 'pnum' }, p.n), h('h2', {}, p.name), h('p', { class: 'muted' }, p.covers),
      h('p', { class: 'meta' }, `${p.time} · ${p.marks} marks · ${YEARS.filter(y => READY[p.n + '|' + y]).length} papers`)))),
    NOTAQA(), myPapers());
}

function myPapers(){
  const rows = [];
  PAPERS.forEach(p => YEARS.forEach(y => { const P = READY[p.n + '|' + y], a = P && ATT[P.id], sd = SAMPLE_DONE[p.n + '|' + y];
    if (a && a.done) rows.push({ p, y, s: scoreOf2(P, a), t: P.total, P }); else if (sd) rows.push({ p, y, s: sd[0], t: sd[1] }); }));
  if (!rows.length) return null;
  return h('div', { class: 'card' }, h('h2', {}, 'Papers you’ve done'), h('div', { class: 'bars' }, rows.map(r => { const f = r.s / r.t;
    return h('div', { class: 'bar' }, r.P ? h('a', { href: '#', onclick: e => { e.preventDefault(); open(r.P); } }, `${r.p.name} · ${r.y}`) : h('span', {}, `${r.p.name} · ${r.y}`),
      h('div', { class: 'track' }, h('i', { class: f >= .75 ? 'g' : f >= .5 ? 'a' : 'r', style: `width:${100 * f}%` })), h('b', {}, `${Math.round(100 * f)}%`)); })),
    h('p', { class: 'muted small', style: 'margin:10px 0 0' }, `${rows.length} paper${rows.length === 1 ? '' : 's'} done · average ${Math.round(100 * rows.reduce((t, r) => t + r.s / r.t, 0) / rows.length)}%.`));
}
const scoreOf2 = (P, a) => { const keep = PAPER; PAPER = P; const v = scoreOf(a); PAPER = keep; return v; };
// 2. choose a year
function screenYears(p){
  screen(h('button', { class: 'back', onclick: screenPapers }, '← All papers'),
    h('h1', {}, p.name), h('p', { class: 'muted' }, p.covers + ` · ${p.time} · ${p.marks} marks`),
    NOTAQA(),
    p.n === 3 ? h('p', { class: 'card note' }, 'Each paper has Section A (practical skills and data analysis, 45 marks) followed by Section B, the Astrophysics option (35 marks). The specimen paper has Section A only.') : null,
    h('div', { class: 'list' }, YEARS.filter(y => READY[p.n + '|' + y] || SAMPLE_DONE[p.n + '|' + y]).map(y => {
      const P = READY[p.n + '|' + y], a = P && ATT[P.id] && ATT[P.id].started ? ATT[P.id] : null;
      const sd = SAMPLE_DONE[p.n + '|' + y];
      const st = sd ? h('span', { class: 'pill good' }, `Marked · ${sd[0]}/${sd[1]}`) : !P ? h('span', { class: 'pill dim' }, 'Not started') : !a ? h('span', { class: 'pill' }, 'Not started')
        : a.done ? h('span', { class: 'pill good' }, `Marked · ${scoreOf2(P, a)}/${P.total}`) : a.locked ? h('span', { class: 'pill warn' }, 'Marking') : h('span', { class: 'pill warn' }, 'In progress');
      return h('div', { class: 'card row' + (P ? '' : ' off') }, h('div', {}, h('b', {}, `${p.name} · based on ${y}`), h('div', { class: 'muted small' }, P ? (P.questions[P.questions.length - 1].mcq ? `${P.questions.length - 1} written questions + 25 multiple choice` : `${P.questions.length} written questions`) + ` · ${P.total} marks` + (a && a.sample ? ' · Sam’s finished attempt' : '') : sd ? 'Finished by Sam (score only in this example)' : 'Not rewritten yet')),
        h('div', { class: 'rowr' }, st, P && a ? (LIVE ? h('button', { class: 'ghost', onclick: e => { const b = e.currentTarget; if (b.dataset.sure){ delete ATT[P.id]; Q = 0; open(P); } else { b.dataset.sure = 1; b.textContent = 'Clear my answers and marks?'; b.classList.add('warnbtn'); setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = 'Start again'; b.classList.remove('warnbtn'); } }, 5000); } } }, 'Start again') : h('button', { class: 'ghost', onclick: () => { delete ATT[P.id]; Q = 0; open(P); } }, 'Try it blank')) : null, P ? h('button', { class: 'primary', onclick: () => open(P) }, !a ? 'Start' : a.done ? 'Review' : 'Continue') : null));
    })));
}

function open(P){
  PAPER = P; CUR = ATT[P.id] = ATT[P.id] || { answers: {}, marks: {}, green: {}, pads: {}, locked: false, done: false, step: 0, started: null };
  if (CUR.done) return screenResults();
  if (CUR.locked) return screenMark();
  if (!CUR.started) return screenIntro();
  screenAnswer();
}

// 3. before starting
function screenIntro(){
  let timed = true;
  const tg = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: true, onchange: e => { timed = e.target.checked; } }), ` Time me (${PAPER.time % 60 ? PAPER.time + ' minutes' : PAPER.time / 60 + ' hours'}, like the real exam)`);
  screen(h('button', { class: 'back', onclick: () => screenYears(PAPERS[PAPER.paper - 1]) }, '← ' + PAPERS[PAPER.paper - 1].name),
    h('h1', {}, `Paper ${PAPER.paper} · based on ${PAPER.year}`), NOTAQA(),
    h('div', { class: 'card' },
      say('happy', 'Treat it like the real thing: calculator, Data and Formulae Booklet, no notes. You lock in the whole paper at the end, then we mark it together.', 96),
      h('ul', { class: 'how' },
        h('li', {}, 'Answer the questions in any order. Your answers save as you go.'),
        h('li', {}, h('b', {}, 'Lock in'), ' the whole paper when you’ve finished. After that, answers can’t be changed.'),
        h('li', {}, 'Then the mark scheme goes through it with you one question at a time, and you mark your own answers (multiple choice marks itself).')),
      h('p', { class: 'muted small' }, PAPER.note), tg,
      h('button', { class: 'primary big', onclick: () => { CUR.started = Date.now(); CUR.timed = timed; screenAnswer(); } }, 'Start paper')));
}

// 4. answering
function chips(){
  return h('div', { class: 'chips', role: 'tablist' }, PAPER.questions.map((q, i) => {
    const ps = q.parts.map(x => Object.assign({}, x, { qq: q })), done = ps.every(x => answered(CUR, x)), some = ps.some(x => answered(CUR, x));
    return h('button', { class: 'chip' + (i === Q ? ' on' : '') + (done ? ' done' : some ? ' some' : ''), 'aria-current': i === Q ? 'true' : null, onclick: () => { Q = i; screenAnswer(); } }, q.mcq ? 'MCQ' : 'Q' + QL(q));
  }));
}
function timer(){
  if (!CUR.timed) return null;
  const el = h('span', { class: 'timer' });
  const upd = () => { const left = Math.max(0, PAPER.time * 60 - Math.floor((Date.now() - CUR.started) / 1000)); el.textContent = `${Math.floor(left / 3600)}:${String(Math.floor(left / 60) % 60).padStart(2, '0')}:${String(left % 60).padStart(2, '0')} left`; };
  upd(); TICK = setInterval(upd, 1000); return el;
}
function screenAnswer(){
  const q = PAPER.questions[Q], parts = allParts(PAPER), done = parts.filter(x => answered(CUR, x)).length;
  const foot = h('div', { class: 'foot' }, h('span', { class: 'muted', id: 'cnt' }, `${done} of ${parts.length} parts answered`),
    h('div', { class: 'rowr' }, Q > 0 ? h('button', { class: 'ghost', onclick: () => { Q--; screenAnswer(); } }, '← Previous') : null,
      Q < PAPER.questions.length - 1 ? h('button', { class: 'ghost', onclick: () => { Q++; screenAnswer(); } }, 'Next →') : null,
      h('button', { class: 'primary lock', onclick: confirmLock }, 'Lock in whole paper')));
  screen(h('div', { class: 'phead' }, h('div', {}, h('div', { class: 'muted small' }, `Paper ${PAPER.paper} · based on ${PAPER.year} · ${PAPER.total} marks`), h('h1', {}, q.mcq ? 'Section B: multiple choice' : /^B/.test(q.n) ? `Section B (Astrophysics) · Question ${q.n.slice(1)}` : `Question ${q.n}`)), timer()),
    chips(), questionCard(q, false), foot);
}
function fig(name){
  const F = {
    zip: '<svg viewBox="0 0 520 190" role="img" aria-label="Figure 1: a zip wire between two posts, with a pulley and rider hanging below the wire. The left section of wire is at 12 degrees to the horizontal and the right section at 18 degrees, with tensions T1 and T2."><line x1="20" y1="30" x2="20" y2="180" stroke="currentColor" stroke-width="4"/><line x1="500" y1="40" x2="500" y2="180" stroke="currentColor" stroke-width="4"/><path d="M20 40 L300 99.5 L500 34.5" fill="none" stroke="#5B3DF5" stroke-width="3"/><line x1="300" y1="99.5" x2="250" y2="99.5" stroke="currentColor" stroke-dasharray="4 4"/><line x1="300" y1="99.5" x2="350" y2="99.5" stroke="currentColor" stroke-dasharray="4 4"/><text x="240" y="92" font-size="14" fill="currentColor">12°</text><text x="335" y="92" font-size="14" fill="currentColor">18°</text><text x="140" y="58" font-size="15" fill="currentColor" font-style="italic">T₁</text><text x="410" y="56" font-size="15" fill="currentColor" font-style="italic">T₂</text><circle cx="300" cy="104" r="8" fill="#FFD23F" stroke="currentColor" stroke-width="2"/><line x1="300" y1="112" x2="300" y2="140" stroke="currentColor" stroke-width="2"/><rect x="288" y="140" width="24" height="34" rx="6" fill="#C9BFFF" stroke="currentColor" stroke-width="2"/><text x="320" y="166" font-size="13" fill="currentColor">rider, 720 N</text><text x="10" y="20" font-size="13" fill="currentColor">Figure 1 (not to scale)</text></svg>',
    circuit: '<svg viewBox="0 0 420 220" role="img" aria-label="Figure 2: a battery in series with a variable resistor and a thermistor. Point X is between the battery and the variable resistor, Y is between the variable resistor and the thermistor, and Z is between the thermistor and the battery."><path d="M60 60 H360 V170 H60 Z" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="40" y="95" width="40" height="40" fill="var(--bg)"/><line x1="48" y1="105" x2="72" y2="105" stroke="currentColor" stroke-width="3"/><line x1="54" y1="117" x2="66" y2="117" stroke="currentColor" stroke-width="5"/><text x="84" y="122" font-size="13" fill="currentColor">9.0 V</text><rect x="140" y="48" width="60" height="24" fill="var(--bg)" stroke="currentColor" stroke-width="2.5"/><line x1="130" y1="84" x2="212" y2="38" stroke="currentColor" stroke-width="2"/><path d="M212 38 l-10 1 l5 7 z" fill="currentColor"/><text x="140" y="34" font-size="13" fill="currentColor">variable resistor</text><rect x="250" y="158" width="60" height="24" fill="var(--bg)" stroke="currentColor" stroke-width="2.5"/><path d="M240 192 l12 -12 h56" fill="none" stroke="currentColor" stroke-width="2"/><text x="250" y="210" font-size="13" fill="currentColor">thermistor</text><g font-size="15" font-weight="700" fill="#5B3DF5"><circle cx="100" cy="60" r="4"/><text x="94" y="50">X</text><circle cx="360" cy="110" r="4"/><text x="368" y="115">Y</text><circle cx="180" cy="170" r="4"/><text x="174" y="194">Z</text></g><text x="10" y="18" font-size="13" fill="currentColor">Figure 2</text></svg>',
    prism: '<svg viewBox="0 0 420 230" role="img" aria-label="Figure 1: a prism shaped as a right-angled isosceles triangle. The longest side is at the bottom. A ray enters the longest side along the normal, reflects off each of the two shorter sides and comes back out through the longest side, parallel to the way it went in."><path d="M60 190 H360 L210 40 Z" fill="#C9BFFF" fill-opacity=".35" stroke="currentColor" stroke-width="2.5"/><path d="M150 225 V130 H270 V225" fill="none" stroke="#5B3DF5" stroke-width="2.5"/><path d="M150 212 l-5 10 h10 z M270 218 l-5 -10 h10 z" fill="#5B3DF5"/><path d="M198 52 l12 12 l12 -12" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="10" y="18" font-size="13" fill="currentColor">Figure 1</text><text x="285" y="100" font-size="13" fill="currentColor">short side</text><text x="170" y="208" font-size="13" fill="currentColor">longest side</text></svg>',
    lever: '<svg viewBox="0 0 520 220" role="img" aria-label="Figure 1: a horizontal beam on a pivot. A box of sand hangs 0.50 m to the left of the pivot. A projectile sits in a cup 2.0 m to the right of the pivot. A rope tied to the beam 1.5 m to the right of the pivot goes down to the ground at 60 degrees to the beam."><line x1="20" y1="200" x2="500" y2="200" stroke="currentColor" stroke-width="2"/><path d="M130 200 L150 80 L170 200" fill="none" stroke="currentColor" stroke-width="3"/><rect x="60" y="72" width="420" height="10" rx="3" fill="#C9BFFF" stroke="currentColor" stroke-width="2"/><circle cx="150" cy="77" r="6" fill="#FFD23F" stroke="currentColor" stroke-width="2"/><line x1="85" y1="82" x2="85" y2="112" stroke="currentColor" stroke-width="2"/><rect x="65" y="112" width="40" height="34" fill="#FFD23F" stroke="currentColor" stroke-width="2"/><text x="20" y="165" font-size="13" fill="currentColor">box of sand</text><path d="M448 72 q12 -22 24 0" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="460" cy="62" r="7" fill="#5B3DF5"/><text x="430" y="42" font-size="13" fill="currentColor">projectile</text><line x1="345" y1="82" x2="413" y2="200" stroke="#5B3DF5" stroke-width="2.5"/><text x="350" y="104" font-size="13" fill="currentColor">60°</text><text x="415" y="150" font-size="13" fill="currentColor">rope</text><text x="140" y="62" font-size="13" fill="currentColor">pivot</text><g font-size="12" fill="currentColor"><text x="95" y="100">0.50 m</text><text x="225" y="100">1.5 m</text><text x="285" y="62">2.0 m from pivot to projectile</text></g><text x="10" y="18" font-size="13" fill="currentColor">Figure 1 (not to scale)</text></svg>',
    therm: '<svg viewBox="0 0 440 240" role="img" aria-label="Figure 1: a 12 V supply connected to a 0.40 kilohm resistor in series with a parallel pair, a thermistor and a resistor R. The output pd is taken across the parallel pair."><path d="M60 40 H300 M60 200 H300 M60 40 V200 M240 110 V40 M190 110 H290 M190 180 H290 M190 110 V180 M290 110 V180 M240 180 V200" fill="none" stroke="currentColor" stroke-width="2.5"/><g fill="var(--bg)" stroke="currentColor" stroke-width="2.5"><rect x="120" y="28" width="60" height="24"/><rect x="178" y="122" width="24" height="46"/><rect x="278" y="122" width="24" height="46"/></g><path d="M170 176 l10 -10 h0 l22 -44" fill="none" stroke="currentColor" stroke-width="2"/><rect x="40" y="105" width="40" height="30" fill="var(--bg)"/><line x1="42" y1="112" x2="78" y2="112" stroke="currentColor" stroke-width="3"/><line x1="50" y1="126" x2="70" y2="126" stroke="currentColor" stroke-width="6"/><g font-size="13" fill="currentColor"><text x="4" y="124">12 V</text><text x="122" y="20">0.40 kΩ</text><text x="100" y="150">thermistor</text><text x="310" y="150">R</text><text x="10" y="232">Figure 1</text></g><path d="M300 40 H380 M300 200 H380" stroke="#5B3DF5" stroke-width="2" stroke-dasharray="5 4"/><circle cx="380" cy="40" r="4" fill="#5B3DF5"/><circle cx="380" cy="200" r="4" fill="#5B3DF5"/><text x="345" y="125" font-size="13" fill="#5B3DF5" font-weight="700">output pd</text></svg>',
    kirch: '<svg viewBox="0 0 440 230" role="img" aria-label="Figure 1: three parallel branches between a top wire and a bottom wire. The left branch has a 9.0 V battery and a 3.0 ohm resistor carrying I1. The middle branch has a 6.0 V battery and a 6.0 ohm resistor carrying I2. The right branch is a 6.0 ohm resistor carrying I3. The top wire is junction J."><path d="M70 40 H370 M70 190 H370 M70 40 V190 M220 40 V190 M370 40 V190" fill="none" stroke="currentColor" stroke-width="2.5"/><g fill="var(--bg)" stroke="currentColor" stroke-width="2.5"><rect x="58" y="62" width="24" height="48"/><rect x="208" y="62" width="24" height="48"/><rect x="358" y="90" width="24" height="48"/></g><g><rect x="50" y="136" width="40" height="26" fill="var(--bg)"/><line x1="52" y1="142" x2="88" y2="142" stroke="currentColor" stroke-width="3"/><line x1="60" y1="156" x2="80" y2="156" stroke="currentColor" stroke-width="6"/><rect x="200" y="136" width="40" height="26" fill="var(--bg)"/><line x1="202" y1="142" x2="238" y2="142" stroke="currentColor" stroke-width="3"/><line x1="210" y1="156" x2="230" y2="156" stroke="currentColor" stroke-width="6"/></g><g font-size="13" fill="currentColor"><text x="10" y="153">9.0 V</text><text x="10" y="90">3.0 Ω</text><text x="160" y="153">6.0 V</text><text x="160" y="90">6.0 Ω</text><text x="390" y="118">6.0 Ω</text><text x="10" y="18">Figure 1</text></g><g font-size="14" font-style="italic" fill="#5B3DF5" font-weight="700"><text x="88" y="58">I₁ ↑</text><text x="238" y="58">I₂ ↑</text><text x="330" y="76">I₃ ↓</text><text x="288" y="32" font-style="normal">J</text></g><circle cx="295" cy="40" r="4" fill="#5B3DF5"/></svg>',
    kirch2: '<svg viewBox="0 0 440 230" role="img" aria-label="Figure 1: three parallel branches between a top wire and a bottom wire. The left branch has a 9.0 V battery and variable resistor R1 carrying I1. The middle branch has a 6.0 V battery and a 6.0 ohm resistor carrying I2. The right branch is a 6.0 ohm resistor carrying I3. The top wire is junction J."><path d="M70 40 H370 M70 190 H370 M70 40 V190 M220 40 V190 M370 40 V190" fill="none" stroke="currentColor" stroke-width="2.5"/><g fill="var(--bg)" stroke="currentColor" stroke-width="2.5"><rect x="58" y="62" width="24" height="48"/><rect x="208" y="62" width="24" height="48"/><rect x="358" y="90" width="24" height="48"/></g><g><rect x="50" y="136" width="40" height="26" fill="var(--bg)"/><line x1="52" y1="142" x2="88" y2="142" stroke="currentColor" stroke-width="3"/><line x1="60" y1="156" x2="80" y2="156" stroke="currentColor" stroke-width="6"/><rect x="200" y="136" width="40" height="26" fill="var(--bg)"/><line x1="202" y1="142" x2="238" y2="142" stroke="currentColor" stroke-width="3"/><line x1="210" y1="156" x2="230" y2="156" stroke="currentColor" stroke-width="6"/></g><g font-size="13" fill="currentColor"><text x="10" y="153">9.0 V</text><text x="10" y="90">R₁</text><text x="160" y="153">6.0 V</text><text x="150" y="90">R₂ 6.0 Ω</text><text x="388" y="118">R₃ 6.0 Ω</text><text x="10" y="18">Figure 1</text></g><g font-size="14" font-style="italic" fill="#5B3DF5" font-weight="700"><text x="88" y="58">I₁ ↑</text><text x="238" y="58">I₂ ↑</text><text x="330" y="76">I₃ ↓</text><text x="288" y="32" font-style="normal">J</text></g><circle cx="295" cy="40" r="4" fill="#5B3DF5"/></svg>',
    wave: '<svg viewBox="0 0 520 170" role="img" aria-label="Figure 3: a stationary wave with four loops on a string 1.20 m long, maximum displacement 6.0 mm at each antinode. P is in the first loop and Q is in the third loop, both on the same side."><line x1="30" y1="90" x2="490" y2="90" stroke="currentColor" stroke-dasharray="4 4" opacity=".5"/><path d="M30 90 Q87.5 30 145 90 T260 90 T375 90 T490 90" fill="none" stroke="#5B3DF5" stroke-width="3"/><line x1="20" y1="30" x2="20" y2="150" stroke="currentColor" stroke-width="5"/><rect x="490" y="70" width="24" height="40" rx="4" fill="#C9BFFF" stroke="currentColor" stroke-width="2"/><line x1="87.5" y1="60" x2="87.5" y2="90" stroke="currentColor"/><text x="92" y="80" font-size="12" fill="currentColor">6.0 mm</text><circle cx="62" cy="68" r="5" fill="#FFD23F" stroke="currentColor"/><text x="54" y="58" font-size="14" font-weight="700" fill="currentColor">P</text><circle cx="292" cy="68" r="5" fill="#FFD23F" stroke="currentColor"/><text x="285" y="58" font-size="14" font-weight="700" fill="currentColor">Q</text><path d="M30 150 H490" stroke="currentColor" marker-end="url(#a)" marker-start="url(#a)"/><defs><marker id="a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs><text x="240" y="144" font-size="13" fill="currentColor">1.20 m</text><text x="10" y="18" font-size="13" fill="currentColor">Figure 3 (not to scale)</text></svg>'
  };
  return h('figure', { class: 'fig', html: F[name] });
}
// scribble pad: draw with a mouse, finger or stylus. Strokes are lists of points on a 600 x 220 grid.
const padPath = st => 'M' + st.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
function padSvg(strokes, x){
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), bg = x && x.padbg, m = bg && bg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  svg._w = m ? +m[1] : 600; svg._h = m ? +m[2] : 220;
  svg.setAttribute('viewBox', `0 0 ${svg._w} ${svg._h}`); svg.setAttribute('class', 'padsvg' + (bg ? ' over' : ''));
  (strokes || []).forEach(st => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', padPath(st)); svg.append(p); });
  if (!bg) return svg;
  const wrap = h('div', { class: 'padwrap' }, h('div', { class: 'padbg', html: bg }), svg); wrap._svg = svg; return wrap;
}
function pad(x){
  const id = x.id, strokes = (CUR.pads = CUR.pads || {})[id] = CUR.pads[id] || [];
  const box = padSvg(strokes, x), svg = box._svg || box; svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Scribble pad for ' + id + '. Draw with a mouse, finger or stylus.');
  const NS = 'http://www.w3.org/2000/svg';
  const pt = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * svg._w / r.width, (e.clientY - r.top) * svg._h / r.height]; };
  const redraw = () => { svg.querySelectorAll('path').forEach(p => p.remove()); strokes.forEach(st => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', padPath(st)); svg.append(p); }); upd(); };
  // on a touch screen a finger on the pad would stop the page scrolling, so drawing is switched on first
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  let drawOn = !coarse;
  const wrap = h('div', { class: 'padarea' + (coarse ? ' scroll' : '') }, box);
  const tap = coarse ? h('button', { type: 'button', class: 'padtap', onclick: () => setDraw(true) }, h('span', {}, 'Tap to draw')) : null;
  const done = coarse ? h('button', { type: 'button', class: 'mini', hidden: true, onclick: () => setDraw(false) }, 'Done drawing') : null;
  function setDraw(on){ drawOn = on; wrap.classList.toggle('scroll', !on); if (tap) tap.hidden = on; if (done) done.hidden = !on; }
  if (tap) wrap.append(tap);
  // which contacts may draw (pen over palm, one stroke per contact) is decided in ink.js
  let cur = null, el = null;
  InkInput.attach(svg, {
    enabled: () => drawOn,
    start(e){ cur = [pt(e)]; strokes.push(cur); el = document.createElementNS(NS, 'path'); svg.append(el); },
    move(e){ if (!cur) return; const p = pt(e), l = cur[cur.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 0.8) return; cur.push(p); el.setAttribute('d', padPath(cur)); },
    end(){
      if (!cur) return null; const s = cur, path = el; cur = el = null;
      if (s.length === 1){ s.push([s[0][0] + .5, s[0][1] + .5]); path.setAttribute('d', padPath(s)); }
      upd();
      return () => { const i = strokes.indexOf(s); if (i >= 0){ strokes.splice(i, 1); redraw(); } };
    },
    cancel(){ if (cur){ const i = strokes.indexOf(cur); if (i >= 0) strokes.splice(i, 1); } cur = el = null; redraw(); }
  });
  let armed = false;
  const clr = h('button', { type: 'button', class: 'mini', onclick: () => {
    if (!strokes.length) return;
    if (!armed){ armed = true; clr.textContent = 'Clear all?'; setTimeout(() => { armed = false; clr.textContent = 'Clear'; }, 2500); return; }
    armed = false; clr.textContent = 'Clear'; strokes.length = 0; redraw(); } }, 'Clear');
  return h('div', { class: 'pad' }, h('div', { class: 'padbar' }, h('span', { class: 'lab' }, x.padbg ? 'Scribble pad · draw on top of this' : 'Scribble pad'),
    h('span', {}, done, h('button', { type: 'button', class: 'mini', onclick: () => { strokes.pop(); redraw(); } }, 'Undo'), clr)), wrap);
}
function questionCard(q, locked){
  return h('div', { class: 'card qcard' }, h('p', { class: 'intro', html: q.intro }), q.fig ? fig(q.fig) : null,
    q.parts.map(x => h('div', { class: 'part' },
      h('div', { class: 'pq' }, h('b', {}, x.id + ' '), h('span', { html: x.q }), h('span', { class: 'mk' }, `[${x.m} mark${x.m > 1 ? 's' : ''}]`)),
      q.mcq ? h('div', { class: 'opts', role: 'radiogroup' }, x.opts.map((o, i) => h('label', { class: 'opt' + (CUR.answers[x.id] === i ? ' sel' : '') },
          h('input', { type: 'radio', name: x.id, checked: CUR.answers[x.id] === i, disabled: locked, onchange: e => { CUR.answers[x.id] = i; e.target.closest('.opts').querySelectorAll('.opt').forEach((l, j) => l.classList.toggle('sel', j === i)); upd(); } }), h('b', {}, 'ABCD'[i]), h('span', { html: o }))))
        : [h('textarea', { class: 'ans', rows: Math.max(3, x.m + 1), placeholder: 'Your answer. Show your working.', disabled: locked, oninput: e => { CUR.answers[x.id] = e.target.value; upd(); } }, CUR.answers[x.id] || ''), pad(x)])));
}
function confirmLock(){
  const miss = allParts(PAPER).filter(x => !answered(CUR, x));
  const dlg = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Lock in the whole paper' },
    h('div', { class: 'card' },
      say('thinking', miss.length ? `You’ve left ${miss.length} part${miss.length > 1 ? 's' : ''} blank. Once you lock in, you can’t change any answers.` : 'All done? Once you lock in, you can’t change any answers.', 80),
      miss.length ? h('p', { class: 'muted small' }, 'Blank: ' + miss.map(x => x.id).join(', ')) : null,
      h('div', { class: 'rowr' }, h('button', { class: 'ghost', onclick: () => dlg.remove() }, 'Keep working'),
        h('button', { class: 'primary', onclick: () => { dlg.remove(); CUR.locked = true; CUR.step = 0; HT.pop('wink', 'Locked in! Now let’s see how you did.'); screenMark(); } }, 'Lock in and start marking'))));
  document.body.append(dlg); dlg.querySelector('.primary').focus();
}

// 5. marking: one question at a time
function screenMark(){
  const q = PAPER.questions[CUR.step], last = CUR.step === PAPER.questions.length - 1;
  const qDone = k => k.mcq || k.parts.every(x => CUR.marks[x.id] != null), qSome = k => !k.mcq && k.parts.some(x => CUR.marks[x.id] != null);
  const left = () => PAPER.questions.filter(k => !qDone(k));
  const mchips = h('div', { class: 'chips', role: 'tablist', 'aria-label': 'Jump to a question' }), hint = h('span', { class: 'muted small' });
  const results = h('button', { class: 'primary', onclick: () => { CUR.done = true; screenResults(); } }, 'See my results');
  const next = last ? results : h('button', { class: 'primary', onclick: () => { CUR.step++; screenMark(); } }, 'Next question →');
  const refresh = () => { mchips.replaceChildren(...PAPER.questions.map((k, i) => h('button', { class: 'chip' + (i === CUR.step ? ' on' : '') + (qDone(k) ? ' done' : qSome(k) ? ' some' : ''), 'aria-current': i === CUR.step ? 'true' : null, onclick: () => { CUR.step = i; screenMark(); } }, k.mcq ? 'MCQ' : 'Q' + QL(k))));
    const l = left(); results.disabled = !!l.length; hint.textContent = l.length ? 'Still to mark: ' + l.map(k => 'Q' + QL(k)).join(', ') : 'Everything is marked.'; };
  const body = q.mcq ? mcqMark(q) : q.parts.map(x => {
    const row = h('div', { class: 'mkrow', role: 'group', 'aria-label': `Marks for ${x.id}` }, [...Array(x.m + 1).keys()].map(n => h('button', { class: 'mkb' + (CUR.marks[x.id] === n ? ' on' : ''), 'aria-pressed': CUR.marks[x.id] === n ? 'true' : 'false', onclick: () => {
      CUR.marks[x.id] = n; row.querySelectorAll('.mkb').forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', i === n); });
      react.replaceChildren(say(n === x.m ? 'wink' : 'thinking', n === x.m ? GOT[Math.floor(Math.random() * GOT.length)] : n === 0 ? 'That’s how we learn. Write the correction in green so it sticks.' : 'Close! Spot the missing step and write it in green.', 52));
      refresh(); } }, String(n))));
    const react = h('div', { class: 'react' });
    return h('div', { class: 'card mpart' },
      h('div', { class: 'pq' }, h('b', {}, x.id + ' '), h('span', { html: x.q }), h('span', { class: 'mk' }, `[${x.m}]`)),
      h('div', { class: 'two' },
        h('div', {}, h('div', { class: 'lab' }, 'Your answer'), h('div', { class: 'yours' }, CUR.answers[x.id] || (((CUR.pads || {})[x.id] || []).length ? null : h('i', { class: 'muted' }, 'No answer')), ((CUR.pads || {})[x.id] || []).length ? padSvg(CUR.pads[x.id], x) : null)),
        h('div', {}, h('div', { class: 'lab' }, 'Mark scheme'), h('ul', { class: 'ms' }, x.ms.map(m => h('li', { html: m }))))),
      h('div', { class: 'lab' }, 'Your mark'), row, react,
      h('label', { class: 'lab green' }, 'Green pen: write the correction (optional)', h('textarea', { class: 'ans g', rows: 2, oninput: e => { CUR.green[x.id] = e.target.value; } }, CUR.green[x.id] || '')));
  });
  screen(h('div', { class: 'phead' }, h('div', {}, h('div', { class: 'muted small' }, `Marking · Paper ${PAPER.paper} · ${PAPER.year}`), h('h1', {}, q.mcq ? 'Section B: multiple choice' : /^B/.test(q.n) ? `Section B (Astrophysics) · Question ${q.n.slice(1)}` : `Question ${q.n}`)),
      h('span', { class: 'pill' }, `${CUR.step + 1} of ${PAPER.questions.length}`)),
    h('div', { class: 'progress', 'aria-hidden': 'true' }, h('i', { style: `width:${100 * CUR.step / PAPER.questions.length}%` })),
    mchips,
    q.intro && !q.mcq ? h('div', { class: 'card ctx' }, h('p', { class: 'intro', html: q.intro }), q.fig ? fig(q.fig) : null) : null,
    body, h('div', { class: 'foot' }, CUR.step > 0 ? h('button', { class: 'ghost', onclick: () => { CUR.step--; screenMark(); } }, '← Previous question') : h('span'), hint, h('span', { class: 'rowr' }, last ? null : results, last ? results : next)));
  refresh();
}
function mcqMark(q){
  const right = q.parts.filter(x => CUR.answers[x.id] === x.a).length;
  return [h('div', { class: 'card' }, say(right >= q.parts.length * .75 ? 'wink' : right >= q.parts.length / 2 ? 'happy' : 'thinking', `Multiple choice marks itself: ${right} out of ${q.parts.length}.`, 70)),
    ...q.parts.map(x => { const you = CUR.answers[x.id], ok = you === x.a;
      return h('div', { class: 'card mpart ' + (ok ? 'ok' : 'no') }, h('div', { class: 'pq' }, h('b', {}, x.id + ' '), h('span', { html: x.q })),
        h('p', {}, h('span', { class: 'badge ' + (ok ? 'good' : 'bad') }, ok ? '✓ 1 mark' : '✗ 0 marks'), ' You chose ', h('b', { html: you == null ? 'nothing' : 'ABCD'[you] + ': ' + x.opts[you] }), ok ? '' : '. Answer: ', ok ? null : h('b', { html: 'ABCD'[x.a] + ': ' + x.opts[x.a] })),
        h('p', { class: 'muted', html: x.why })); })];
}

// 6. results
function screenResults(){
  const s = scoreOf(CUR), pc = Math.round(100 * s / PAPER.total);
  const weak = PAPER.questions.filter(q => qScore(CUR, q) / qMax(q) < .5);
  screen(h('section', { class: 'ht-hero' }, h('div', {}, h('div', { class: 'sub' }, `Paper ${PAPER.paper} · ${PAPER.year}`), h('h1', {}, `${s} / ${PAPER.total}`), h('p', { class: 'sub' }, `${pc}% · self-marked`)),
      say(pc >= 80 ? 'wink' : pc >= 50 ? 'happy' : 'thinking', HT.say(pc >= 80 ? 'handedHigh' : pc >= 50 ? 'handedMid' : 'handedLow', { score: pc, topic: weak[0] ? weak[0].topic : 'this paper' }), 104)),
    h('div', { class: 'card' }, h('h2', {}, 'Question by question'),
      h('div', { class: 'bars' }, PAPER.questions.map(q => { const a = qScore(CUR, q), m = qMax(q), r = a / m;
        return h('div', { class: 'bar' }, h('span', {}, q.mcq ? 'Multiple choice' : `Q${QL(q)} · ${q.topic}`), h('div', { class: 'track' }, h('i', { class: r >= .75 ? 'g' : r >= .5 ? 'a' : 'r', style: `width:${100 * r}%` })), h('b', {}, `${a}/${m}`)); }))),
    weak.length ? h('div', { class: 'card' }, h('h2', {}, 'Revise these next'), h('ul', {}, [...new Set(weak.map(q => q.topic))].map(t => h('li', {}, h('a', { href: LIVE && !LIVE.framed ? 'revise.html' : '#', onclick: e => { if (LIVE && !LIVE.framed) return; e.preventDefault(); LIVE ? LIVE.revise() : HT.pop('happy', `This would open ${t} in Revise a topic.`); } }, t))))) : null,
    h('div', { class: 'rowr' }, h('button', { class: 'ghost', onclick: () => { CUR.step = 0; CUR.done = false; screenMark(); } }, 'Go through the marking again'),
      h('button', { class: 'primary', onclick: () => screenYears(PAPERS[PAPER.paper - 1]) }, 'Back to Paper ' + PAPER.paper)));
}

// drawn options and figures for multiple choice
Object.values(READY).forEach(P => { const F = MCQF[P.paper + '|' + P.year]; if (!F) return; P.questions.forEach(q => q.parts.forEach(x => { const f = F[x.id]; if (!f) return;
  if (f.q) x.q = f.q; if (f.q0){ if (!x.q.includes(f.q0)) console.error('mcq text not found', P.id, x.id); x.q = x.q.replace(f.q0, f.q1); } if (f.qadd) x.q += f.qadd; if (f.opts) x.opts = f.opts; if (f.why) x.why = f.why; })); });
// scribble-pad backgrounds: figures to draw on, blank axes or blank graph paper
Object.values(READY).forEach(P => { const T = PADS[P.paper + '|' + P.year]; if (!T) return; const caps = {};
  const scan = t => (String(t || '').match(/<figure[\s\S]*?<\/figure>/g) || []).forEach(f => { const c = (f.match(/<figcaption>(.*?)<\/figcaption>/) || [])[1]; if (c) caps[c] = f; });
  P.questions.forEach(q => { scan(q.intro); q.parts.forEach(x => scan(x.q)); });
  P.questions.forEach(q => q.parts.forEach(x => { let b = T[x.id]; if (!b) return; if (b.slice(0, 5) === 'name:') b = fig(b.slice(5)).outerHTML; else if (b[0] !== '<') b = caps[b] || '';
    const m = b.match(/<svg[\s\S]*<\/svg>/); if (m) x.padbg = m[0]; else console.error('pad background missing', P.id, x.id); })); });
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => b.dataset.t === 'pp' ? screenPapers() : HT.pop('happy', 'Home, Homework and Revise a topic already work on the real site. This example is just Past Papers.')));
if (LIVE) LIVE.start(att => { Object.keys(att || {}).forEach(id => { if (att[id] && typeof att[id] === 'object' && Object.values(READY).some(P => P.id === id)) ATT[id] = Object.assign({ answers: {}, marks: {}, green: {}, pads: {}, locked: false, done: false, step: 0, started: null }, att[id]); }); if (LIVE.sample && !ATT['p1-2024']) ATT['p1-2024'] = SAMPLE_ATTEMPT(); Object.keys(ATT).forEach(id => { SENT[id] = JSON.stringify(ATT[id]); }); screenPapers(); });
else screenPapers();
