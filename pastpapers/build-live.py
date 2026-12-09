"""Build pastpapers.html (the Past Papers tab of the live site) from the sources in this folder.
Run from the site folder:  python3 pastpapers/build-live.py .
"""
import glob, os, sys
site = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
here = os.path.dirname(os.path.abspath(__file__))
R = lambda p: open(os.path.join(here, p), encoding='utf-8').read()
G = lambda pat: sorted(glob.glob(os.path.join(here, pat)))
F = lambda fs: '\n'.join(open(f, encoding='utf-8').read() for f in fs)
s = R('shell.html')
# the live page has no example banner or example tabs: the main site supplies the tabs, and the bar is hidden inside its frame
a, b = s.index('<nav class="snav" id="tabs"'), s.index('</div></header>')
s = s[:a] + '<span class="who">Past Papers · saved on this device only</span>\n' + s[b:]
assert s.count('<title>') == 1
s = s[:s.index('<title>')] + '<title>HammerTime Physics · Past Papers</title>' + s[s.index('</title>') + 8:]
s = s.replace('</style>', 'html.framed .appbar{display:none}\n</style>', 1)
parts = {
    'HAMMERJS': open(os.path.join(site, 'hammer.js'), encoding='utf-8').read() + '\n' + open(os.path.join(site, 'ink.js'), encoding='utf-8').read() + '\n' + open(os.path.join(site, 'sfrules.js'), encoding='utf-8').read(),
    'HELPERSJS': R('p1/00-helpers.js') + R('p1c/00-ck.js') + R('p1c/10-mcqfigs.js'),
    'PAPERJS': R('paper1-2024.js'),
    'PAPERSALL': F([f for f in G('p1/*.js') + G('p2/*.js') + G('p3/*.js') if '00-helpers' not in f]),
    'SECAJS': F(G('p1a/*.js') + G('p1b/*.js') + G('pads/*.js') + G('p3b/*.js')),
    'SAMPLEJS': R('sample.js') + '\n' + R('live.js'),
    'APPJS': R('app.js'),
}
for k, v in parts.items():
    assert '</script' not in v, k
    assert s.count('<script>' + k + '</script>') == 1, k
    s = s.replace('<script>' + k + '</script>', '<script>' + v + '</script>')
open(os.path.join(site, 'pastpapers.html'), 'w', encoding='utf-8').write(s)
print('pastpapers.html', len(s))
