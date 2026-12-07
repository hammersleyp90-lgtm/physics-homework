/* Live-site glue for the Past Papers pages. Inside the Past Papers tab (a frame on the main site) attempts come from the
   student's login and every change is handed straight back to the main page, which saves it. Opened on its own,
   pastpapers.html keeps attempts on this device only. */
window.PP_LIVE = (() => {
  let host = null;
  try { if (window.parent !== window && typeof window.parent.ppSave === 'function' && typeof window.parent.ppInit === 'function') host = window.parent; } catch (e) {}
  const KEY = 'hw-pp-local', L = { framed: !!host, ready: false, sample: false };
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  L.save = (id, data) => {
    if (host) return host.ppSave(id, data);
    try { const o = local(); if (data) o[id] = data; else delete o[id]; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  };
  L.revise = () => { if (host) host.ppRevise(); };
  L.start = go => {
    document.documentElement.classList.toggle('framed', !!host);
    if (host){ const init = host.ppInit() || {}; L.sample = !!init.sample; L.ready = true; go(init.att || {}); }
    else { L.ready = true; go(local()); }
  };
  return L;
})();
