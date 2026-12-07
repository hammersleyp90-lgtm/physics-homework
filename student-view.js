/* Student view: lets a teacher see the site as a student would, using a made-up example student.
   It works on a private copy of the data in this browser tab only. Nothing is ever sent to the database:
   rpc() refuses every call while it is on, and sync() just marks changes as done. */
let PREVIEW = null;   // the teacher's own state while student view is on

// the class to show: the last class page the teacher opened, otherwise the first class with homework set
function pvClass(){
  const all = Object.values(DB.classes || {}).filter(c => !c.archived);
  const has = c => Object.keys(c.assigned || {}).length;
  return (PREVIEW_LAST && DB.classes[PREVIEW_LAST]) || all.find(has) || all[0] || null;
}
let PREVIEW_LAST = null;

async function previewStart(){
  if (!SESSION || SESSION.kind !== 'staff' || PREVIEW) return;
  clearTimeout(saveTimer); await sync();
  if (toastEl) return;   // the teacher's own changes haven't saved: stay put so nothing is lost
  const cls = pvClass();
  PREVIEW = { DB, SESSION, STAFF, BASE, LOADED_AT, cls: cls ? cls.id : null };
  const copy = JSON.parse(JSON.stringify(DB));
  const me = { key: 'example-student', login: '00000', name: 'Sam Example', pin: '0000', classIds: cls ? [cls.id] : [], work: {}, preview: true };
  copy.students = { [me.login]: me };
  copy.rev = {}; copy.er = {}; copy.era = {}; copy.staff = {}; copy.pp = {};
  DB = copy; ME = me; STAFF = null; HW = null;
  SESSION = { kind: 'student', token: null, preview: true };   // set directly, never saved to sessionStorage, so a refresh goes back to the teacher
  BASE = new Map(rowsFromDB()); LOADED_AT = Date.now();
  window.scrollTo(0, 0); screenStudentHome();
}
function previewEnd(){
  if (!PREVIEW) return;
  try { stopExamWatch(); } catch (e) {}
  const p = PREVIEW; PREVIEW = null;
  DB = p.DB; SESSION = p.SESSION; STAFF = p.STAFF; BASE = p.BASE; LOADED_AT = p.LOADED_AT; ME = null; HW = null;
  const pop = document.getElementById('ht-pop'); if (pop) pop.className = 'ht-pop';
  window.scrollTo(0, 0);
  const cls = p.cls && DB.classes[p.cls];
  cls && p.cls === PREVIEW_LAST ? screenClass(cls) : screenTeacher();
}
const inPreview = () => !!(SESSION && SESSION.preview);
