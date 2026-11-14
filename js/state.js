// =====================================================================
//   ДАННЫЕ
// =====================================================================
const KEY = "isa_makosh_v1";
const SNAP_KEY = "sync_snap_v1", SINCE_KEY = "sync_since_v1", INIT_KEY = "sync_init_v1";

function defaultState() {
  const trips = [];
  for (let i = 1; i <= 10; i++) {
    trips.push({ id: "t" + i, title: "Поездка " + i, place: "", when: "", notes: "", memories: [], photoCount: 0 });
  }
  return {
    dates: [], trips: trips, prefs: { our: [], isa: [], makosh: [] },
    letters: [], wishes: [], gifts: [], reasons: [], coupons: [],
    couponUsed: {}, seeded: [], settings: { bg: null }
  };
}

function isHer(v) { return v === "her" || v === "Макош" || v === HER; }

function migrate(st) {
  st.letters.forEach(l => { if (l.from === "Иса") l.from = "isa"; else if (isHer(l.from)) l.from = "her"; });
  st.gifts.forEach(g => { if (g.for === "Иса") g.for = "isa"; else if (isHer(g.for)) g.for = "her"; });
  st.dates.forEach(d => {
    if (d.id === "seed_bd_mak" && d.title === "День рождения Макош") d.title = "День рождения " + HER;
    if (d.id === "seed_anniv" && d.title === "Наша годовщина 💞") d.title = "Наша годовщина";
  });
}

function load() {
  const d = defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const st = Object.assign({}, d, s);
      delete st.songs;
      st.prefs = Object.assign(d.prefs, s.prefs || {});
      ["dates", "trips", "letters", "wishes", "gifts", "reasons", "coupons", "seeded"].forEach(k => {
        if (!Array.isArray(st[k])) st[k] = d[k];
      });
      if (!st.couponUsed || typeof st.couponUsed !== "object") st.couponUsed = {};
      if (!st.settings || typeof st.settings !== "object") st.settings = { bg: null };
      st.trips.forEach(t => { if (typeof t.photoCount !== "number") t.photoCount = 0; if (!t.memories) t.memories = []; });
      migrate(st);
      return st;
    }
  } catch (e) {}
  return d;
}

let state = load();
let pushTimer = null;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function save() {
  persist();
  if (SYNC_ON && localStorage.getItem(INIT_KEY)) { clearTimeout(pushTimer); pushTimer = setTimeout(syncNow, 400); }
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

// known: id записей, которые уже есть на сервере (чтобы не создавать дубли)
function applySeeds(known) {
  let changed = false;
  const tryAdd = (s, list) => {
    if (state.seeded.includes(s.id)) return;
    state.seeded.push(s.id); changed = true;
    if ((known && known.has(s.id)) || list.some(x => x.id === s.id)) return;
    list.push(Object.assign({}, s));
  };
  SEED_DATES.forEach(s => tryAdd(s, state.dates));
  SEED_LETTERS.forEach(s => tryAdd(s, state.letters));
  if (changed) save();
}
applySeeds(null);
