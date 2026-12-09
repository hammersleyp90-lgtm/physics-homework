#!/usr/bin/env python3
"""Builds the two files the homework platform uses from the revision sources in this folder:
   revise.html   the revision pages (opened inside the platform's 'Revise a topic' tab, or on their own)
   rev-index.js  a small list of topics and sub-topics, so the platform's Home and teacher pages can show progress
   Usage, from the repository's top folder:  python3 revision/build-live.py .
   The question banks (bank-*.js) are read from the output folder, so the topic index matches the banks the site uses."""
import re, sys, subprocess, json, os
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1] if len(sys.argv) > 1 else here
ORDER = ["content.js", "content-ef.js", "content-cap.js", "content-grav.js", "content-mag.js", "content-part.js", "content-quant.js", "content-elec.js", "content-mech.js", "content-meas.js", "content-fm.js", "content-nuc.js", "content-thm.js", "content-mat.js", "content-ast.js", "figs.js", "figs-ef.js", "figs-cap.js", "figs-grav.js", "figs-mag.js", "figs-pq.js", "figs-elec.js", "figs-mech.js", "figs-meas.js", "figs-fm.js", "figs-nuc.js", "figs-tm.js", "figs-ast.js", "app.js", "sims.js", "sims-ef.js", "sims-cap.js", "sims-grav.js", "sims-mag.js", "sims-pq.js", "sims-elec.js", "sims-mech.js", "sims-meas.js", "sims-fm.js", "sims-nuc.js", "sims-tm.js", "sims-ast.js"]   # content, then diagrams, then the app, then the simulations
order = ORDER
part1 = open(os.path.join(here, 'part1.html')).read()
part1 = re.sub(r'<nav class="nav" id="nav"[^>]*></nav><span class="bar-ctx" id="who"></span>', '', part1)
part1 = part1.replace('Physics Homework</span>', 'Physics Revision</span>', 1).replace('<span class="tag">Preview · not on the live site</span>', '<span class="tag">Progress saved on this device</span>')
part1 = part1.replace('<title>Physics Revision (preview)</title>', '<title>Physics Revision</title>')
js = ''.join(open(os.path.join(here, f)).read() + '\n' for f in order)
# Inside the platform the page waits for the student's progress before showing anything, so a save can never replace their
# progress with a blank one. It asks again every second in case the first message was missed.
js += "route(); toHost({ type: 'ready' }); if (EMBED){ let asks = 0; const ask = setInterval(() => { if (P_READY || ++asks > 120) return clearInterval(ask); toHost({ type: 'ready' }); }, 1000); }\n"
open(os.path.join(out, 'revise.html'), 'w').write(part1 + '<script>\n' + js + '</script></body></html>\n')
# the topic index, read from the same sources
node = r"""
const fs = require('fs'), dir = process.argv[1];
global.window = global; const el = () => ({ getContext: () => ({}), style: {}, classList: { add(){} }, append(){}, appendChild(){} });
global.document = { createElement: el, getElementById: () => el(), documentElement: { classList: { add(){} } } }; global.matchMedia = () => ({ matches: false });
global.localStorage = { getItem: () => null, setItem(){} }; global.location = { hash: '', origin: '' }; global.addEventListener = () => {}; global.getComputedStyle = () => ({ getPropertyValue: () => '' }); global.ResizeObserver = class { observe(){} };
['bank-pqw.js','bank-efd.js','bank-grv.js','bank-mf.js','bank-el.js','bank-mech.js','bank-mea.js','bank-fmx.js','bank-nuc.js','bank-thm.js','bank-mat.js','bank-ast.js'].forEach(f => eval(fs.readFileSync(dir + '/' + f, 'utf8')));
const src = JSON.parse(fs.readFileSync(0, 'utf8')); eval(src + '; global.TOPICS_ = TOPICS;');
process.stdout.write(JSON.stringify(TOPICS_.map(T => ({ id: T.id, name: T.name, tag: T.tag, subs: T.subs.map(s => ({ code: s.code, name: s.name, cards: s.cards.length })) }))));
"""
cut = js[:js.index('function screenHome')]
idx = subprocess.run(['node', '-e', node, out], input=json.dumps(cut), capture_output=True, text=True, check=True).stdout
open(os.path.join(out, 'rev-index.js'), 'w').write('/* Built from the revision sources by revision/build-live.py: topics and sub-topics of the revision pages, for Home and the teacher view. */\nwindow.REV_INDEX = ' + idx + ';\n')
print('revise.html', os.path.getsize(os.path.join(out, 'revise.html')), 'rev-index.js', os.path.getsize(os.path.join(out, 'rev-index.js')))
