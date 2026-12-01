/* Live extended-response questions.
   The teacher sets one written question for a class with chosen support; students answer and hand in; the teacher can
   deal answers out for anonymous peer marking against the mark scheme (more than once), ask Claude to mark them, and
   send everything back. Loaded by index.html and uses its helpers (h, app, rpc, DB, save, tbar, topbar…).
   Storage and what each student may see: supabase/schema.sql, "live extended-response questions". */

/* ---- answer structures and marking prompts, from the analysis of AQA mark schemes ---- */
const ER_STRUCTURES = {
  chain: { name: 'Change, Chain, Close (explain questions)', text: 'Change: say what changes and which way.\nChain: one step per sentence, joined with "so" or "because". Aim for one sentence per mark.\nClose: finish on the exact quantity the question asked about.' },
  judge: { name: 'Verdict, Evidence, Verdict (is it correct? which is better?)', text: 'Verdict: say yes or no first.\nEvidence: two pieces of physics about this situation, with numbers from the question if there are any.\nVerdict: restate it with its reason ("therefore… because…").' },
  pairs: { name: 'Paired boxes (two changes or two effects)', text: 'Take each change separately and label it.\nFor each one: the effect, then the reason for it.\nThe reason only counts if the effect is right.' },
  three: { name: 'Three paragraphs (6-mark questions)', text: 'Use the bullet points in the question as three short paragraphs, in order.\nWrite two developed points for each before adding more to any.\nDo not skip the last bullet: it is the applied one.' },
  method: { name: 'Measure, Vary, Plot, Extract, Improve (describe a method)', text: 'Measure: the instrument and what it measures.\nVary: what you change, how, and over what range.\nPlot: what goes on each axis.\nExtract: how the gradient or intercept gives the answer.\nImprove: one specific improvement with its reason.' }
};
const ER_LOOK = ['There is one clear step for each mark, in a logical order', 'Each step says which way things change (increases, decreases, greater, smaller)',
  'A time basis is given where it matters (per second, rate of)', 'Any law or equation is applied to this situation, not just named',
  'The final sentence answers the question that was asked', 'Nothing contradicts itself or uses the wrong physics', 'Technical words are used correctly'];
const ER_SELF = ['I have at least one sentence for each mark', 'Every step says which way something changes', 'My last sentence answers the question asked', 'It is clear what every "it" refers to'];
const ER_LEVELS = [['5–6', 'All three areas covered, at least two in detail. A small error or gap is allowed.'], ['3–4', 'Two areas done well, or one done well and the others partly covered.'],
  ['1–2', 'One area only, or a partial attempt at two.'], ['0', 'Nothing relevant.']];
const ER_SUP = [['structure', 'How to structure the answer'], ['points', 'Points to make'], ['words', 'Key words to include'], ['starters', 'Sentence starters']];

(function erStyle(){
  const s = document.createElement('style');
  s.textContent = `
.er-q{white-space:pre-wrap;font-size:1.06rem}
.er-two{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:18px;align-items:start}
@media (max-width:820px){.er-two{grid-template-columns:1fr}}
.er-ans{width:100%;min-height:15em;resize:vertical;line-height:1.6;background:var(--paper);border:1.5px solid var(--rule);border-radius:6px;padding:10px 12px}
.er-read{white-space:pre-wrap;background:var(--bg);border:1px solid var(--rule);border-radius:6px;padding:12px 14px;line-height:1.6;margin:0}
.er-chips{display:flex;flex-wrap:wrap;gap:6px}
.er-chip{border:1.5px solid var(--rule);border-radius:99px;padding:2px 10px;font-size:.9rem;color:var(--muted)}
.er-chip.on{border-color:var(--green);color:var(--green);background:var(--green-tint)}
.er-box{border:1px solid var(--rule);border-radius:6px;padding:10px 12px;background:var(--tint)}
.er-box h3{margin:0 0 4px;font-size:.95rem}
.er-box ul,.er-list{margin:0;padding-left:1.2em}
.er-box pre{margin:0;white-space:pre-wrap;font:inherit}
.er-tick{display:flex;gap:8px;align-items:flex-start;padding:3px 0;cursor:pointer}
.er-tick input{margin-top:4px;flex:none;width:17px;height:17px}
.er-meter{font-variant-numeric:tabular-nums;font-size:.92rem}
.er-nudge{color:var(--warn);font-size:.92rem;margin:0}
.er-live{border-left:5px solid var(--accent)}
.er-rev{border:1px solid var(--rule);border-radius:6px;padding:10px 12px}
.er-yes{color:var(--green);font-weight:700} .er-no{color:var(--muted)}
.er-sup{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:start}
table.er-t td,table.er-t th{vertical-align:top}
.er-lv th{white-space:nowrap}`;
  document.head.append(s);
})();

