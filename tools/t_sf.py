"""Significant-figure rules on every page that shows questions. Static files only (no database)."""
import json
from playwright.sync_api import sync_playwright
import fake
R=[]; errs=[]
def check(n,c,x=''): R.append((n,c)); print(('ok  ' if c else 'FAIL'), n, '' if c else str(x)[:500], flush=True)
U = fake.start(8801, '/home/claude/physics-homework')
GENS=['astrophysics','electric-fields','electricity','further-mechanics','gravitational-fields','magnetic-fields','materials','measurements-and-errors','mechanics','nuclear-physics','particles-and-quantum','thermal-physics','waves']
JS = """(E) => { const plain = h => String(h).replace(/<sup>(.*?)<\\/sup>/g, '^$1').replace(/<[^>]+>/g, ' '); const bad = []; let n = 0, sf = 0, st = 0;
  const tpls = E.TEMPLATES || Object.keys(E.T || {}); 
  for (const t of tpls) for (let s = 1; s <= 8; s++){ let q; try { q = E.makeQuestion(t, 500 + s * 13); } catch (e) { bad.push(t + ' threw ' + e.message); continue; } n++;
    q.parts.forEach(p => { const tq = plain(p.q);
      if (/appropriate number of significant/i.test(tq)) bad.push(t + ' appropriate');
      if (p.sfMark){ sf++; const m = tq.match(/Give your answer to (\\d+) significant figures/); if (!m || +m[1] !== p.sfMark.n || p.sfMark.n < 2 || p.sfMark.accept.join() !== String(p.sfMark.n)) bad.push(t + ' sfMark ' + JSON.stringify(p.sfMark)); }
      if (p.showSf){ st++; if (p.ans !== undefined && !SFRULES.msHas(p.ms, p.ans, p.showSf)) bad.push(t + ' show ms'); } }); }
  return { n, sf, st, bad: bad.slice(0, 8) }; }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':1200,'height':900}); fake.attach(c)
    for g in GENS:
        pg=c.new_page(); pe=[]; pg.on('pageerror', lambda e: pe.append(str(e)))
        pg.goto(U+'generators/'+g+'.html'); pg.wait_for_timeout(700)
        r=pg.evaluate("() => { try { return { w: !!ENGINE._sfr, T: (ENGINE.TEMPLATES || []).length }; } catch (e) { return { err: e.message }; } }")
        res=pg.evaluate("() => (" + JS + ")(ENGINE)") if r.get('w') else None
        check(f'generator {g}: rules applied, {res and res["n"]} questions, {res and res["sf"]} sf, {res and res["st"]} show-that', bool(r.get('w')) and res and not res['bad'] and not pe, (r, res and res['bad'], pe))
        # the page's own "generate" button still works
        btn=pg.locator('button:has-text("Generate")').first
        if btn.count():
            btn.click(); pg.wait_for_timeout(500); check(f'generator {g}: page generates', not pe and 'appropriate number of significant' not in pg.inner_text('body'), pe)
        pg.close()
    # homework page and revision page: every bank wrapped
    pg=c.new_page(); pe=[]; pg.on('pageerror', lambda e: pe.append(str(e))); pg.goto(U); pg.wait_for_timeout(1200)
    w=pg.evaluate("Object.keys(window).filter(k => /^BANK_/.test(k)).map(k => [k, !!window[k]._sfr])")
    check('homework page: every bank follows the rules', len(w) == 12 and all(x[1] for x in w) and not pe, (w, pe))
    pg.goto(U+'revise.html'); pg.wait_for_timeout(1200)
    w=pg.evaluate("Object.keys(window).filter(k => /^BANK_/.test(k)).map(k => [k, !!window[k]._sfr])")
    check('revision page: every bank follows the rules', len(w) == 12 and all(x[1] for x in w) and not pe, (w, pe))
    # past papers
    pg.goto(U+'pastpapers.html'); pg.wait_for_selector('.paper')
    r=pg.evaluate("""() => { const plain = h => String(h).replace(/<[^>]+>/g, ' '); const out = { parts: 0, notes: 0, bad: [], appr: [] };
      Object.values(READY).forEach(P => P.questions.forEach(q => (q.parts || []).forEach(x => { if (x.opts) return; out.parts++;
        if (/appropriate number of significant/i.test(plain(x.q))) out.appr.push(P.paper + ' ' + P.year + ' ' + x.id);
        if (x.showSf){ out.notes++; if (!/one more than the value given/.test(x.q)) out.bad.push('note ' + x.id);
          const sv = SFRULES.shownValue(x.q); if (!sv || !SFRULES.msHas(x.ms, sv.v, x.showSf)) out.bad.push(P.paper + ' ' + P.year + ' ' + x.id + ' ms'); } }))); return out; }""")
    check(f'past papers: no "appropriate number" left ({r["parts"]} parts)', not r['appr'], r['appr'])
    check(f'past papers: {r["notes"]} show-that parts told the extra figure, and every mark scheme shows it', r['notes'] >= 35 and not r['bad'], r['bad'])
    # see one in a real paper
    pg.click('.paper >> nth=0'); pg.click('.card.row:has-text("June 2018") button:has-text("Start")'); pg.click('button:has-text("Start paper")'); pg.wait_for_selector('textarea')
    pg.get_by_text('Q5', exact=True).first.click(); pg.wait_for_timeout(300)
    t=pg.inner_text('#app'); check('past papers: note shown on the 2018 rider question', 'Show your answer to 3 significant figures: one more than the value given.' in t, t[:300])
    pg.screenshot(path='/tmp/sf_pp.png', full_page=False)
    pg.close(); b.close()
bad=[n for n,c in R if not c]; print('PASSED', len(R)-len(bad), 'FAILED', len(bad), bad)
