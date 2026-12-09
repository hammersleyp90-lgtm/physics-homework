/* ================= Past Papers tab =================
   pastpapers.html (built from the pastpapers/ folder) holds the papers and runs in a frame on the Past Papers tab. This file
   gives the frame the student's saved attempts and stores every change against their login: one 'pp' row per student and
   paper, written only by hw_pp_save. Each change is also kept on the device straight away, so nothing is lost if the
   connection drops or the database has not had the Past Papers update yet; it is sent as soon as it can be. */
const PP = { frame: null, queue: new Set(), timer: null, busy: false };
const ppKey = () => 'hw-pp-' + ME.key;
const ppLocal = () => { try { return JSON.parse(localStorage.getItem(ppKey())) || {}; } catch (e) { return {}; } };
const ppStore = o => { try { localStorage.setItem(ppKey(), JSON.stringify(o)); } catch (e) {} };
const ppLater = ms => { clearTimeout(PP.timer); PP.timer = setTimeout(ppPush, ms); };

// the student's attempts: the database copy, with anything newer from this device laid over it (a cleared paper is kept as { gone: true })
function ppMine(){
  if (!ME) return {};
  const mine = (DB.pp = DB.pp || {})[ME.key] = DB.pp[ME.key] || {};
  if (inPreview()) return mine;
  const dev = ppLocal();
  for (const id in dev){ const d = dev[id]; if (!d || typeof d !== 'object') continue;
    if (!mine[id] || (d.upd || 0) > (mine[id].upd || 0)){ mine[id] = d; PP.queue.add(id); } }
  if (PP.queue.size) ppLater(1500);
  return mine;
}
// called by the frame (same site) ---------------------------------------------------------------
function ppInit(){
  const all = ppMine(), att = {};
  for (const id in all) if (!all[id].gone) att[id] = all[id];
  return { att: JSON.parse(JSON.stringify(att)), sample: inPreview() };
}
function ppSave(id, data){
  if (!ME || !SESSION || SESSION.kind !== 'student' || !/^p[123]-[a-z0-9]{1,12}$/.test(String(id))) return;
  const row = data && typeof data === 'object' ? Object.assign(JSON.parse(JSON.stringify(data)), { upd: Date.now() }) : { gone: true, upd: Date.now() };
  ((DB.pp = DB.pp || {})[ME.key] = DB.pp[ME.key] || {})[id] = row;
  if (inPreview()) return;                      // student view: stays in this tab
  const dev = ppLocal(); dev[id] = row; ppStore(dev);
  PP.queue.add(id); ppLater(1500);
}
function ppRevise(){ ppFlush(); window.scrollTo(0, 0); screenRevise(); }
// ask the frame for anything typed in the last moment (before leaving the tab)
function ppFlush(){ try { if (PP.frame && PP.frame.isConnected && PP.frame.contentWindow.ppSync) PP.frame.contentWindow.ppSync(); } catch (e) {} }

async function ppPush(keepalive){
  if (PP.busy || !PP.queue.size || !SESSION || SESSION.kind !== 'student' || SESSION.preview || !ME) return;
  PP.busy = true; const key = ME.key;
  try {
    for (const id of [...PP.queue]){
      const row = ((DB.pp || {})[key] || {})[id]; PP.queue.delete(id); if (!row) continue;
      try { await rpc('hw_pp_save', { p_token: SESSION.token, p_paper: id, p_data: row.gone ? null : row }, keepalive); }
      catch (e) { PP.queue.add(id); if (e.session){ PP.busy = false; return sessionLost(); } throw e; }
      // sent: the device copy of this paper is no longer needed unless it changed again meanwhile
      if (ME && ME.key === key){ const dev = ppLocal(); if (dev[id] && (dev[id].upd || 0) <= (row.upd || 0)){ delete dev[id]; ppStore(dev); } if (row.gone && DB.pp[key][id] === row) delete DB.pp[key][id]; }
    }
  } catch (e) { ppLater(30000); }               // quietly try again: the device copy is safe meanwhile
  PP.busy = false;
  if (PP.queue.size && !PP.timer) ppLater(30000);
}
window.addEventListener('pagehide', () => { ppFlush(); ppPush(true); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden'){ ppFlush(); ppPush(true); } });

// the tab itself: the frame fills the window below the top bar and scrolls inside, so its bottom bar stays in view
function ppFit(){ const f = PP.frame; if (f && f.isConnected) f.style.height = Math.max(420, window.innerHeight - f.getBoundingClientRect().top - window.scrollY) + 'px'; }
window.addEventListener('resize', ppFit);
function screenPastPapers(){
  stopExamWatch(); app.replaceChildren(); window.scrollTo(0, 0);
  PP.frame = h('iframe', { class: 'ppframe', title: 'Past Papers', src: 'pastpapers.html' });
  const f = PP.frame; f.addEventListener('load', () => { frameLoaded(f); ppFit(); });
  app.append(topbar(whoAmI(), null, 'papers'), frameLoading(f, 'past papers'), f);
  ppFit(); setTimeout(ppFit, 300);
}
