/* ================= student Home, the Revise a topic tab, and the teacher's view of revision progress =================
   The revision pages themselves are revise.html (built from the revision/ folder). Students open them in a frame on the
   Revise a topic tab: this file hands the frame the student's saved progress and stores every change against their login
   (a 'rev' row, written only by hw_rev_save). rev-index.js lists the topics and sub-topics, so Home and the teacher view
   can show progress without loading the revision pages. */

const RV = { frame: null, timer: null, dirty: false };
const rvIdx = () => window.REV_INDEX || [];
const rvSubs = () => rvIdx().flatMap(T => T.subs.map(s => Object.assign({ topic: T }, s)));
const rvSub = code => rvSubs().find(s => s.code === code);

/* ---- one sub-topic's progress, worked out exactly as the revision pages do: notes read, a simulation tried, flashcards known, three practice questions ---- */
function rvProg(s, P){
  P = P || {}; const k = ((P.known || {})[s.code] || []).length, q = (P.q || {})[s.code] || { n: 0, got: 0, max: 0 };
  const parts = [(P.read || {})[s.code] ? 1 : 0, (P.sim || {})[s.code] === 2 ? 1 : 0, Math.min(1, k / s.cards), Math.min(1, q.n / 3)];
  return { parts, pct: Math.round(25 * parts.reduce((a, b) => a + b, 0)), k, q };
}
function rvCourse(P){
  const subs = rvSubs(), pr = subs.map(s => ({ s, p: rvProg(s, P) }));
  const sum = f => pr.reduce((a, x) => a + f(x), 0);
  return { subs, pr, pct: subs.length ? Math.round(sum(x => x.p.pct) / subs.length) : 0, done: pr.filter(x => x.p.pct === 100).length, started: pr.filter(x => x.p.pct > 0).length,
    known: sum(x => x.p.k), cards: subs.reduce((a, s) => a + s.cards, 0), qn: sum(x => x.p.q.n), qgot: sum(x => x.p.q.got), qmax: sum(x => x.p.q.max), read: pr.filter(x => x.p.parts[0]).length,
    topics: rvIdx().map(T => { const ps = T.subs.map(s => rvProg(s, P)); return { T, pct: Math.round(ps.reduce((a, p) => a + p.pct, 0) / ps.length), fin: ps.filter(p => p.pct === 100).length }; }) };
}
const rvLastAt = P => { const t = Object.values((P && P.at) || {}); return t.length ? Math.max(...t) : null; };
function rvAgo(ms){
  if (!ms) return 'never'; const d = Math.floor((Date.now() - ms) / 864e5);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? `${d} days ago` : new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/* ---- saving: kept on the device straight away (in case the connection drops), and sent to the database a moment later ---- */
const rvKey = () => 'hw-rev-' + ME.key;
function rvMine(){
  if (!ME) return null;
  const a = (DB.rev || {})[ME.key] || null; let b = null; try { b = JSON.parse(localStorage.getItem(rvKey())); } catch (e) {}
  if (b && (!a || (b.upd || 0) > (a.upd || 0))){ (DB.rev = DB.rev || {})[ME.key] = b; RV.dirty = true; clearTimeout(RV.timer); RV.timer = setTimeout(rvPush, 1500); return b; }
  return a;
}
// the hammer cheers when a sub-topic, a whole topic or a milestone is finished in the revision tool
function htRevCheer(old, P){
  const A = rvCourse(old), B = rvCourse(P), fresh = B.pr.filter((x, i) => x.p.pct === 100 && A.pr[i].p.pct < 100);
  if (!fresh.length) return;
  const n = B.subs.length, cross = q => A.done < q && B.done >= q, s = fresh[0].s;
  const mile = cross(n) ? 'm100' : cross(Math.ceil(n * .75)) ? 'm75' : cross(Math.ceil(n / 2)) ? 'm50' : cross(Math.ceil(n / 4)) ? 'm25' : cross(10) ? 'm10' : '';
  if (mile) return HT.pop('wink', HT.say(mile));
  const T = B.topics.find(t => t.T.subs.some(x => x.code === s.code)), Ta = T && A.topics.find(t => t.T.id === T.T.id);
  if (T && T.fin === T.T.subs.length && Ta.fin < T.T.subs.length) return HT.pop('wink', HT.say('topicDone', { topic: T.T.name }));
  HT.pop('happy', HT.pun() || HT.say('subDone', { n: T ? T.T.subs.length - T.fin : null, topic: T ? T.T.name : null }));
}
function rvSave(P){
  if (!ME || !SESSION || SESSION.kind !== 'student' || !P || typeof P !== 'object') return;
  try { htRevCheer((DB.rev || {})[ME.key] || {}, P); } catch (e) {}
  (DB.rev = DB.rev || {})[ME.key] = P; if (!SESSION.preview) try { localStorage.setItem(rvKey(), JSON.stringify(P)); } catch (e) {}
  RV.dirty = true; clearTimeout(RV.timer); RV.timer = setTimeout(rvPush, 1500);
}
async function rvPush(keepalive){
  if (!RV.dirty || !SESSION || SESSION.kind !== 'student' || !ME || !(DB.rev || {})[ME.key]) return;
  RV.dirty = false;
  try { await rpc('hw_rev_save', { p_token: SESSION.token, p_data: DB.rev[ME.key] }, keepalive); }
  catch (e) { if (e.session) return sessionLost(); RV.dirty = true; clearTimeout(RV.timer); RV.timer = setTimeout(rvPush, 30000); }   // quietly try again: the device copy is safe meanwhile
}
window.addEventListener('pagehide', () => rvPush(true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') rvPush(true); });

/* ---- the frame that holds the revision pages ---- */
window.addEventListener('message', e => {
  const f = RV.frame, m = e.data;
  if (e.origin !== location.origin || !m || !m.rev || !f || !f.isConnected || e.source !== f.contentWindow) return;
  if (m.type === 'ready'){ f.contentWindow.postMessage({ rev: true, type: 'init', P: rvMine() }, location.origin); frameLoaded(f); }
  else if (m.type === 'save') rvSave(m.P);
  else if (m.type === 'h' && m.h > 0) f.style.height = Math.max(320, m.h) + 'px';
  else if (m.type === 'top') window.scrollTo(0, 0);
});

/* ---- the four tabs across the top of every student page ---- */
function rvNav(cur){
  const todo = ME ? myHomework().filter(r => !r.w.submitted).length : 0;
  return h('nav', { class: 'snav', 'aria-label': 'Sections' }, [['home', 'Home', screenStudentHome], ['homework', 'Homework', screenList], ['revise', 'Revise a topic', () => screenRevise()], ['papers', 'Past Papers', () => screenPastPapers()]].map(([k, t, go]) =>
    h('button', { type: 'button', 'aria-current': k === cur ? 'page' : null, onclick: () => { rvPush(); ppFlush(); window.scrollTo(0, 0); go(); } }, t,
      k === 'homework' && todo ? h('span', { class: 'n', 'aria-label': `, ${todo} to do` }, String(todo)) : null)));
}

function screenRevise(start){
  stopExamWatch(); app.replaceChildren(); window.scrollTo(0, 0);
  RV.frame = h('iframe', { class: 'revframe', title: 'Revise a topic', src: 'revise.html' + (start ? '#' + start : '') });
  app.append(topbar(whoAmI(), null, 'revise'), frameLoading(RV.frame, 'revision pages'), RV.frame);
}
// While a big page (revision, past papers) loads in its frame, say so: on a slow connection it can take a while, and a
// blank space that ignores taps looks broken. The message goes once the page is ready; after a while it says more.
function frameLoading(f, what){
  const msg = h('span', {}, `Loading the ${what}…`), extra = h('span', { class: 'muted small' }), box = h('div', { class: 'card frameload', role: 'status' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('div', {}, msg, h('br'), extra));
  f._load = box; f.classList.add('loading');
  const t1 = setTimeout(() => { if (box.isConnected) extra.textContent = 'Still loading. On a slow connection this can take up to a minute the first time; after that it opens straight away.'; }, 8000);
  const t2 = setTimeout(() => { if (box.isConnected){ extra.textContent = 'This is taking a long time. Check your internet connection, then try again.'; box.append(h('button', { type: 'button', class: 'ghost', onclick: () => { f.src = f.src; extra.textContent = ''; } }, 'Try again')); } }, 45000);
  f._loadTimers = [t1, t2];
  return box;
}
function frameLoaded(f){ if (!f || !f._load) return; f._load.remove(); f._load = null; f.classList.remove('loading'); (f._loadTimers || []).forEach(clearTimeout); }
// fetch the revision pages quietly after a student has been on Home for a little while, so they are usually already
// there when Revise a topic is opened. Not straight away (it would compete with whatever they open next), not if they
// leave Home first, and not on very slow connections or with data saving on.
let rvPrefetched = false, rvPrefetchTimer = null;
function rvPrefetch(){
  clearTimeout(rvPrefetchTimer);
  const c = navigator.connection || {};
  if (rvPrefetched || c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) return;
  rvPrefetchTimer = setTimeout(() => {
    if (rvPrefetched || !document.querySelector('.ht-hero')) return;          // only while Home is still showing
    rvPrefetched = true; const l = document.createElement('link'); l.rel = 'prefetch'; l.href = 'revise.html'; document.head.append(l);
  }, 10000);
}
/* ---- the student's own marks by sub-topic, from every homework (their locked self-marks, as on their results) ---- */
function rvMyMarks(rows){
  const g = {};
  rows.forEach(({ hw, w }) => hw.questions.forEach(Q => Q.parts.forEach(Pt => { const ps = w.parts && w.parts[Pt.id];
    if (!ps || !ps.markLocked || typeof ps.mark !== 'number' || !Q.topic) return;
    const o = g[Q.topic] = g[Q.topic] || { code: Q.topic, got: 0, marks: 0, hws: [] };
    o.got += Math.max(0, Math.min(ps.mark, Pt.marks)); o.marks += Pt.marks; if (!o.hws.includes(hw.title)) o.hws.push(hw.title); })));
  return Object.values(g).filter(o => o.marks >= 4).map(o => Object.assign(o, { p: pc(o.got, o.marks), sub: rvSub(o.code) })).sort((a, b) => a.p - b.p);
}

/* ================= Home ================= */
// what the hammer says on the student Home: the most useful thing first (overdue, due soon), otherwise a weak area, a pun or a welcome
function htHomeLine(todo, next, weak){
  const nm = /^\d+$/.test(ME.name || '') ? '' : String(ME.name || '').split(' ')[0];
  const lateRow = todo.find(r => isLate(r.due, r.dueTime)), tmrw = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const day = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long' });
  let mood = 'happy', line = '';
  if (lateRow){ mood = 'thinking'; line = HT.say('overdue', { topic: htShort(lateRow.hw.title) }); }
  else if (next && next.due === today()) line = HT.say('dueToday', { topic: htShort(next.hw.title) });
  else if (next && next.due === tmrw) line = HT.say('dueTomorrow', { topic: htShort(next.hw.title) });
  if (!line){ const p = HT.pun(); if (p){ mood = 'wink'; line = p; } }
  if (!line && next) line = HT.say('dueSoon', { topic: htShort(next.hw.title), day: day(next.due) });
  if (!line && weak.length && weak[0].sub){ mood = 'thinking'; line = HT.say('weak', { topic: weak[0].sub.name }); }
  if (!line && !todo.length){ mood = 'wink'; line = HT.say('nothingDue'); }
  if (!line) line = HT.say(new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening', { name: nm });
  return HT.speak(mood, line, 104, { zap: mood === 'wink' });
}
function screenStudentHome(){
  rvPrefetch();
  stopExamWatch();
  if (fresh('student', screenStudentHome)) return;
  app.replaceChildren(); window.scrollTo(0, 0);
  const rows = myHomework(), todo = rows.filter(r => !r.w.submitted), late = todo.filter(r => isLate(r.due, r.dueTime)).length;
  const P = rvMine() || {}, C = rvCourse(P), marks = rvMyMarks(rows), weak = marks.filter(x => x.p < 75).slice(0, 3);
  const first = /^\d+$/.test(ME.name || '') ? '' : ', ' + String(ME.name || '').split(' ')[0], hr = new Date().getHours();
  const next = todo.filter(r => r.due && !isLate(r.due, r.dueTime)).sort((a, b) => dueMs(a.due, a.dueTime) - dueMs(b.due, b.dueTime))[0];
  app.append(topbar(whoAmI(), null, 'home'), h('section', { class: 'ht-hero' },
    h('div', {}, h('h1', {}, (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + first), h('p', { class: 'sub' }, new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))),
    h('div', { html: htHomeLine(todo, next, weak) })));
  const jump = (lab, val, sub, go, cls) => h('button', { type: 'button', class: 'tile rv-jump' + (cls ? ' ' + cls : ''), onclick: go }, h('div', { class: 'tile-v' }, val), h('div', { class: 'tile-l' }, lab), h('div', { class: 'tile-s' }, sub));
  app.append(h('div', { class: 'tiles' },
    jump(todo.length === 1 ? 'Homework to do' : 'Homeworks to do', String(todo.length), (late ? `${late} overdue · ` : '') + (next ? 'next due ' + fmtDue(next.due, next.dueTime) : todo.length ? 'no due date' : 'you are up to date'), () => screenList(), late ? 'warn' : ''),
    jump(weak.length === 1 ? 'Area to work on' : 'Areas to work on', String(weak.length), marks.length ? 'under 75% in your homework' : 'once homework is marked', () => document.getElementById('rv-areas').scrollIntoView({ behavior: 'smooth' }), weak.length ? 'warn' : ''),
    jump('Sub-topics fully revised', `${C.done} of ${C.subs.length}`, `${C.started} started · ${C.pct}% of the course`, () => document.getElementById('rv-rev').scrollIntoView({ behavior: 'smooth' }), 'good')));

  // homework due
  const due = h('section', { class: 'stack', 'aria-labelledby': 'rv-h-due' }, h('div', { class: 'rv-head' }, h('h2', { id: 'rv-h-due' }, 'Homework due'), h('button', { type: 'button', class: 'linkbtn', onclick: () => screenList() }, 'All homework')));
  if (!todo.length) due.append(h('div', { class: 'card muted' }, rows.length ? 'Nothing to do: you are up to date.' : 'No homework has been set for your class yet.'));
  todo.forEach(r => due.append(hwCard(r)));
  app.append(due, erHomeCard());

  // areas to work on
  const ar = h('section', { class: 'stack', id: 'rv-areas', 'aria-labelledby': 'rv-h-areas' }, h('div', { class: 'rv-head' }, h('h2', { id: 'rv-h-areas' }, 'Areas to work on'), h('span', { class: 'muted' }, 'From the marks in your homework')));
  if (!marks.length) ar.append(h('div', { class: 'card muted' }, 'Once you have marked some homework, the sub-topics where you dropped the most marks will appear here, with a link to revise each one.'));
  else if (!weak.length) ar.append(h('div', { class: 'card' }, `No weak areas: you have 75% or more in every sub-topic so far. Your lowest is ${marks[0].sub ? marks[0].sub.name : marks[0].code} (${marks[0].p}%).`));
  else ar.append(h('div', { class: 'rv-cards' }, weak.map(w => {
    const s = w.sub, p = s ? rvProg(s, P) : null, step = !p || !p.parts[0] ? ['', 'Start with the notes'] : p.parts[3] < 1 ? ['-questions', 'Practise exam questions'] : p.parts[2] < 1 ? ['-cards', 'Finish the flashcards'] : ['-questions', 'More exam questions'];
    return h('div', { class: 'card stack rv-area' }, h('span', { class: 'muted rv-small' }, s ? s.topic.name : ''), h('h3', { class: 'rv-t' }, s ? s.name : w.code),
      h('div', { class: 'rv-pct' }, h('b', {}, `${w.p}%`), h('div', { class: 'meter', role: 'img', 'aria-label': `${w.p}% of the marks` }, h('i', { class: heat(w.p), style: `width:${w.p}%` }))),
      h('div', { class: 'muted rv-small' }, `${w.got} of ${w.marks} marks in ${w.hws.join(' and ')}`),
      h('div', { class: 'muted rv-small' }, !p || p.pct === 0 ? 'Not revised yet' : p.pct === 100 ? 'Revision complete: keep practising' : `Revision ${p.pct}% complete`),
      s ? h('button', { type: 'button', class: 'primary', style: 'margin-top:auto;align-self:flex-start', onclick: () => screenRevise(s.code.toLowerCase() + step[0]) }, step[1] + ' →') : null); })));
  if (marks.length > 1) ar.append(h('details', { class: 'card rv-more' }, h('summary', {}, `All ${marks.length} sub-topics from your homework`),
    h('div', { class: 'stack', style: 'gap:8px;margin-top:10px' }, marks.map(o => meterRow(o.sub ? o.sub.name : o.code, { got: o.got, marks: o.marks }, null, o.sub ? () => screenRevise(o.code.toLowerCase()) : null)))));
  app.append(ar);

  // revision
  const rv = h('section', { class: 'stack', id: 'rv-rev', 'aria-labelledby': 'rv-h-rev' }, h('div', { class: 'rv-head' }, h('h2', { id: 'rv-h-rev' }, 'Your revision'), h('button', { type: 'button', class: 'linkbtn', onclick: () => screenRevise() }, 'Revise a topic')));
  const last = P.last && rvSub(P.last.code);
  if (!C.started && !last) rv.append(h('div', { class: 'card hw-row' }, h('div', {}, h('h3', { class: 'rv-t' }, 'You have not started revising yet'), h('div', { class: 'muted' }, 'Every sub-topic has notes with worked examples, simulations, flashcards and exam-style questions.')),
    h('button', { type: 'button', class: 'primary', onclick: () => screenRevise() }, 'Pick a topic')));
  else {
    if (last) rv.append(h('div', { class: 'card hw-row' }, h('div', {}, h('div', { class: 'muted rv-small' }, 'Carry on where you left off'), h('h3', { class: 'rv-t' }, last.name), h('div', { class: 'muted' }, `${last.topic.name} · ${rvProg(last, P).pct}% complete`)),
      h('button', { type: 'button', class: 'primary', onclick: () => screenRevise(last.code.toLowerCase() + (P.last.tab && P.last.tab !== 'learn' ? '-' + P.last.tab : '')) }, 'Continue →')));
    rv.append(h('div', { class: 'tiles' }, tile('Flashcards you know', String(C.known), `of ${C.cards} in the course`),
      tile('Practice questions marked', String(C.qn), C.qmax ? `${pc(C.qgot, C.qmax)}% of the marks (${C.qgot}/${C.qmax})` : 'none yet'), tile('Sets of notes read', String(C.read), `of ${C.subs.length} sub-topics`)));
    const on = C.topics.filter(t => t.pct > 0).sort((a, b) => b.pct - a.pct), off = C.topics.filter(t => !t.pct);
    rv.append(h('div', { class: 'card stack', style: 'gap:6px' }, h('h3', { class: 'rv-t' }, 'Topics you have revised'),
      on.length ? on.map(t => h('button', { type: 'button', class: 'rv-trow', onclick: () => screenRevise(t.T.id) }, h('span', {}, h('b', {}, t.T.name), h('span', { class: 'muted rv-small', style: 'display:block' }, `${t.fin} of ${t.T.subs.length} sub-topics finished`)),
        h('span', { class: 'meter', role: 'img', 'aria-label': `${t.pct}% revised` }, h('i', { class: 'rvg', style: `width:${t.pct}%` })), h('span', { class: 'mval' }, `${t.pct}%`))) : h('p', { class: 'muted', style: 'margin:0' }, 'None yet.'),
      off.length ? h('p', { class: 'muted rv-small', style: 'margin:4px 0 0' }, `Not started yet: ${off.map(t => t.T.name).join(', ')}.`) : null));
  }
  app.append(rv);
}

/* ================= teacher: revision progress for a class ================= */
// is hw_rev_save in the database yet? Called with a dummy token it answers 'session' if it exists, and 'not found' if not. Nothing is written.
let RV_READY = null;
function rvReady(){
  if (RV_READY == null) RV_READY = rpc('hw_rev_save', { p_token: '-', p_data: {} }).then(() => true, e => e.session || !/could not find|not found|404|PGRST202/i.test(e.message || ''));
  return RV_READY;
}
// the demo class has no real revision, so make up a believable pattern (shown only, never saved)
function rvDemo(stu){
  const r = seeded('rev-' + stu.key), P = { read: {}, sim: {}, known: {}, q: {}, at: {}, upd: 0 }, keen = r(), now = Date.now();
  rvSubs().forEach(s => { const near = s.topic.id === 'mfields' ? .75 : ['efields', 'caps', 'gfields', 'fmech'].includes(s.topic.id) ? .45 : .06;
    if (r() > near * (.4 + keen)) return;
    P.read[s.code] = 1; if (r() < .7) P.sim[s.code] = 2; P.known[s.code] = Array.from({ length: Math.round(s.cards * Math.min(1, r() * 1.3)) }, (_, i) => s.code + i);
    const n = Math.floor(r() * 5); if (n){ const max = n * 5; P.q[s.code] = { n, max, got: Math.round(max * (.4 + r() * .55)) }; }
    P.at[s.code] = now - Math.floor(r() * 20) * 864e5; });
  return P;
}
const rvOf = (cls, stu) => (DB.rev || {})[stu.key] || (cls.demo ? rvDemo(stu) : null);
const rvHeat = p => p == null || p === 0 ? '' : p === 100 ? 'h4' : p >= 50 ? 'h3' : 'h2';
const rvLegend = () => h('div', { class: 'legend' }, ['h2', 'h3', 'h4'].map((c, i) => h('span', {}, h('span', { class: 'swatch sq ' + c }), ['started', 'half or more', 'fully revised'][i])), h('span', {}, '– not started'));

function screenRevision(cls){
  if (fresh('staff', () => DB.classes[cls.id] ? screenRevision(DB.classes[cls.id]) : screenTeacher())) return;
  app.replaceChildren(); window.scrollTo(0, 0);
  app.append(tbar('Revision progress', () => screenClass(cls), '← ' + cls.name), h('h1', {}, `${cls.name}: revision progress`),
    h('p', { class: 'muted', style: 'margin:0' }, 'What each student has done in the Revise a topic pages. A sub-topic counts as fully revised once the notes are read, a simulation has been tried, every flashcard is known and three practice questions have been self-marked.'));
  const studs = classStudents(cls).sort((a, b) => a.name.localeCompare(b.name));
  if (!studs.length){ app.append(h('div', { class: 'card muted' }, 'No students in this class yet.')); return; }
  const recs = records(cls), info = studs.map(st => { const P = rvOf(cls, st), C = rvCourse(P), g = group(recs.filter(r => r.stu === st.key), r => r.topic);
    const weak = Object.keys(g).filter(t => g[t].marks >= 4 && pc(g[t].got, g[t].marks) < 75), sub = c => rvSub(c);
    return { st, P, C, last: rvLastAt(P), weak, weakRev: weak.filter(t => sub(t) && rvProg(sub(t), P).pct > 0).length }; });
  const active = info.filter(x => x.C.started), week = info.filter(x => x.last && Date.now() - x.last < 7 * 864e5).length;
  const avg = f => active.length ? Math.round(active.reduce((a, x) => a + f(x), 0) / active.length) : 0;
  const wTot = info.reduce((a, x) => a + x.weak.length, 0), wRev = info.reduce((a, x) => a + x.weakRev, 0);
  if (cls.demo) app.append(h('p', { class: 'rv-note' }, 'This is the demo class, so the revision shown here is made up to show what the page looks like.'));
  // until the database has been updated, students' revision can only be kept on their own device: say so
  const setup = h('div', { role: 'status' }); app.append(setup);
  rvReady().then(ok => { if (!ok && setup.isConnected) setup.replaceChildren(h('div', { class: 'card rv-warn' }, h('b', {}, 'One step left: '),
    'run the updated supabase/schema.sql once in the Supabase SQL editor. Until then students’ revision is kept on the device they used, so it can’t appear here.')); });
  app.append(h('div', { class: 'tiles' },
    tile('Students who have revised', `${active.length} of ${info.length}`, `${week} in the last 7 days`),
    tile('Course revised', `${avg(x => x.C.pct)}%`, 'average of the students who have started'),
    tile('Homework weak areas revised', wTot ? `${wRev} of ${wTot}` : '–', 'sub-topics under 75% in homework that the student has started revising')));

  const tb = h('tbody');
  info.forEach(x => tb.append(h('tr', {}, h('th', { scope: 'row' }, h('button', { type: 'button', class: 'linkbtn', onclick: () => screenRevStudent(cls, x.st) }, x.st.name)),
    h('td', {}, rvAgo(x.last)), h('td', { class: 'num' }, `${x.C.pct}%`), h('td', { class: 'num' }, `${x.C.done}/${x.C.subs.length}`), h('td', { class: 'num' }, `${x.C.known}`),
    h('td', { class: 'num' }, x.C.qn ? `${x.C.qn} · ${pc(x.C.qgot, x.C.qmax)}%` : '–'),
    h('td', { class: 'num' + (x.weak.length && !x.weakRev ? ' rv-flag' : '') }, x.weak.length ? `${x.weakRev} of ${x.weak.length}` : '–'))));
  app.append(h('div', { class: 'card stack' }, h('h2', {}, 'Students'), h('div', { style: 'overflow-x:auto' }, h('table', { class: 'res rv-names' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Student'), h('th', {}, 'Last revised'), h('th', { class: 'num' }, 'Course'), h('th', { class: 'num' }, 'Sub-topics finished'), h('th', { class: 'num' }, 'Flashcards known'),
      h('th', { class: 'num' }, 'Practice questions (self-marked)'), h('th', { class: 'num' }, 'Homework weak areas revised'))), tb)),
    h('p', { class: 'muted', style: 'margin:0;font-size:.92rem' }, 'Highlighted: the student has weak areas from homework but has not started revising any of them. Select a student for the detail.')));

  const hm = h('tbody'), T = rvIdx();
  info.forEach(x => hm.append(h('tr', {}, h('th', { scope: 'row' }, h('button', { type: 'button', class: 'linkbtn', onclick: () => screenRevStudent(cls, x.st) }, x.st.name)),
    x.C.topics.map(t => h('td', { class: 'hc ' + rvHeat(t.pct) }, t.pct ? t.pct : '–')))));
  app.append(h('div', { class: 'card stack' }, h('h2', {}, 'Students by topic (% revised)'),
    h('div', { style: 'overflow-x:auto' }, h('table', { class: 'heat' }, h('thead', {}, h('tr', {}, h('th', {}, 'Student'), T.map(t => h('th', {}, t.name)))), hm)), rvLegend()));
  app.append(h('div', { class: 'io-row' }, h('a', { class: 'ghost', href: 'revise.html', target: '_blank', rel: 'noopener', style: 'text-decoration:none' }, 'Open the revision pages yourself ↗'),
    h('span', { class: 'muted rv-small' }, 'Opens in a new tab. Anything you do there is saved on your device only.')));
}

function screenRevStudent(cls, st){
  app.replaceChildren(); window.scrollTo(0, 0);
  const P = rvOf(cls, st), C = rvCourse(P), g = group(records(cls).filter(r => r.stu === st.key), r => r.topic), last = rvLastAt(P);
  app.append(tbar('Revision progress', () => screenRevision(cls), '← ' + cls.name + ' revision'), h('h1', {}, st.name),
    h('p', { class: 'muted', style: 'margin:0' }, `Last revised ${rvAgo(last)}` + (P && P.last && rvSub(P.last.code) ? ` · last opened ${rvSub(P.last.code).name}` : '')));
  app.append(h('div', { class: 'tiles' }, tile('Course revised', `${C.pct}%`, `${C.done} of ${C.subs.length} sub-topics finished · ${C.started} started`),
    tile('Flashcards known', String(C.known), `of ${C.cards}`), tile('Practice questions', String(C.qn), C.qmax ? `${pc(C.qgot, C.qmax)}% of the marks, self-marked` : 'none yet')));
  const weakNot = Object.keys(g).filter(t => g[t].marks >= 4 && pc(g[t].got, g[t].marks) < 75 && rvSub(t) && !rvProg(rvSub(t), P).pct).map(t => rvSub(t).name);
  if (weakNot.length) app.append(h('div', { class: 'card rv-warn' }, h('b', {}, 'Weak in homework and not yet revised: '), weakNot.join(', ') + '.'));
  const tick = v => v ? h('span', { class: 'rv-tick', 'aria-label': 'done' }, '✓') : h('span', { class: 'muted', 'aria-label': 'not done' }, '–');
  const shown = rvIdx().filter(T => T.subs.some(s => rvProg(s, P).pct || g[s.code]));
  if (!shown.length) app.append(h('div', { class: 'card muted' }, 'No revision or marked homework yet.'));
  shown.forEach(T => { const tb = h('tbody');
    T.subs.forEach(s => { const p = rvProg(s, P), hw = g[s.code], hp = hw ? pc(hw.got, hw.marks) : null, at = ((P && P.at) || {})[s.code];
      tb.append(h('tr', {}, h('th', { scope: 'row', style: 'font-weight:400' }, s.name), h('td', { class: 'hc ' + rvHeat(p.pct) }, p.pct ? p.pct : '–'), h('td', {}, tick(p.parts[0])), h('td', {}, tick(p.parts[1])),
        h('td', { class: 'num' }, `${p.k}/${s.cards}`), h('td', { class: 'num' }, p.q.n ? `${p.q.n} · ${p.q.got}/${p.q.max}` : '–'),
        h('td', { class: 'hc ' + (hp == null ? '' : heat(hp)) }, hp == null ? '–' : hp + '%'), h('td', {}, at ? rvAgo(at) : '–'))); });
    app.append(h('div', { class: 'card stack' }, h('h2', {}, T.name), h('div', { style: 'overflow-x:auto' }, h('table', { class: 'heat rv-detail' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Sub-topic'), h('th', {}, '% revised'), h('th', {}, 'Notes'), h('th', {}, 'Simulation'), h('th', {}, 'Flashcards known'), h('th', {}, 'Practice questions'), h('th', {}, 'Homework marks'), h('th', {}, 'Last revised'))), tb)))); });
  if (shown.length) app.append(rvLegend());
}
