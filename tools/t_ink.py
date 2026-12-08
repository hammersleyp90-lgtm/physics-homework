"""Drawing pads: palm rejection and stroke handling on the homework pad and the Past Papers pad.
Real input through Chrome DevTools: touch points with a contact size, and a pen. Fake database only."""
import fake, math, json
from playwright.sync_api import sync_playwright
R = []; errs = []
def check(n, c, x=''): R.append((n, c)); print(('ok  ' if c else 'FAIL'), n, '' if c else str(x)[:400], flush=True)
U = fake.start(8798, '/home/claude/physics-homework')

class Input:
    def __init__(s, pg): s.pg = pg; s.cdp = pg.context.new_cdp_session(pg); s.touches = {}
    def _t(s, typ):
        s.cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [dict(x=v[0], y=v[1], id=k, radiusX=v[2], radiusY=v[2], force=.5) for k, v in s.touches.items()]})
    def tdown(s, i, x, y, r=6): s.touches[i] = (x, y, r); s._t('touchStart')
    def tmove(s, i, x, y, r=None): s.touches[i] = (x, y, r if r is not None else s.touches[i][2]); s._t('touchMove')
    def tup(s, i):
        x = s.touches.pop(i); s.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': [dict(x=v[0], y=v[1], id=k, radiusX=v[2], radiusY=v[2]) for k, v in s.touches.items()]})
    def tcancel(s): s.touches = {}; s.cdp.send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []})
    def pen(s, typ, x, y): s.cdp.send('Input.dispatchMouseEvent', {'type': typ, 'x': x, 'y': y, 'button': 'left', 'buttons': 0 if typ == 'mouseReleased' else 1, 'clickCount': 1, 'pointerType': 'pen', 'force': .5})
    def mouse(s, typ, x, y, btn='left'): s.cdp.send('Input.dispatchMouseEvent', {'type': typ, 'x': x, 'y': y, 'button': btn, 'buttons': 0 if typ == 'mouseReleased' else (1 if btn == 'left' else 2), 'clickCount': 1, 'pointerType': 'mouse'})
    def wait(s, ms): s.pg.wait_for_timeout(ms)

def harness(pg, kind):
    """Put one pad of the given kind on the page and return (box, getter of strokes in page px)."""
    if kind == 'hw':
        pg.evaluate("""() => { window.ST = { strokes: [], locked: false }; window.CH = 0; const o = makePad(ST, { onChange(){ CH++; } });
          const box = document.createElement('div'); box.id = 'H'; box.style.cssText = 'position:fixed;left:20px;top:20px;width:' + Math.min(600, innerWidth - 40) + 'px;z-index:9999;background:#fff';
          box.append(o.toolbar, o.pad); document.body.append(box); }""")
        pg.wait_for_timeout(200)
        sel = '#H canvas'
        get = """() => { const r = document.querySelector('#H canvas').getBoundingClientRect(), k = r.width / 800;
          return ST.strokes.map(s => s.t ? { t: s.t, c: s.c, p: [[r.left + s.x * k, r.top + s.y * k]] } : { c: s.c, p: s.p.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(r.top + v * k) : a.push([r.left + v * k]), a), []) }); }"""
    else:
        pg.evaluate("""() => { PAPER = READY['1|June 2023']; CUR = { answers: {}, marks: {}, green: {}, pads: {} }; const x = PAPER.questions[1].parts[0];
          const box = document.createElement('div'); box.id = 'H'; box.style.cssText = 'position:fixed;left:20px;top:20px;width:' + Math.min(600, innerWidth - 40) + 'px;z-index:9999;background:#fff';
          box.append(pad(x)); document.body.append(box); window.PID = x.id; }""")
        pg.wait_for_timeout(200)
        sel = '#H svg.padsvg'
        get = """() => { const s = document.querySelector('#H svg.padsvg'), r = s.getBoundingClientRect();
          return CUR.pads[PID].map(st => ({ p: st.map(q => [r.left + q[0] * r.width / s._w, r.top + q[1] * r.height / s._h]) })); }"""
    return sel, (lambda: pg.evaluate(get))

def dist_to_seg(p, a, b):
    ax, ay = a; bx, by = b; px, py = p; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L)); return math.hypot(px - ax - t * dx, py - ay - t * dy)
