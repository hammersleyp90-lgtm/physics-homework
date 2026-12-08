/* ================= ink: pen, finger and mouse input for every drawing pad =================
   Used by the homework scribble pads (index.html) and the Past Papers scribble pads (pastpapers.html).

   The pad says what a stroke does (start / move / end / cancel); this file decides which contacts are allowed
   to draw. The rules, so that a hand resting on the screen never draws:
   - Only one contact draws at a time, and each stroke only ever follows the contact that started it. Points from
     any other contact are never added to it, so two contacts can never be joined by a line.
   - A pen always wins. If a finger or palm is part-way through a stroke when a pen touches down, that stroke is
     removed; so is a short touch that ended just before the pen came down (the side of the hand landing first).
   - Once a pen has been used, touches do not draw for the next few minutes, so a palm or knuckle resting on the
     page while writing is ignored. Drawing with a finger works again after that, for students without a pen.
   - A contact larger than a fingertip (the side of a hand) never draws, and is removed if it grows mid-stroke.
   - A second finger or palm landing during a finger stroke stops drawing until every touch has lifted. The stroke
     is kept if it was already under way, and removed if it had only just started (a hand landing).
   - If the browser cancels a contact (it decided it was a palm or a gesture), its stroke is removed.
   - Only the main mouse button draws. */
const InkInput = (() => {
  const PEN_HOLD = 3 * 60 * 1000;   // touches stay off for this long after the pen was last used
  const PALM = 36;                  // contact width or height (CSS px) above this is not a fingertip
  const YOUNG = 220;                // ms: a finger stroke this new when a second touch lands is treated as a hand landing
  const LATE = 700;                 // ms: a touch stroke that ended this soon before a pen touches down is removed
  let penAt = 0;
  try { penAt = +sessionStorage.getItem('ink-pen') || 0; } catch (e) {}
  const penUsed = () => { penAt = Date.now(); try { sessionStorage.setItem('ink-pen', String(penAt)); } catch (e) {} };
  const penRecent = () => Date.now() - penAt < PEN_HOLD;
  const big = e => e.pointerType === 'touch' && ((e.width || 0) > PALM || (e.height || 0) > PALM);
  const points = e => { let l = []; try { l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; } catch (x) {} return l && l.length ? l : [e]; };

  // el: the element drawn on. pad: { enabled() → bool, start(e), move(e), end() → undo function or nothing, cancel() }
  function attach(el, pad){
    let active = null;                // the one contact that is drawing: { id, type, t0 }
    const down = new Map();           // every contact currently on this pad → its pointerType
    let blocked = false;              // touches ignored until all of them have lifted
    let recent = null;                // { at, undo } for the last touch stroke that ended normally

    const cancel = () => { if (active){ active = null; pad.cancel(); } };
    const begin = e => { active = { id: e.pointerId, type: e.pointerType, t0: performance.now() }; pad.start(e); };
    const touchesDown = () => { let n = 0; down.forEach(t => { if (t === 'touch') n++; }); return n; };

    el.addEventListener('pointerdown', e => {
      if (!pad.enabled()) return;
      e.preventDefault();
      down.set(e.pointerId, e.pointerType);
      try { el.setPointerCapture(e.pointerId); } catch (x) {}       // its lift is seen here even if it slides off the pad
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType === 'pen'){
        penUsed();
        if (active && active.type !== 'pen') cancel();                // a hand got there first
        if (recent && performance.now() - recent.at < LATE){ const u = recent.undo; recent = null; if (u) u(); }
        if (!active) begin(e);
        return;
      }
      if (e.pointerType === 'touch'){
        if (touchesDown() > 1){                                       // a second touch: a hand landing, or a pinch
          blocked = true;
          if (active && active.type === 'touch'){
            if (performance.now() - active.t0 < YOUNG) cancel();
            else { active = null; pad.end(); recent = null; }
          }
          return;
        }
        if (blocked || penRecent() || big(e)) return;
      }
      if (!active) begin(e);
    }, { passive: false });

    el.addEventListener('pointermove', e => {
      if (!active || e.pointerId !== active.id) return;               // only the contact that started the stroke moves it
      if (active.type === 'pen') penUsed();
      if (big(e)) return cancel();
      e.preventDefault();
      points(e).forEach(p => pad.move(p));
    }, { passive: false });

    const lift = (e, cancelled) => {
      down.delete(e.pointerId);
      if (!touchesDown()) blocked = false;
      if (!active || e.pointerId !== active.id) return;
      if (cancelled) return cancel();
      const type = active.type; active = null;
      const undo = pad.end();
      recent = type === 'touch' ? { at: performance.now(), undo } : null;
    };
    el.addEventListener('pointerup', e => lift(e, false));
    el.addEventListener('pointercancel', e => lift(e, true));
    el.addEventListener('lostpointercapture', e => { if (down.has(e.pointerId)) lift(e, false); });
    // older iPad browsers can still scroll the page from an Apple Pencil even though the pad says not to
    el.addEventListener('touchmove', e => { if (pad.enabled() && e.cancelable) e.preventDefault(); }, { passive: false });
    return { busy: () => !!active };
  }
  return { attach };
})();