/* ---- small helpers ---- */
const erLines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
const erSentences = t => String(t || '').split(/[.!?]+(?:\s|$)/).filter(x => x.trim().length > 2).length;
const erWords = t => (String(t || '').trim().match(/\S+/g) || []).length;
const erHasWord = (text, w) => w.split('/').some(a => a.trim() && text.toLowerCase().includes(a.trim().toLowerCase()));
// a vague statement about a quantity ("the resistance changes", "temperature affects it") in an answer that never says which
// way anything goes. "A neutron changes into a proton" and "its momentum changes" are correct physics and are left alone.
function erVague(v){
  const m = v.match(/\b(affects|is affected|affected|(?:resistance|current|pressure|speed|temperature|pd|voltage|frequency|wavelength|force|energy|brightness|range|amplitude|capacitance|spacing)\s+(?:will\s+|also\s+)?changes?)\b/i);
  return m && !/\b(increas|decreas|greater|smaller|larger|more|less|fewer|higher|lower|faster|slower|shorter|longer|rises?|falls?|reduc|double|halve)/i.test(v) ? m[0] : '';
}
const erTime = iso => iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
function erSig(t){ let x = 0; for (let i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) | 0; return t.length + '.' + (x >>> 0).toString(36); }
function erShuffle(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let erTimer = null;
function erStop(){ clearInterval(erTimer); erTimer = null; }
function erEvery(ms, fn){ erStop(); erTimer = setInterval(() => { if (document.visibilityState !== 'hidden') fn(); }, ms); }
function erReset(){ erStop(); ER = { tasks: [] }; ER_DRAFT = {}; ER_NOTE = ''; ER_MSG = ''; }      // on log out, so nothing carries over to the next person on this device
const erBox = (title, ...kids) => h('div', { class: 'er-box' }, h('h3', {}, title), ...kids);
const erList = items => h('ul', { class: 'er-list' }, items.map(x => h('li', {}, x)));

/* ================= student side ================= */
let ER = { tasks: [] };
async function erLoad(){
  try { const r = await rpc('hw_er_load', { p_token: SESSION.token }); ER = { tasks: r.tasks || [] }; return true; }
  catch (e) { if (e.session) sessionLost(); return false; }       // older database without the feature: stay quiet
}
function erStatus(t){
  const m = t.mine, todo = t.returned ? 0 : (t.jobs || []).filter(j => !j.done).length;      // once answers are returned, marking is closed
  if (!m || !m.submitted) return t.stage === 'open' ? { pill: h('span', { class: 'pill redo' }, m && m.text ? 'Answer started' : 'Live now'), btn: m && m.text ? 'Continue' : 'Answer', rank: 0 }
    : { pill: h('span', { class: 'pill' }, 'Closed'), btn: 'View', rank: 3 };
  if (todo) return { pill: h('span', { class: 'pill redo' }, `${todo} answer${todo === 1 ? '' : 's'} to mark`), btn: 'Mark', rank: 0 };
  if (t.returned) return { pill: h('span', { class: 'pill done' }, 'Feedback ready'), btn: 'See feedback', rank: 1 };
  return { pill: h('span', { class: 'pill prog' }, 'Handed in'), btn: 'View', rank: 2 };
}
// the "live questions" block at the top of the student's home page; refreshes itself so a new question appears without reloading
function erHomeCard(){
  const box = h('div', { class: 'stack', 'aria-live': 'polite' });
  const draw = () => {
    const ts = ER.tasks.map(t => ({ t, s: erStatus(t) })).sort((a, b) => a.s.rank - b.s.rank);
    box.replaceChildren(...(ts.length ? [h('h1', {}, 'Extended-response questions')] : []), ...ts.map(({ t, s }) => h('div', { class: 'card hw-row' + (s.rank === 0 ? ' er-live' : '') },
      h('div', {}, h('h2', {}, t.title), h('div', { class: 'muted' }, `${t.marks} mark${t.marks === 1 ? '' : 's'} · written answer`)),
      h('div', { class: 'io-row' }, s.pill, h('button', { type: 'button', class: 'primary', onclick: () => { window.scrollTo(0, 0); screenER(t.id); } }, s.btn)))));
  };
  draw(); erLoad().then(ok => { if (ok && box.isConnected) draw(); });
  erEvery(12000, () => { if (!box.isConnected) return erStop(); erLoad().then(ok => { if (ok && box.isConnected) draw(); }); });
  return box;
}
function erSupportPanel(t, hints, onHint){
  const sup = t.support || {}, out = [];
  ER_SUP.forEach(([key, label]) => {
    const s = sup[key]; if (!s || s.mode === 'off' || !s.mode) return;
    const items = key === 'structure' ? null : (s.items || []); if (key === 'structure' ? !s.text : !items.length) return;
    if (key === 'words') return;                                  // key words are shown as live chips under the answer box
    const body = key === 'structure' ? h('pre', {}, s.text) : erList(items);
    if (s.mode === 'hint' && !hints.includes(key))
      out.push(h('div', {}, h('button', { type: 'button', class: 'ghost', onclick: () => onHint(key) }, 'Show a hint: ' + label.toLowerCase())));
    else out.push(erBox(label, body));
  });
  return out;
}
let ER_NOTE = '';
let ER_DRAFT = {};                                               // text typed but not yet saved, per task
function screenER(id){
  erStop();
  const t = ER.tasks.find(x => x.id === id);
  if (!t){ return screenList(); }
  const m = t.mine || {};
  app.replaceChildren(topbar(whoAmI(), () => { erStop(); screenList(); }), h('h1', {}, t.title));
  const qCard = h('div', { class: 'card stack' }, h('div', { class: 'hw-row' }, h('b', {}, 'Question'), h('span', { class: 'pill' }, `${t.marks} mark${t.marks === 1 ? '' : 's'}`)), h('div', { class: 'er-q' }, t.question));
  app.append(qCard);
  if (!m.submitted) return t.stage === 'open' ? erAnswer(t) : app.append(h('div', { class: 'card muted' }, 'Your teacher has closed this question, so answers can’t be handed in any more.'));
  // handed in: marking to do, then feedback or waiting
  const jobs = t.jobs || [], next = t.returned ? null : jobs.find(j => !j.done);
  if (next) return erMark(t, next);
  app.append(h('div', { class: 'card stack' }, h('h2', {}, 'Your answer'), h('p', { class: 'er-read' }, m.text)));
  const marked = jobs.filter(j => j.done).length;
  if (marked) app.append(h('div', { class: 'card ok' }, `✓ You have marked ${marked} answer${marked === 1 ? '' : 's'}.`));
  if (t.returned || t.claude) erFeedback(t);
  if (!t.returned) app.append(h('div', { class: 'card muted', role: 'status' }, jobs.length ? 'Waiting for your teacher to send your marked answer back.' : 'Handed in. Wait for your teacher: you may be given another student’s answer to mark.'));
  // keep checking for marking to do or feedback coming back
  const snap = JSON.stringify([t.returned, jobs.length, !!t.claude, (t.reviews || []).length]);
  erEvery(6000, () => erLoad().then(ok => { if (!ok) return; const n = ER.tasks.find(x => x.id === id); if (!n) return screenList();
    if (JSON.stringify([n.returned, (n.jobs || []).length, !!n.claude, (n.reviews || []).length]) !== snap) screenER(id); }));
}
function erAnswer(t){
  const m = t.mine || {}, sup = t.support || {}, coach = sup.coach !== false;
  let hints = (m.hints || []).slice(), lastSaved = m.text || '', busy = false;
  const ta = h('textarea', { class: 'er-ans', 'aria-label': 'Your answer', placeholder: 'Write your answer here…', spellcheck: 'true' });
  ta.value = ER_DRAFT[t.id] != null ? ER_DRAFT[t.id] : (m.text || '');
  const supBox = h('div', { class: 'stack' }), chips = h('div', { class: 'er-chips' }), meter = h('div', { class: 'er-meter muted' }), nudge = h('p', { class: 'er-nudge', role: 'status' });
  const err = h('p', { class: 'err', role: 'alert' }), saved = h('span', { class: 'muted', style: 'font-size:.9rem' });
  const words = (sup.words && sup.words.mode && sup.words.mode !== 'off') ? (sup.words.items || []) : [];
  const wordsHidden = () => sup.words && sup.words.mode === 'hint' && !hints.includes('words');
  const drawSup = () => supBox.replaceChildren(...erSupportPanel(t, hints, k => { hints.push(k); drawSup(); live(); push(false); }),
    ...(words.length && wordsHidden() ? [h('div', {}, h('button', { type: 'button', class: 'ghost', onclick: () => { hints.push('words'); drawSup(); live(); push(false); } }, 'Show a hint: key words to include'))] : []));
  const live = () => {
    const v = ta.value; ER_DRAFT[t.id] = v;
    chips.replaceChildren(...(words.length && !wordsHidden() ? [h('span', { class: 'muted', style: 'font-size:.9rem' }, 'Key words:'), ...words.map(w => h('span', { class: 'er-chip' + (erHasWord(v, w) ? ' on' : '') }, (erHasWord(v, w) ? '✓ ' : '') + w.split('/')[0].trim()))] : []));
    if (coach){
      const n = erSentences(v);
      meter.textContent = `${n} sentence${n === 1 ? '' : 's'} for ${t.marks} mark${t.marks === 1 ? '' : 's'} · ${erWords(v)} words`;
      const vague = erVague(v);
      nudge.textContent = v.trim().length < 20 ? '' : n < t.marks ? `Fewer sentences than marks: is a step in your reasoning missing?`
        : vague ? `You wrote “${vague}”. Say which way: increases, decreases, greater or smaller.` : '';
    }
  };
  const push = async final => {                                   // save the draft, or hand in
    if (busy) return false; busy = true;
    try {
      const r = await rpc('hw_er_submit', { p_token: SESSION.token, p_task: t.id, p_text: ta.value, p_hints: hints, p_final: !!final });
      if (r.error){ err.textContent = r.error === 'closed' ? 'Your teacher has closed this question.' : r.error === 'empty' ? 'Write your answer first.' : 'This answer has already been handed in.'; if (r.error !== 'empty'){ await erLoad(); screenER(t.id); } return false; }
      lastSaved = ta.value; saved.textContent = 'Saved ' + erTime(new Date().toISOString()); err.textContent = ''; return true;
    } catch (e) { if (e.session) sessionLost(); else err.textContent = 'Couldn’t save. Check your internet connection: your answer is still here.'; return false; }
    finally { busy = false; }
  };
  ta.addEventListener('input', live);
  ta.addEventListener('blur', () => { if (ta.isConnected && ta.value !== lastSaved) push(false); });
  const selfChecks = coach ? ER_SELF.map(x => { const c = h('input', { type: 'checkbox' }); return { c, el: h('label', { class: 'er-tick' }, c, h('span', {}, x)) }; }) : [];
  const hand = twoClick('Hand in my answer', 'Click again to hand in. You can’t change it afterwards', async () => {
    if (!ta.value.trim()) return err.textContent = 'Write your answer first.';
    if (await push(true)){ delete ER_DRAFT[t.id]; await erLoad(); screenER(t.id); } }, { class: 'primary' });
  app.append(h('div', { class: 'er-two' },
    h('div', { class: 'card stack' }, h('h2', {}, 'Your answer'), ta, chips, coach ? meter : null, coach ? nudge : null,
      coach ? h('div', {}, h('b', { style: 'font-size:.95rem' }, 'Check before you hand in'), selfChecks.map(x => x.el)) : null,
      err, h('div', { class: 'io-row' }, hand, saved)),
    h('div', { class: 'stack' }, supBox)));
  drawSup(); live(); ta.focus();
  erEvery(8000, () => { if (!ta.isConnected) return erStop(); if (ta.value !== lastSaved) push(false); });
}
// mark another student's answer (no name shown) against the mark scheme
function erMark(t, job){
  const ms = t.ms || [], look = t.look || [], levels = t.kind === 'levels';
  const ticks = ms.map(() => h('input', { type: 'checkbox' })), looks = look.map(() => h('input', { type: 'checkbox' }));
  const mark = h('select', { class: 'inp', style: 'width:auto', id: 'er-mk', 'aria-label': 'Mark' }, h('option', { value: '' }, 'Choose…'), Array.from({ length: t.marks + 1 }, (_, i) => h('option', { value: i }, `${i} / ${t.marks}`)));
  let touched = false; mark.addEventListener('change', () => { touched = true; });
  if (!levels) ticks.forEach(c => c.addEventListener('change', () => { if (!touched) mark.value = String(Math.min(t.marks, ticks.filter(x => x.checked).length)); }));
  const www = h('textarea', { class: 'inp', style: 'min-height:4.5em', id: 'er-www', placeholder: 'Be specific: which steps of the reasoning are clear and correct?' });
  const ebi = h('textarea', { class: 'inp', style: 'min-height:4.5em', id: 'er-ebi', placeholder: 'Which mark-scheme point is missing, and what sentence would earn it?' });
  const err = h('p', { class: 'err', role: 'alert' });
  const send = h('button', { type: 'button', class: 'primary', onclick: async () => {
    if (mark.value === '') return err.textContent = 'Choose a mark.';
    if (www.value.trim().length < 8 || ebi.value.trim().length < 8) return err.textContent = 'Write a comment in both boxes so the other student knows what to keep and what to fix.';
    send.disabled = true;
    try {
      const r = await rpc('hw_er_review', { p_token: SESSION.token, p_task: t.id, p_round: job.round, p_review: { of: job.text || '', mark: +mark.value,
        ticks: ticks.map((c, i) => c.checked ? i : -1).filter(i => i >= 0), look: looks.map((c, i) => c.checked ? i : -1).filter(i => i >= 0), www: www.value.trim(), ebi: ebi.value.trim() } });
      if (r.error) ER_NOTE = r.error === 'closed' ? 'Your teacher has already sent the answers back, so marking is closed.' : 'Your teacher has dealt the answers out again, so you now have a different one to mark.';
      await erLoad(); window.scrollTo(0, 0); screenER(t.id);
    } catch (e) { send.disabled = false; if (e.session) sessionLost(); else err.textContent = 'Couldn’t send. Check your internet connection and try again.'; }
  } }, 'Send my marking');
  const ex = t.exemplar ? h('details', {}, h('summary', { style: 'cursor:pointer;font-weight:600;color:var(--accent)' }, 'Show an exemplar answer'), h('p', { class: 'er-read', style: 'margin-top:8px' }, t.exemplar)) : null;
  if (ER_NOTE){ app.append(h('div', { class: 'card', role: 'status' }, h('b', {}, ER_NOTE))); ER_NOTE = ''; }
  // if the teacher deals the answers again before anything is written here, show the new one straight away
  erEvery(6000, () => { if (!send.isConnected) return erStop(); erLoad().then(ok => { if (!ok || !send.isConnected) return; const n = ER.tasks.find(x => x.id === t.id), j = n && (n.jobs || []).find(x => x.round === job.round);
    if (!n || n.returned || !j || (j.text !== job.text && !www.value && !ebi.value)){ if (j && j.text !== job.text) ER_NOTE = 'Your teacher has dealt the answers out again, so you now have a different one to mark.'; screenER(t.id); } }); });
  app.append(h('div', { class: 'card stack' }, h('h2', {}, `Mark this answer${(t.jobs || []).length > 1 ? ` (${(t.jobs || []).filter(j => j.done).length + 1} of ${t.jobs.length})` : ''}`),
    h('p', { class: 'muted', style: 'margin:0' }, 'This is another student’s answer. You won’t be told whose it is, and they won’t be told who marked it.'), h('p', { class: 'er-read' }, job.text || '(blank)')));
  app.append(h('div', { class: 'er-two' },
    h('div', { class: 'card stack' }, h('h2', {}, 'Mark scheme'),
      levels ? h('p', { class: 'muted', style: 'margin:0' }, 'This is marked by level. Tick the points you can find, then choose the level that fits best.') : h('p', { class: 'muted', style: 'margin:0' }, 'Tick each point you can find in the answer. Only tick it if the answer really says it.'),
      h('div', {}, ms.map((p, i) => h('label', { class: 'er-tick' }, ticks[i], h('span', {}, p)))),
      levels ? h('table', { class: 'res er-lv' }, h('tbody', {}, ER_LEVELS.map(([m, d]) => h('tr', {}, h('th', { class: 'num' }, m), h('td', {}, d))))) : null, ex),
    h('div', { class: 'card stack' }, h('h2', {}, 'What to look for'), h('p', { class: 'muted', style: 'margin:0' }, 'Tick the ones this answer does well.'),
      h('div', {}, look.map((p, i) => h('label', { class: 'er-tick' }, looks[i], h('span', {}, p)))))));
  app.append(h('div', { class: 'card stack' }, h('h2', {}, 'Your marking'),
    h('div', { class: 'io-row' }, h('label', { class: 'lab', for: 'er-mk', style: 'margin:0' }, 'Mark'), mark),
    h('div', {}, h('label', { class: 'lab', for: 'er-www' }, 'What went well'), www), h('div', {}, h('label', { class: 'lab', for: 'er-ebi' }, 'To get full marks'), ebi), err, h('div', {}, send)));
}
function erReviewCard(t, r, title){
  const ms = t.ms || [], look = t.look || [];
  return h('div', { class: 'er-rev stack' }, h('div', { class: 'hw-row' }, h('b', {}, title), h('span', { class: 'pill prog' }, `${r.mark} / ${t.marks}`)),
    ms.length && (r.ticks || []).length ? h('div', {}, ms.map((p, i) => h('div', {}, (r.ticks || []).includes(i) ? h('span', { class: 'er-yes' }, '✓ ') : h('span', { class: 'er-no' }, '– '), p))) : null,
    (r.look || []).length ? h('div', { class: 'muted', style: 'font-size:.92rem' }, 'Done well: ' + (r.look || []).map(i => look[i]).filter(Boolean).join('; ')) : null,
    r.www ? h('div', {}, h('b', {}, 'What went well: '), r.www) : null, r.ebi ? h('div', {}, h('b', {}, 'To get full marks: '), r.ebi) : null);
}
function erClaudeCard(t, c){
  const ms = t.ms || [];
  return h('div', { class: 'er-rev stack' }, h('div', { class: 'hw-row' }, h('b', {}, 'Claude’s marking'), h('span', { class: 'pill prog' }, `${c.mark} / ${t.marks}`)),
    ms.length && Array.isArray(c.credited) ? h('div', {}, ms.map((p, i) => h('div', {}, c.credited.includes(i) ? h('span', { class: 'er-yes' }, '✓ ') : h('span', { class: 'er-no' }, '– '), p))) : null,
    (c.missing || []).length ? h('div', {}, h('b', {}, 'Still needed: '), erList(c.missing)) : null,
    c.feedback ? h('div', {}, h('b', {}, 'How to build the full answer: '), c.feedback) : null, c.next ? h('div', {}, h('b', {}, 'Your next step: '), c.next) : null);
}
function erFeedback(t){
  const card = h('div', { class: 'card stack' }, h('h2', {}, 'Feedback on your answer'));
  const revs = t.returned ? (t.reviews || []) : [];
  revs.forEach((r, i) => card.append(erReviewCard(t, r, revs.length > 1 ? `Marker ${i + 1}` : 'Marked by another student')));
  if (t.claude) card.append(erClaudeCard(t, t.claude));
  if (t.returned && !revs.length && !t.claude) card.append(h('p', { class: 'muted', style: 'margin:0' }, 'Nobody marked this answer. Compare it with the mark scheme below.'));
  if (card.children.length > 1) app.append(card);
  if (t.returned && (t.ms || []).length) app.append(h('div', { class: 'card stack' }, h('h2', {}, 'Mark scheme'), erList(t.ms),
    t.exemplar ? h('details', {}, h('summary', { style: 'cursor:pointer;font-weight:600;color:var(--accent)' }, 'Show an exemplar answer'), h('p', { class: 'er-read', style: 'margin-top:8px' }, t.exemplar)) : null));
}

/* ================= teacher side ================= */
const erTasks = cls => Object.values(DB.er || {}).filter(t => t.cls === cls.id).sort((a, b) => (b.created || '').localeCompare(a.created || ''));
const erRows = t => (DB.era || {})[t.id] || {};
const erDone = t => classStudents(DB.classes[t.cls]).filter(s => (erRows(t)[s.key] || {}).submitted);
// null until checked; false if the database hasn't had the latest supabase/schema.sql run on it yet
let ER_READY = null;
async function erProbe(){
  try { await rpc('hw_er_staff', { p_token: SESSION.token, p_task: 'ER.probe' }); ER_READY = true; }
  catch (e) { if (e.session) return sessionLost(); if (!e.offline) ER_READY = false; }
}
// when a class is deleted, its questions go too, with their answers and marking
function erRemoveClass(cls){
  erTasks(cls).forEach(t => { rpc('hw_er_remove', { p_token: SESSION.token, p_task: t.id }).catch(() => {}); delete DB.er[t.id]; BASE.delete('er' + SEP + t.id); if (DB.era) delete DB.era[t.id];
    Object.keys(DB.checks[t.id] || {}).forEach(l => BASE.delete('checks' + SEP + t.id + '|' + l)); delete DB.checks[t.id]; });
}
function erClassCard(cls){
  const ts = erTasks(cls);
  if (ER_READY === null){ const wait = h('div', { class: 'card muted' }, 'Live extended-response questions: checking…'); erProbe().then(() => { if (wait.isConnected && ER_READY !== null) wait.replaceWith(erClassCard(cls)); }); return wait; }
  if (!ER_READY) return h('div', { class: 'card stack' }, h('h2', {}, 'Live extended-response questions'),
    h('p', { class: 'muted', style: 'margin:0' }, 'One step is needed to turn this on: run the latest supabase/schema.sql in the Supabase SQL editor (it is safe to run again and keeps all existing work), then refresh this page.'));
  return h('div', { class: 'card stack' }, h('div', { class: 'hw-row' }, h('h2', {}, 'Live extended-response questions'),
      h('button', { type: 'button', class: 'primary', onclick: () => screenERSet(cls) }, 'Set a question')),
    ts.length ? ts.map(t => { const n = erDone(t).length, all = classStudents(cls).length;
      return h('div', { class: 'hw-row setrow' }, h('div', {}, h('b', {}, t.title), h('div', { class: 'muted' }, `${t.marks} marks · ${n}/${all} handed in · ${(t.rounds || []).length ? `peer-marked ${t.rounds.length} time${t.rounds.length === 1 ? '' : 's'}` : 'not peer-marked yet'}${t.returned ? ' · returned' : ''}`)),
        h('button', { type: 'button', class: 'primary', onclick: () => screenERLive(cls, t.id) }, 'Open')); })
      : h('p', { class: 'muted', style: 'margin:0' }, 'Set one written question for the whole class to answer now. You choose the support they get, then send answers round for peer marking.'));
}
function screenERSet(cls, old){
  erStop();
  const t = old || {}, sup = t.support || {};
  app.replaceChildren(tbar('Teacher view', () => old ? screenERLive(cls, old.id) : screenClass(cls), old ? '← Back to the question' : '← ' + cls.name), h('h1', {}, old ? 'Edit question' : 'Set an extended-response question'));
  if (old && Object.keys(erRows(old)).length) app.append(h('div', { class: 'card', role: 'note' }, h('b', {}, 'Students have already started this question. '), 'Wording changes are fine, but adding, removing or reordering mark-scheme lines will put the ticks on marking already done against the wrong lines.'));
  const inp = (id, v, ph) => { const e = h('input', { class: 'inp', id, placeholder: ph || '', autocomplete: 'off' }); e.value = v || ''; return e; };
  const area = (id, v, ph, min) => { const e = h('textarea', { class: 'inp', id, placeholder: ph || '', style: `min-height:${min || 5}em;resize:vertical` }); e.value = v || ''; return e; };
  const title = inp('er-title', t.title, 'e.g. Photoelectric effect: threshold frequency');
  const q = area('er-q', t.question, 'Type or paste the question, including any bullet points it gives.', 7);
  const marks = h('input', { class: 'inp', id: 'er-marks', type: 'number', min: '1', max: '12', style: 'width:6em' }); marks.value = t.marks || 3;
  const lv = h('input', { type: 'checkbox', id: 'er-lv', checked: t.kind === 'levels' });
  const ms = area('er-ms', (t.ms || []).join('\n'), 'One marking point per line, e.g.\nCurrent increases so the filament gets hotter\nLattice ions vibrate more', 7);
  const look = area('er-look', (t.look || ER_LOOK).join('\n'), '', 7);
  const exemplar = area('er-ex', t.exemplar, 'Optional. A full-mark answer that markers can choose to see.', 5);
  const modeSel = (key, def) => { const s = h('select', { class: 'inp', style: 'width:auto', 'aria-label': 'When students see this' }, h('option', { value: 'off' }, 'Not given'), h('option', { value: 'on' }, 'Shown from the start'), h('option', { value: 'hint' }, 'Hint they can choose to open'));
    s.value = (sup[key] && sup[key].mode) || def || 'off'; return s; };
  const stKey = h('select', { class: 'inp', id: 'er-st', style: 'width:auto;max-width:100%' }, h('option', { value: '' }, 'Choose a structure…'), Object.keys(ER_STRUCTURES).map(k => h('option', { value: k }, ER_STRUCTURES[k].name)), h('option', { value: 'custom' }, 'My own'));
  const stText = area('er-stt', sup.structure && sup.structure.text, 'How the answer should be laid out.', 5);
  stKey.value = (sup.structure && sup.structure.key) || '';
  const stMode = modeSel('structure'), ptMode = modeSel('points'), wdMode = modeSel('words'), srMode = modeSel('starters');
  stKey.addEventListener('change', () => { if (ER_STRUCTURES[stKey.value]) stText.value = ER_STRUCTURES[stKey.value].text; if (stKey.value && stMode.value === 'off') stMode.value = 'on'; });
  marks.addEventListener('change', () => { if (!old) lv.checked = +marks.value === 6; });      // 6-mark questions are usually marked by level; the teacher can untick it
  const pts = area('er-pts', ((sup.points || {}).items || []).join('\n'), 'One per line. Points their answer needs to make.', 4);
  const wds = area('er-wds', ((sup.words || {}).items || []).join('\n'), 'One per line. Use / for alternatives, e.g. superpose/superposition', 4);
  const srs = area('er-srs', ((sup.starters || {}).items || []).join('\n'), 'One per line, e.g.\nAs the frequency increases…\nThis means that each second…\nTherefore…', 4);
  const coach = h('input', { type: 'checkbox', id: 'er-coach', checked: sup.coach !== false });
  const claude = h('input', { type: 'checkbox', id: 'er-claude', checked: !!t.claude });
  const err = h('p', { class: 'err', role: 'alert' });
  const supRow = (label, hint, field, mode) => h('div', { class: 'er-sup' }, h('div', {}, h('b', {}, label), h('div', { class: 'muted', style: 'font-size:.9rem' }, hint)), mode, h('div', { style: 'grid-column:1/-1' }, field));
  const go = () => {
    const m = Math.round(+marks.value), msL = erLines(ms.value);
    if (!title.value.trim()) return err.textContent = 'Give the question a short title.';
    if (!q.value.trim()) return err.textContent = 'Type the question.';
    if (!(m >= 1 && m <= 12)) return err.textContent = 'Marks must be between 1 and 12.';
    if (!msL.length) return err.textContent = 'Add the mark scheme, one marking point per line. Peer markers and Claude both need it.';
    const withItems = (mode, box) => ({ mode: erLines(box.value).length ? mode.value : 'off', items: erLines(box.value) });
    const task = Object.assign({}, t, { id: t.id || 'ER.' + Date.now().toString(36) + randStr(3, 'abcdefghjkmnpqrstuvwxyz'), cls: cls.id, title: title.value.trim(), question: q.value.trim(), marks: m,
      bank: bankId || undefined, kind: lv.checked && m === 6 ? 'levels' : 'points', ms: msL, look: erLines(look.value), exemplar: exemplar.value.trim(), claude: claude.checked,
      support: { structure: { mode: stText.value.trim() ? stMode.value : 'off', key: stKey.value, text: stText.value.trim() }, points: withItems(ptMode, pts), words: withItems(wdMode, wds), starters: withItems(srMode, srs), coach: coach.checked },
      stage: t.stage || 'open', rounds: t.rounds || [], returned: t.returned || null, created: t.created || new Date().toISOString(), by: STAFF.login });
    (DB.er = DB.er || {})[task.id] = task; save(true); screenERLive(cls, task.id);
  };
  // support level: one control that sets how each kind of support is given (each can still be changed below)
  const LEVELS = { full: ['on', 'on', 'on', 'on'], standard: ['on', 'hint', 'on', 'hint'], hints: ['hint', 'hint', 'hint', 'hint'], none: ['off', 'off', 'off', 'off'] };
  const level = h('select', { class: 'inp', id: 'er-level', style: 'width:auto;max-width:100%' }, h('option', { value: '' }, 'Set each one below'), h('option', { value: 'full' }, 'Full: everything shown from the start'),
    h('option', { value: 'standard' }, 'Standard: structure and key words shown, the rest as hints'), h('option', { value: 'hints' }, 'Hints only: nothing shown until a student asks'), h('option', { value: 'none' }, 'None: question only'));
  const setLevel = k => { const m = LEVELS[k]; if (!m) return; [stMode, ptMode, wdMode, srMode].forEach((el, i) => { el.value = m[i]; }); coach.checked = k !== 'none'; };
  level.addEventListener('change', () => setLevel(level.value));
  [stMode, ptMode, wdMode, srMode].forEach(el => el.addEventListener('change', () => { level.value = ''; }));
  // question bank: pick a ready-made question and everything below is filled in, ready to edit
  let bankId = t.bank || '';
  const qCardRef = { el: null }, loaded = h('p', { class: 'ok', role: 'status' });
  const useBank = b => {
    bankId = b.id; title.value = b.title; q.value = b.q; marks.value = b.marks; lv.checked = b.levels; ms.value = b.ms.join('\n'); exemplar.value = b.ex;
    stKey.value = b.st; stText.value = ER_STRUCTURES[b.st].text; pts.value = b.pts.join('\n'); wds.value = b.words.join('\n'); srs.value = b.starters.join('\n');
    if (!level.value) level.value = 'standard'; setLevel(level.value); err.textContent = '';
    loaded.textContent = `Loaded “${b.title}” from the bank. Check it over and change anything you like before setting it live.`;
    if (qCardRef.el) qCardRef.el.scrollIntoView({ block: 'start' });
  };
  if (!old && typeof ER_BANK !== 'undefined' && ER_BANK.length){
    const topicSel = h('select', { class: 'inp', id: 'er-bt', style: 'width:auto;max-width:100%' }, ER_TOPICS.map(tp => h('option', { value: tp }, `${tp} (${ER_BANK.filter(b => b.topic === tp).length})`)));
    const markSel = h('select', { class: 'inp', id: 'er-bm', style: 'width:auto' }, h('option', { value: '' }, 'Any marks'), [3, 4, 5, 6].map(n => h('option', { value: n }, `${n} marks`)));
    const list = h('div', { class: 'stack', style: 'gap:0' });
    const used = new Set(Object.values(DB.er || {}).filter(x => x.cls === cls.id && x.bank).map(x => x.bank));
    const drawBank = () => { const rows = ER_BANK.filter(b => b.topic === topicSel.value && (!markSel.value || b.marks === +markSel.value));
      list.replaceChildren(...(rows.length ? rows.map(b => h('div', { class: 'hw-row setrow' }, h('div', {}, h('b', {}, b.title), used.has(b.id) ? h('span', { class: 'pill', style: 'margin-left:8px' }, 'Already set') : null,
          h('div', { class: 'muted', style: 'font-size:.9rem' }, `${b.marks} marks${b.levels ? ' · marked by level' : ''} · ${ER_STRUCTURES[b.st].name.split(' (')[0]} · ${b.src.startsWith('AQA-style') ? b.src : 'modelled on ' + b.src}`)),
        h('button', { type: 'button', class: 'ghost', onclick: () => useBank(b) }, 'Use'))) : [h('p', { class: 'muted', style: 'margin:0' }, 'No questions with that number of marks in this topic.')])); };
    topicSel.addEventListener('change', drawBank); markSel.addEventListener('change', drawBank); drawBank();
    app.append(h('div', { class: 'card stack' }, h('h2', {}, 'Question bank'),
      h('p', { class: 'muted', style: 'margin:0' }, `${ER_BANK.length} ready-made questions with a mark scheme, exemplar answer and support already written. They are original questions modelled on AQA past-paper questions, so they can be used without the paper. Or scroll down and type your own.`),
      h('div', { class: 'io-row' }, h('label', { class: 'lab', for: 'er-bt', style: 'margin:0' }, 'Topic'), topicSel, h('label', { class: 'lab', for: 'er-bm', style: 'margin:0' }, 'Marks'), markSel), list));
  }
  const qCard2 = h('div', { class: 'card stack' }, h('h2', {}, 'The question'), loaded,
    field('er-title', 'Title (students see this in their list)', title), field('er-q', 'Question', q),
    h('div', { class: 'io-row' }, h('label', { class: 'lab', for: 'er-marks', style: 'margin:0' }, 'Marks'), marks,
      h('label', { for: 'er-lv', class: 'switch' }, lv, h('span', {}, 'Marked by level, not one tick per mark (6-mark questions only)'))));
  qCardRef.el = qCard2; app.append(qCard2);
  app.append(h('div', { class: 'card stack' }, h('h2', {}, 'Support for students'),
    h('p', { class: 'muted', style: 'margin:0' }, 'Choose how much help they get. “Hint” keeps it hidden until a student asks for it, and you can see who used hints.'),
    h('div', { class: 'io-row' }, h('label', { class: 'lab', for: 'er-level', style: 'margin:0' }, 'Support level'), level),
    supRow('Structure', 'A frame for the answer, taken from how AQA mark schemes award the marks.', h('div', { class: 'stack', style: 'gap:8px' }, stKey, stText), stMode),
    supRow('Points to make', 'The ideas their answer should contain.', pts, ptMode),
    supRow('Key words', 'Shown under the answer box and ticked off as each one is used.', wds, wdMode),
    supRow('Sentence starters', 'Openers and connectives to get the chain of reasoning going.', srs, srMode),
    h('label', { for: 'er-coach', class: 'switch' }, coach, h('span', {}, 'Coach while they write: counts sentences against marks, prompts for a direction when they write “changes” or “affects”, and gives a short checklist before handing in'))));
  app.append(h('div', { class: 'card stack' }, h('h2', {}, 'For marking'),
    field('er-ms', 'Mark scheme (one marking point per line)', ms),
    field('er-look', 'What markers should look for (shown next to the mark scheme)', look),
    field('er-ex', 'Exemplar answer', exemplar),
    h('label', { for: 'er-claude', class: 'switch' }, claude, h('span', {}, 'Ask Claude to mark the answers and write feedback (in the 11pm check, or straight away by copy and paste)')),
    h('p', { class: 'muted', style: 'margin:0;font-size:.92rem' }, 'Students don’t see any of this until they have handed in their own answer.'),
    err, h('div', {}, h('button', { type: 'button', class: 'primary', onclick: go }, old ? 'Save changes' : 'Set this question live'))));
}
// deal each handed-in answer to another student who has handed in: nobody gets their own, or one they have already marked
function erDeal(t){
  const logins = erDone(t).map(s => s.key);
  if (logins.length < 2) return null;
  const before = l => (t.rounds || []).map(r => r.pairs[l]).filter(Boolean);
  for (let k = 0; k < 400; k++){
    const sh = erShuffle(logins), pairs = {}; let ok = true;
    for (let i = 0; i < logins.length; i++){ const m = logins[i], a = sh[i]; if (m === a || before(m).includes(a)){ ok = false; break; } pairs[m] = a; }
    if (ok) return pairs;
  }
  return null;
}
// students who handed in after the latest round was dealt: slot each into it
function erLate(t){
  const rd = t.rounds[t.rounds.length - 1]; if (!rd) return 0;
  const rows = erRows(t), ri = t.rounds.length - 1, got = new Set(Object.values(rd.pairs)); let n = 0;
  erDone(t).map(s => s.key).filter(l => !rd.pairs[l]).forEach(l => {
    const open = Object.keys(rd.pairs).filter(m => { const a = rd.pairs[m]; return m !== l && !((rows[a] || {}).reviews || []).some(r => r.by === m && r.round === ri); });
    if (open.length){ const m = open[Math.floor(Math.random() * open.length)]; rd.pairs[l] = rd.pairs[m]; rd.pairs[m] = l; }   // m now marks the late answer; the late student takes m's old one
    else { const others = [...got].filter(a => a !== l); if (!others.length) return; rd.pairs[l] = others[Math.floor(Math.random() * others.length)]; }
    n++; });
  return n;
}
function erClaudeExport(t, logins){
  const rows = erRows(t);
  return { instructions: 'This job is an extended-response (written) question set live in a lesson, not a self-marked homework: ignore any guidance about self-marks, green corrections or drawings. ' +
      'For each student, mark their typed answer against the mark scheme as an experienced AQA A-level physics examiner would. ' + (t.kind === 'levels'
        ? 'It is marked by level of response: judge how many of the areas in the mark scheme are covered and how fully (5-6 all areas with at least two in detail, 3-4 two areas done well or one done well and others partly, 1-2 one area or a partial attempt at two), using best fit, and tolerate a small error at the top level. '
        : 'It is point-marked: one mark per mark-scheme point that the answer genuinely makes, up to the maximum. Accept equivalent wording, but a bare keyword without the reasoning, a statement with no direction (e.g. "changes"), or a law named but not applied does not earn the point, and a contradiction cancels the point it contradicts. ') +
      'Then write feedback addressed to the student ("you") that helps them construct a full-mark answer themselves: do not write the model answer out for them. ' +
      '"credited" is the list of mark-scheme point numbers (0 for the first) the answer earned. "missing" is a short list, in plain words, of what the answer still needs. ' +
      '"feedback" is 2 to 4 sentences on how to build the answer: which link in the chain of reasoning is missing or out of order, where a direction, a "per second" or a final conclusion is needed, and any wrong or contradictory physics. ' +
      '"next" is one concrete thing to do when rewriting, such as a sentence opener to complete. Be specific to what this student wrote, and encouraging but honest. ' +
      'Reply with JSON only, in this form: {"homework":"' + t.id + '","checks":[{"student":"<the student\'s login value>","part":"answer","mark":<int>,"credited":[<int>,…],"missing":["…"],"feedback":"…","next":"…"}]} with exactly one entry per student.',
    type: 'extended_response', class: (DB.classes[t.cls] || {}).name,
    homework: { id: t.id, title: t.title, drawing_space: [800, 380], question: t.question, marks: t.marks, marking: t.kind === 'levels' ? 'level of response' : 'one mark per point',
      mark_scheme: (t.ms || []).map((p, i) => i + ': ' + p), exemplar: t.exemplar || undefined },
    students: logins.map(l => ({ login: l, parts: { answer: { typed: (rows[l] || {}).text || '' } } })) };
}
// store Claude's marking; returns how many were saved and which logins were not recognised
function erClaudeImport(t, result, only){
  if (!result || result.homework !== t.id || !Array.isArray(result.checks)) return null;
  const rows = erRows(t), store = DB.checks[t.id] = DB.checks[t.id] || {}; let n = 0; const missing = [];
  result.checks.forEach(c => { const k = String(c.student || '').trim().toLowerCase(), a = rows[k];
    if (!a || !a.submitted || (only && !only.includes(k))){ missing.push(c.student); return; }
    store[k] = { er: true, mark: Math.max(0, Math.min(t.marks, Math.round(Number(c.mark)) || 0)), credited: (Array.isArray(c.credited) ? c.credited : []).map(Number).filter(i => i >= 0 && i < (t.ms || []).length),
      missing: (Array.isArray(c.missing) ? c.missing : []).map(x => String(x).slice(0, 300)).slice(0, 8), feedback: String(c.feedback || '').slice(0, 1500), next: String(c.next || '').slice(0, 400),
      at: new Date().toISOString(), sig: erSig(a.text || '') };
    n++; });
  return { n, missing };
}
async function erPoll(t){
  try {
    const r = await rpc('hw_er_staff', { p_token: SESSION.token, p_task: t.id });
    const era = {}, chk = {};
    (r.rows || []).forEach(x => { const i = x.k.lastIndexOf('|'); if (x.c === 'era') era[x.k.slice(i + 1)] = x.d; else if (x.c === 'checks') chk[x.k.slice(i + 1)] = x.d; });
    (DB.era = DB.era || {})[t.id] = era;
    if (!pending && !syncing){ DB.checks[t.id] = chk; for (const l in chk) BASE.set('checks' + SEP + t.id + '|' + l, JSON.stringify(chk[l])); }
    return true;
  } catch (e) { if (e.session) sessionLost(); return false; }
}
let ER_MSG = '';
function screenERLive(cls, id){
  erStop();
  const t = (DB.er || {})[id]; if (!t) return screenClass(cls);
  const studs = classStudents(cls).sort((a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true }));
  app.replaceChildren(tbar('Teacher view', () => { erStop(); screenClass(cls); }, '← ' + cls.name), h('h1', {}, t.title));
  const set = fn => { fn(); save(true); screenERLive(cls, id); };
  const status = h('p', { class: 'ok', role: 'status' }, ER_MSG); ER_MSG = '';
  const body = h('div', { class: 'stack' }); let openRow = null;
  const draw = () => {
    const rows = erRows(t), done = erDone(t), rounds = t.rounds || [], ri = rounds.length - 1, cur = rounds[ri];
    const writing = studs.filter(s => rows[s.key] && !rows[s.key].submitted && rows[s.key].text).length;
    const reviewed = cur ? Object.keys(cur.pairs).filter(m => ((rows[cur.pairs[m]] || {}).reviews || []).some(r => r.by === m && r.round === ri)).length : 0;
    const late = cur ? done.filter(s => !cur.pairs[s.key]).length : 0;
    const cm = DB.checks[t.id] || {}, claudeN = done.filter(s => cm[s.key] && cm[s.key].sig === erSig(rows[s.key].text || '')).length;
    const deal = () => { const p = erDeal(t); if (!p){ ER_MSG = done.length < 2 ? 'At least two students need to hand in before answers can be swapped.' : 'There aren’t enough different answers left to give everyone one they haven’t marked.'; return screenERLive(cls, id); }
      set(() => { t.rounds = rounds.concat([{ at: new Date().toISOString(), pairs: p }]); t.returned = null; ER_MSG = `Sent ${Object.keys(p).length} answers out for marking.`; }); };
    const controls = h('div', { class: 'card stack' }, h('div', { class: 'tiles' },
        tile('Handed in', `${done.length}/${studs.length}`, writing ? `${writing} still writing` : t.stage === 'open' ? 'answers open' : 'answers closed'),
        tile('Peer marking', cur ? `${reviewed}/${Object.keys(cur.pairs).length}` : '–', cur ? `round ${rounds.length}` : 'not sent yet'),
        tile('Claude', t.claude ? `${claudeN}/${done.length}` : 'off', t.claude ? (t.claudeOut ? 'shown to students' : 'not shown yet') : ''),
        tile('Returned', t.returned ? 'Yes' : 'No', t.returned ? 'at ' + erTime(t.returned) : '')),
      h('div', { class: 'io-row' },
        t.stage === 'open' ? h('button', { type: 'button', class: 'ghost', onclick: () => set(() => { t.stage = 'closed'; }) }, 'Close answers') : h('button', { type: 'button', class: 'ghost', onclick: () => set(() => { t.stage = 'open'; }) }, 'Reopen answers'),
        !cur ? h('button', { type: 'button', class: 'primary', disabled: done.length < 2, onclick: deal }, 'Send answers for peer marking')
          : twoClick(`Send round again (round ${rounds.length + 1})`, 'Click again: everyone gets a different answer to mark', deal, { class: 'ghost' }),
        cur && late ? h('button', { type: 'button', class: 'ghost', onclick: () => set(() => { const n = erLate(t); ER_MSG = `Added ${n} late answer${n === 1 ? '' : 's'} to this round.`; }) }, `Include ${late} late answer${late === 1 ? '' : 's'}`) : null,
        t.returned ? h('button', { type: 'button', class: 'ghost', onclick: () => set(() => { t.returned = null; }) }, 'Take answers back')
          : h('button', { type: 'button', class: 'primary', disabled: !done.length, onclick: () => set(() => { t.returned = new Date().toISOString(); t.stage = 'closed'; ER_MSG = 'Returned. Students can now see their marking, the mark scheme and the exemplar.'; }) }, 'Return answers to students'),
        h('button', { type: 'button', class: 'ghost', onclick: () => { erStop(); screenERSet(cls, t); } }, 'Edit question')),
      h('p', { class: 'muted', style: 'margin:0;font-size:.92rem' }, 'Answers are only swapped between students who have handed in, so anyone absent is left out. Markers never see whose answer they have.'));
    // results table
    const tb = h('tbody');
    studs.forEach(s => {
      const a = rows[s.key] || {}, revs = (a.reviews || []).slice().sort((x, y) => x.round - y.round), c = cm[s.key];
      const marking = rounds.map((r, i) => r.pairs[s.key] ? (((rows[r.pairs[s.key]] || {}).reviews || []).some(x => x.by === s.key && x.round === i) ? '✓' : '…') : '').filter(Boolean).join(' ');
      const st = a.submitted ? h('span', { class: 'pill done' }, 'Handed in ' + erTime(a.submitted)) : a.text ? h('span', { class: 'pill prog' }, `Writing · ${erWords(a.text)} words`) : h('span', { class: 'pill' }, 'Not started');
      const tr = h('tr', {}, h('td', {}, a.text ? h('button', { type: 'button', class: 'linkbtn', onclick: () => { openRow = openRow === s.key ? null : s.key; draw(); } }, s.name) : s.name), h('td', {}, st),
        h('td', { class: 'num' }, (a.hints || []).length || ''), h('td', { class: 'num' }, revs.map(r => r.mark).join(', ')), h('td', { class: 'num' }, c && c.er ? String(c.mark) : ''), h('td', {}, marking));
      tb.append(tr);
      if (openRow === s.key && a.text) tb.append(h('tr', {}, h('td', { colspan: '6' }, h('div', { class: 'stack' }, h('p', { class: 'er-read' }, a.text),
        (a.hints || []).length ? h('div', { class: 'muted' }, 'Hints opened: ' + a.hints.map(k => (ER_SUP.find(x => x[0] === k) || [k, k])[1].toLowerCase()).join(', ')) : null,
        revs.map(r => erReviewCard(t, r, `Round ${r.round + 1}, marked by ${(DB.students[r.by] || {}).name || r.by}`)), c && c.er ? erClaudeCard(t, c) : null))));
    });
    body.replaceChildren(controls, h('div', { class: 'card stack' }, h('h2', {}, 'Answers'),
      h('div', { style: 'overflow-x:auto' }, h('table', { class: 'res er-t' }, h('thead', {}, h('tr', {}, h('th', {}, 'Student'), h('th', {}, 'Status'), h('th', { class: 'num' }, 'Hints'), h('th', { class: 'num' }, `Peer marks /${t.marks}`), h('th', { class: 'num' }, 'Claude'), h('th', { title: '✓ marked, … still marking' }, 'Their marking'))), tb)),
      h('p', { class: 'muted', style: 'margin:0;font-size:.92rem' }, 'Click a name to read the answer and its marking. This page updates by itself.')));
  };
  // Claude marking: on/off, copy and paste, and release
  const outBox = h('textarea', { class: 'io', readonly: true, hidden: true, 'aria-label': 'Exported answers' }), inBox = h('textarea', { class: 'io', placeholder: 'Paste Claude’s marking here…', 'aria-label': 'Claude’s marking' });
  const cMsg = h('p', { class: 'ok', role: 'status' }), cErr = h('p', { class: 'err', role: 'alert' });
  const cOn = h('input', { type: 'checkbox', id: 'er-con', checked: !!t.claude, onchange: () => set(() => { t.claude = cOn.checked; }) });
  const cOut = h('input', { type: 'checkbox', id: 'er-cout', checked: !!t.claudeOut, onchange: () => set(() => { t.claudeOut = cOut.checked; }) });
  const claudeCard = h('div', { class: 'card stack' }, h('h2', {}, 'Marking by Claude'),
    h('label', { for: 'er-con', class: 'switch' }, cOn, h('span', {}, 'Claude marks these answers and writes feedback in its 11pm check')),
    h('label', { for: 'er-cout', class: 'switch' }, cOut, h('span', {}, 'Show Claude’s mark and feedback to students (each sees only their own, as soon as it exists)')),
    h('p', { class: 'muted', style: 'margin:0' }, 'To get it during the lesson: copy the answers, paste them into a chat with Claude, then paste its reply back here.'),
    h('div', { class: 'io-row' }, h('button', { type: 'button', class: 'ghost', onclick: async () => {
      const logins = erDone(t).map(s => s.key); if (!logins.length) return cErr.textContent = 'Nobody has handed in yet.';
      const txt = JSON.stringify(erClaudeExport(t, logins)); outBox.value = txt; cErr.textContent = '';
      try { await navigator.clipboard.writeText(txt); cMsg.textContent = `Copied ${logins.length} answers. Paste them into a chat with Claude.`; outBox.hidden = true; }
      catch (e) { outBox.hidden = false; outBox.select(); cMsg.textContent = 'Copying was blocked, so select all the text below and copy it yourself.'; } } }, 'Copy answers for Claude')),
    cMsg, outBox, inBox, h('div', { class: 'io-row' }, h('button', { type: 'button', class: 'ghost', onclick: () => {
      cErr.textContent = ''; let r; try { r = JSON.parse(inBox.value.trim().replace(/^```(?:json)?|```$/g, '').trim()); } catch (e) { return cErr.textContent = 'That isn’t valid marking text. Paste exactly what Claude gave you.'; }
      const res = erClaudeImport(t, r); if (!res) return cErr.textContent = 'This marking is for a different question, or is incomplete.';
      if (!res.n) return cErr.textContent = 'None of this marking matches students who have handed in.';
      save(true); ER_MSG = `Loaded Claude’s marking for ${res.n} answer${res.n === 1 ? '' : 's'}.` + (res.missing.length ? ` Not matched: ${res.missing.join(', ')}.` : ''); screenERLive(cls, id); } }, 'Load Claude’s marking')), cErr);
  app.append(status, h('div', { class: 'card stack' }, h('div', { class: 'hw-row' }, h('b', {}, 'Question'), h('span', { class: 'pill' }, `${t.marks} marks`)), h('div', { class: 'er-q' }, t.question)), body, claudeCard,
    h('div', { class: 'io-row' }, others().length ? copySel() : null, twoClick('Delete this question', 'Click again to delete it with every answer and all marking', async () => {
      erStop(); try { await sync(); await rpc('hw_er_remove', { p_token: SESSION.token, p_task: id }); } catch (e) { if (e.session) return sessionLost(); }
      delete DB.er[id]; BASE.delete('er' + SEP + id); if (DB.era) delete DB.era[id];
      Object.keys(DB.checks[id] || {}).forEach(l => BASE.delete('checks' + SEP + id + '|' + l)); delete DB.checks[id]; screenClass(cls); }, { class: 'linkbtn del' })));
  function others(){ return myClasses().filter(c => c.id !== cls.id); }
  function copySel(){ const s = h('select', { class: 'inp', style: 'width:auto', 'aria-label': 'Set this question for another class' }, h('option', { value: '' }, 'Set this question for another class…'), others().map(c => h('option', { value: c.id }, c.name)));
    s.addEventListener('change', () => { const c = DB.classes[s.value]; if (!c) return;
      const n = Object.assign({}, t, { id: 'ER.' + Date.now().toString(36) + randStr(3, 'abcdefghjkmnpqrstuvwxyz'), cls: c.id, stage: 'open', rounds: [], returned: null, claudeOut: false, created: new Date().toISOString() });
      DB.er[n.id] = n; save(true); screenERLive(c, n.id); }); return s; }
  draw();
  erPoll(t).then(ok => { if (ok && body.isConnected) draw(); });
  erEvery(5000, () => { if (!body.isConnected) return erStop(); erPoll(t).then(ok => { if (ok && body.isConnected) draw(); }); });
}
