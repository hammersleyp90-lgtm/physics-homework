/* ================= significant-figure rules for every calculated answer =================
   Applied to each question as it is made: homework banks, Revise a topic questions, the teacher question generators
   and Past Papers. Two AQA rules:
   1. Students are told how many significant figures to give: never "an appropriate number", and never 1.
   2. A "show that" question needs the answer worked out to one more significant figure than the value shown,
      so "show that it is about 15.2" needs working that reaches 15.22 (or similar). The question says so, and the
      mark scheme shows the value to that many significant figures.
   Questions are rebuilt each time they are shown, so this also covers homework that has already been set. */
const SFRULES = (() => {
  const APPROPRIATE = /\s*Give your answer to an appropriate number of significant figures\.?/i;
  const plain = h => String(h).replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/−/g, '-').replace(/\s+/g, ' ');
  const word = n => n + ' significant figure' + (n === 1 ? '' : 's');
  // significant figures of a number as written (trailing zeros of a whole number are not counted)
  function sfOf(s){
    s = String(s).replace(/^[-+]/, '');
    if (s.includes('.')) return s.replace('.', '').replace(/^0+/, '').length || 1;
    return s.replace(/^0+/, '').replace(/0+$/, '').length || 1;
  }
  function N3(x, n){                                    // fallback display when an engine has no N(): n sf, standard form when large or small
    const a = Math.abs(x); if (!isFinite(x) || x === 0) return String(x);
    if (a >= 1e4 || a < 1e-2){ const e = Math.floor(Math.log10(a) + 1e-12), m = Number((x * (1 + 1e-12) / Math.pow(10, e)).toPrecision(n));
      const mm = m === 10 ? 1 : m, ee = m === 10 ? e + 1 : e; return (mm.toFixed(n - 1) + ' × 10<sup>' + ee + '</sup>').replace(/-/g, '−'); }
    const d = Math.max(0, n - 1 - Math.floor(Math.log10(a) + 1e-12)); return (x * (1 + 1e-12)).toFixed(d).replace('-', '−');
  }
  // The value a "show that" asks for, e.g. "Show that the speed is about 6.3 m s⁻¹" → { text: '6.3', v: 6.3, sf: 2 }.
  // Only the "show that" sentence is read, and only a number that the sentence says something is (or is about).
  function shownValue(q){
    const t = plain(q), i = t.search(/show that/i); if (i < 0) return null;
    let s = t.slice(i), end = s.search(/[.?!](?=\s|$)|\s\(\d+ marks?\)/); if (end > 0) s = s.slice(0, end);
    if (/\b(?:given by|units?|homogeneous|conserved|proportional|inverse|exponential|independent|depend|follows|satisfies|consistent with (?:all|the two|f|λ|it|this))\b/i.test(s)) return null;
    // numbers as written, with an optional power of ten; not exponents, and not a number inside a formula such as 2πr or 4π²
    const re = /(^|[^\^\w.−-])(-?\d+(?:\.\d+)?)(\s*(?:×|x)\s*10\s*\^\s*\(?\s*-?\d+\s*\)?)?(?![\w.π√(]|\s*(?:÷|×\s*(?!10)|\/))/g;
    const toks = []; let m;
    while ((m = re.exec(s))){ const before = s.slice(0, m.index + m[1].length); toks.push({ n: m[2], pw: m[3], before }); }
    if (!toks.length) return null;
    const about = /(?:about|approximately|approx\.?|roughly|around|close to|nearly|just over|just under)\s*$/i, says = /(?:\bis|\bare|\bwas|\bwere|\bbe|\bof|\bequals|=|≈|\bgives?|\bto|\bat|\bhas|\bgets)\s*$/i;
    const ab = toks.find(k => about.test(k.before));
    if (!ab && /\b(?:about|approximately|approx|roughly|around|close to|nearly)\b/i.test(s)) return null;   // the approximate value is a formula, such as 0.7RC
    const pick = ab || toks.filter(k => says.test(k.before)).pop();
    if (!pick) return null;
    const pw = pick.pw ? Number((pick.pw.match(/\^\s*\(?\s*(-?\d+)/) || [0, 0])[1]) : 0, txt = pick.n.replace(/^-/, '');
    return { text: pick.n, v: Number(pick.n) * Math.pow(10, pw), sf: sfOf(txt) };
  }
  // does the mark scheme already show the value (allowing for rounding and unit prefixes) to at least n significant figures?
  function msHas(ms, v, n){
    const t = plain(Array.isArray(ms) ? ms.join(' ') : ms);
    const re = /(\d+(?:\.\d+)?)(\s*(?:×|x)\s*10\^\s*\(?(-?\d+)\)?)?/g; let m;
    while ((m = re.exec(t))){ const x = Number(m[1]) * Math.pow(10, m[3] ? Number(m[3]) : 0), k = m[1].includes('.') ? sfOf(m[1]) : m[1].replace(/^0+/, '').length; if (k >= n && [1, 1e3, 1e-3, 1e6, 1e-6, 1e9, 1e-9].some(f => Math.abs(x * f - Math.abs(v)) <= .15 * Math.abs(v))) return true; }   // the same value with a unit prefix (20 kJ = 2.0 × 10⁴ J)
    return false;
  }
  function showThatLine(n){ return `Show your answer to ${word(n)}: one more than the value given.`; }

  // one part: p.q (question text), p.ms (string or array), optional p.ans / p.unit / p.sfMark / p.sf
  function part(p, q, N){
    if (!p || typeof p.q !== 'string' || p._sfr) return; p._sfr = true;
    N = N || N3;
    // 1. say how many significant figures, never fewer than 2
    if (p.sfMark || APPROPRIATE.test(p.q)){
      const was = p.sfMark && p.sfMark.n, n = Math.max(2, was || p.sf || (q && q.sf) || 3);
      p.q = p.q.replace(APPROPRIATE, ' Give your answer to ' + word(n) + '.').replace(/<br>\s+Give/, '<br>Give');
      if (p.sfMark){
        p.sfMark.n = n; p.sfMark.accept = [n];
        if (n !== was && p.ans !== undefined){      // only when the engine asked for fewer than 2
          p.sfMark.shown = N(p.ans, n);
          if (typeof p.ms === 'string') p.ms = p.ms.replace(/Answer given to \d+ significant figures \(([^)]*)\)/, (m0, inner) => `Answer given to ${n} significant figures (${p.sfMark.shown + inner.replace(/^[^ °%]*/, '')})`);
        }
        if (Array.isArray(p.guide)) p.guide = p.guide.map(g => /^The data used are given to \d+ significant figures/.test(g) ? `The question asks for ${word(n)}, so only an answer given to ${word(n)} gets this mark.` : g);
      }
    }
    // 2. "show that": one more significant figure than the value shown
    if (!p.noShowSf && /show that/i.test(p.q) && !/one more than the value given/.test(p.q)){
      const sv = shownValue(p.q);
      if (sv && !(p.ans !== undefined && isFinite(p.ans) && Math.abs(p.ans - sv.v) > .25 * Math.abs(sv.v))){
        const n = Math.max(2, sv.sf + 1);
        p.q += '<br><span class="sfnote">' + showThatLine(n) + '</span>';
        p.showSf = n;
        const v = p.ans !== undefined && isFinite(p.ans) ? p.ans : null;
        if (v !== null && !msHas(p.ms, v, n)){
          const line = `The working must reach ${N(v, n)}${p.unit ? (/^[°%]/.test(p.unit) ? '' : ' ') + p.unit : ''} (${word(n)}) before it is rounded to the value given.`;
          if (Array.isArray(p.ms)) p.ms.push(line); else p.ms += '<br>' + line;
        }
      }
    }
  }
  function apply(q, N){
    if (!q || q._sfr) return q; q._sfr = true;
    (q.parts || []).forEach(p => part(p, q, N));
    return q;
  }
  // wrap an engine so every question it makes follows the rules
  function wrap(E){
    if (!E || typeof E.makeQuestion !== 'function' || E._sfr) return E;
    const make = E.makeQuestion, N = typeof E.N === 'function' ? E.N : null;
    E.makeQuestion = function(){ return apply(make.apply(this, arguments), N); };
    E._sfr = true; return E;
  }
  if (typeof window !== 'undefined') Object.keys(window).forEach(k => { if (/^BANK_/.test(k)) wrap(window[k]); });
  return { apply, part, wrap, shownValue, sfOf, msHas, word };
})();
if (typeof module !== 'undefined') module.exports = SFRULES;