def line(a, b, n): return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def page(kind, mobile):
        c = b.new_context(viewport={'width': 820 if mobile else 1200, 'height': 1000}, has_touch=mobile, is_mobile=mobile, device_scale_factor=2 if mobile else 1)
        fake.attach(c); pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(kind + ' ' + str(e)))
        if kind == 'hw': pg.goto(U); pg.wait_for_selector('#nm')
        else: pg.goto(U + 'pastpapers.html'); pg.wait_for_selector('.paper')
        sel, get = harness(pg, kind)
        return c, pg, Input(pg), sel, get
    def area(pg, sel):
        r = pg.locator(sel).bounding_box(); return r
    def tap_to_draw(I, pg, kind):
        t = pg.locator('#H .tap, #H .padtap'); bb = t.bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        I.tdown(9, cx, cy); I.tup(9); I.wait(150)
        return t.is_hidden()

    for kind in ('hw', 'pp'):
        K = 'homework' if kind == 'hw' else 'past papers'
        # ---------- tablet: pen + palm ----------
        c, pg, I, sel, get = page(kind, True)
        check(f'{K} tablet: needs "Tap to draw" first', pg.locator('#H .tap, #H .padtap').is_visible())
        # a finger before tapping does not draw (page can scroll)
        r = area(pg, sel); X, Y, W, H = r['x'], r['y'], r['width'], r['height']
        I.tdown(1, X + 50, Y + 50); I.tmove(1, X + 80, Y + 90); I.tup(1); I.wait(100)
        check(f'{K} tablet: overlay stops drawing until switched on', len(get()) == 0, get())
        check(f'{K} tablet: tap switches drawing on', tap_to_draw(I, pg, kind))
        r = area(pg, sel); X, Y, W, H = r['x'], r['y'], r['width'], r['height']
        # 1) palm (large contact) resting on the pad bottom-right while the pen writes, both moving, interleaved
        pa, pb = (X + .15 * W, Y + .3 * H), (X + .55 * W, Y + .35 * H); path = line(pa, pb, 20)
        I.tdown(1, X + .8 * W, Y + .85 * H, r=30)
        I.pen('mousePressed', *path[0])
        for i, q in enumerate(path[1:]):
            I.pen('mouseMoved', *q)
            if i < 12: I.tmove(1, X + .8 * W + i * 3, Y + .85 * H - i)
            elif i == 12: I.tup(1)          # palm lifts mid-stroke: the pen stroke carries on
        I.pen('mouseReleased', *path[-1]); I.wait(150)
        S = get(); worst = max((dist_to_seg(q, pa, pb) for s in S for q in s['p']), default=0)
        check(f'{K} tablet: palm resting while writing → only the pen line', len(S) == 1 and worst < 3 and len(S[0]['p']) >= 15, (len(S), worst))
        # 2) side of the hand (fingertip-sized) lands first and drags, then the pen comes down
        I.tdown(2, X + .7 * W, Y + .7 * H, r=8)
        for i in range(6): I.tmove(2, X + .7 * W - i * 6, Y + .7 * H - i * 4); I.wait(15)
        qa, qb = (X + .2 * W, Y + .6 * H), (X + .45 * W, Y + .55 * H); path = line(qa, qb, 12)
        I.pen('mousePressed', *path[0])
        for i, q in enumerate(path[1:]): I.pen('mouseMoved', *q); I.tmove(2, X + .66 * W + i * 5, Y + .66 * H + i * 2)
        I.pen('mouseReleased', *path[-1]); I.tup(2); I.wait(150)
        S = get(); worst = max((dist_to_seg(q, qa, qb) for s in S[1:] for q in s['p']), default=99)
        check(f'{K} tablet: hand landing before the pen → its mark removed, pen line kept', len(S) == 2 and worst < 3, (len(S), worst))
        # 3) knuckle/palm touches the page between words (pen used a moment ago) → ignored
        I.tdown(3, X + .5 * W, Y + .8 * H, r=7); I.tmove(3, X + .6 * W, Y + .85 * H); I.tmove(3, X + .7 * W, Y + .8 * H); I.tup(3); I.wait(100)
        check(f'{K} tablet: touch while a pen is in use → ignored', len(get()) == 2, len(get()))
        # 4) a quick hand tap just before the pen → removed (simulate a fresh session so the touch is allowed to draw)
        pg.evaluate("sessionStorage.removeItem('ink-pen')")
        c.close()
        c, pg, I, sel, get = page(kind, True); tap_to_draw(I, pg, kind); r = area(pg, sel); X, Y, W, H = r['x'], r['y'], r['width'], r['height']
        I.tdown(4, X + .6 * W, Y + .6 * H, r=8); I.tmove(4, X + .62 * W, Y + .61 * H); I.tup(4); I.wait(120)
        n_touch = len(get())
        I.pen('mousePressed', X + .1 * W, Y + .2 * H); I.pen('mouseMoved', X + .2 * W, Y + .25 * H); I.pen('mouseReleased', X + .3 * W, Y + .25 * H); I.wait(100)
        S = get()
        check(f'{K} tablet: brief hand mark just before the pen → removed', n_touch == 1 and len(S) == 1 and all(q[0] < X + .35 * W for q in S[0]['p']), (n_touch, S))
        c.close()
        # ---------- phone: finger only ----------
        c, pg, I, sel, get = page(kind, True); tap_to_draw(I, pg, kind); r = area(pg, sel); X, Y, W, H = r['x'], r['y'], r['width'], r['height']
        fa, fb = (X + .1 * W, Y + .5 * H), (X + .4 * W, Y + .4 * H)
        for i, q in enumerate(line(fa, fb, 10)): (I.tdown if i == 0 else I.tmove)(1, *q)
        I.tup(1); I.wait(100)
        check(f'{K} phone: finger draws when no pen has been used', len(get()) == 1 and len(get()[0]['p']) >= 8, get())
        # a second finger lands part-way through a long stroke: stroke kept, no line to the second finger
        ga, gb = (X + .1 * W, Y + .8 * H), (X + .3 * W, Y + .8 * H)
        I.tdown(1, *ga); I.wait(300)
        for q in line(ga, gb, 8)[1:]: I.tmove(1, *q)
        I.tdown(2, X + .9 * W, Y + .2 * H)
        for i in range(5): I.tmove(1, gb[0] + i * 10, gb[1]); I.tmove(2, X + .9 * W - i * 10, Y + .2 * H + i * 10)
        I.tup(2); I.tup(1); I.wait(100)
        S = get(); worst = max((dist_to_seg(q, ga, gb) for q in S[-1]['p']), default=99) if len(S) == 2 else 99
        check(f'{K} phone: second finger mid-stroke → stroke kept, nothing joined to it', len(S) == 2 and worst < 3, (len(S), worst))
        # hand landing: two touches within a moment → nothing drawn
        I.tdown(1, X + .5 * W, Y + .5 * H); I.tmove(1, X + .52 * W, Y + .5 * H); I.tdown(2, X + .7 * W, Y + .6 * H)
        for i in range(6): I.tmove(1, X + .52 * W + i * 8, Y + .5 * H); I.tmove(2, X + .7 * W - i * 8, Y + .6 * H)
        I.tup(1); I.tup(2); I.wait(100)
        check(f'{K} phone: two touches landing together → nothing drawn', len(get()) == 2, len(get()))
        # side of the hand on its own (big contact) → nothing
        I.tdown(3, X + .3 * W, Y + .3 * H, r=34); I.tmove(3, X + .5 * W, Y + .4 * H); I.tup(3); I.wait(100)
        check(f'{K} phone: side of a hand (large contact) → nothing drawn', len(get()) == 2, len(get()))
        # contact grows into a palm mid-stroke → removed
        I.tdown(3, X + .3 * W, Y + .3 * H, r=6); I.tmove(3, X + .35 * W, Y + .32 * H); I.tmove(3, X + .4 * W, Y + .34 * H, r=34); I.tmove(3, X + .5 * W, Y + .4 * H); I.tup(3); I.wait(100)
        check(f'{K} phone: touch that spreads into a palm → removed', len(get()) == 2, len(get()))
        # browser cancels the touch → stroke removed
        I.tdown(4, X + .6 * W, Y + .3 * H); I.tmove(4, X + .7 * W, Y + .35 * H); I.tcancel(); I.wait(100)
        check(f'{K} phone: cancelled touch → stroke removed', len(get()) == 2, len(get()))
        # still draws normally afterwards
        I.tdown(5, X + .6 * W, Y + .7 * H); I.tmove(5, X + .7 * W, Y + .75 * H); I.tmove(5, X + .8 * W, Y + .7 * H); I.tup(5); I.wait(100)
        check(f'{K} phone: finger draws again after all that', len(get()) == 3, len(get()))
        if kind == 'hw': check(f'{K} phone: work saved after each kept stroke', pg.evaluate('CH') >= 3, pg.evaluate('CH'))
        # Done drawing → page scrolls again (overlay back)
        pg.locator('#H button:has-text("Done drawing")').click(); I.wait(100)
        check(f'{K} phone: "Done drawing" puts the overlay back', pg.locator('#H .tap, #H .padtap').is_visible())
        check(f'{K} phone: no sideways scroll', pg.evaluate("document.documentElement.scrollWidth - innerWidth") <= 0)
        pg.screenshot(path=f'/tmp/ink_{kind}_phone.png', clip={'x': 0, 'y': 0, 'width': 820, 'height': 520})
        c.close()
        # ---------- desktop: mouse ----------
        c, pg, I, sel, get = page(kind, False); r = area(pg, sel); X, Y, W, H = r['x'], r['y'], r['width'], r['height']
        check(f'{K} desktop: no overlay', pg.locator('#H .tap, #H .padtap').count() == 0 or pg.locator('#H .tap, #H .padtap').is_hidden())
        I.mouse('mousePressed', X + 40, Y + 40); I.mouse('mouseMoved', X + 120, Y + 70); I.mouse('mouseMoved', X + 200, Y + 60); I.mouse('mouseReleased', X + 200, Y + 60); I.wait(80)
        check(f'{K} desktop: mouse draws', len(get()) == 1 and len(get()[0]['p']) >= 3, get())
        I.mouse('mousePressed', X + 40, Y + 140, 'right'); I.mouse('mouseMoved', X + 120, Y + 170, 'right'); I.mouse('mouseReleased', X + 120, Y + 170, 'right'); I.wait(80)
        check(f'{K} desktop: right button does not draw', len(get()) == 1, len(get()))
        # drag off the pad and back: one stroke, keeps following the mouse
        I.mouse('mousePressed', X + 40, Y + 100); I.mouse('mouseMoved', X + 40, Y - 60); I.mouse('mouseMoved', X + 90, Y + 110); I.mouse('mouseReleased', X + 90, Y + 110); I.wait(80)
        check(f'{K} desktop: dragging off the edge and back stays one stroke', len(get()) == 2, len(get()))
        # a single click leaves a dot
        I.mouse('mousePressed', X + 300, Y + 100); I.mouse('mouseReleased', X + 300, Y + 100); I.wait(80)
        check(f'{K} desktop: a click leaves a dot', len(get()) == 3, len(get()))
        if kind == 'pp':
            pg.click('#H button:has-text("Clear")'); check('past papers: Clear asks first', len(get()) == 3 and 'Clear all?' in pg.inner_text('#H'))
            pg.click('#H button:has-text("Clear all?")'); check('past papers: second press clears', len(get()) == 0)
            pg.click('#H button:has-text("Undo")'); check('past papers: undo on an empty pad is harmless', len(get()) == 0)
        else:
            # tick and cross go down where the pen lifts, and a palm with the tick tool does nothing
            pg.evaluate("ST.locked = true; document.getElementById('H').remove()")
            pg.evaluate("""() => { const o = makePad(ST, { onChange(){ CH++; } }); const box = document.createElement('div'); box.id = 'H'; box.style.cssText = 'position:fixed;left:20px;top:20px;width:600px;z-index:9999;background:#fff'; box.append(o.toolbar, o.pad); document.body.append(box); }""")
            pg.wait_for_timeout(150); pg.click('#H button:has-text("Tick")'); r = area(pg, sel); X, Y = r['x'], r['y']
            I.mouse('mousePressed', X + 400, Y + 50); I.mouse('mouseReleased', X + 400, Y + 50); I.wait(80)
            check('homework: tick placed', sum(1 for s in get() if s.get('t') == 'tick') == 1)
            pg.click('#H button:has-text("Eraser")')
            I.mouse('mousePressed', X + 400, Y + 50); I.mouse('mouseReleased', X + 400, Y + 50); I.wait(80)
            check('homework: eraser removes green marks only', sum(1 for s in get() if s.get('t') == 'tick') == 0 and len(get()) == 3, get())
        pg.screenshot(path=f'/tmp/ink_{kind}_desk.png', clip={'x': 0, 'y': 0, 'width': 700, 'height': 420})
        c.close()
    # homework pad in a tablet with the tick tool: a palm never places a tick
    c, pg, I, sel, get = page('hw', True)
    pg.evaluate("ST.locked = true; document.getElementById('H').remove()")
    pg.evaluate("""() => { const o = makePad(ST, { onChange(){ CH++; } }); const box = document.createElement('div'); box.id = 'H'; box.style.cssText = 'position:fixed;left:20px;top:20px;width:600px;z-index:9999;background:#fff'; box.append(o.toolbar, o.pad); document.body.append(box); }""")
    pg.wait_for_timeout(150); tap_to_draw(I, pg, 'hw'); pg.locator('#H button:has-text("Tick")').tap(); r = area(pg, sel); X, Y, W, H = r['x'], r['y'], r['width'], r['height']
    I.tdown(1, X + .8 * W, Y + .8 * H, r=30); I.pen('mousePressed', X + .3 * W, Y + .3 * H); I.pen('mouseReleased', X + .3 * W, Y + .3 * H); I.tup(1); I.wait(100)
    S = get(); check('homework tablet: tick with a palm down → one tick, at the pen', len(S) == 1 and abs(S[0]['p'][0][0] - (X + .3 * W)) < 3, S)
    I.tdown(2, X + .5 * W, Y + .5 * H, r=8); I.tup(2); I.wait(80)
    check('homework tablet: palm tap with tick tool → no tick', len(get()) == 1, get())
    c.close()
    b.close()
bad = [n for n, c in R if not c]
print('PASSED', len(R) - len(bad), 'FAILED', len(bad), bad, 'ERRORS', errs[:5])
