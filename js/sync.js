// =====================================================================
//   СИНХРОНИЗАЦИЯ С СЕРВЕРОМ
// =====================================================================
let lastKnownIds = null;
let lastSyncError = "";
let syncState = "busy";

// Одинаковая строка для одинаковых данных (порядок ключей не важен)
function stable(v) {
  if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
  if (v && typeof v === "object") {
    return "{" + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}";
  }
  return JSON.stringify(v);
}

function getSnap() { try { return JSON.parse(localStorage.getItem(SNAP_KEY) || "{}"); } catch (e) { return {}; } }
function setSnap(s) { try { localStorage.setItem(SNAP_KEY, JSON.stringify(s)); } catch (e) {} }

async function apiFetch(path, opts) {
  opts = opts || {};
  const headers = Object.assign({ "X-Init-Data": tg.initData }, opts.headers || {});
  const res = await fetch(API_BASE + path, Object.assign({}, opts, { headers: headers }));
  if (!res.ok) throw new Error(String(res.status));
  return res;
}

// Превращаем все данные в плоский список записей: ключ "раздел:id"
function flatten() {
  const f = {};
  const put = (col, o) => {
    const d = Object.assign({}, o);
    delete d.photoCount;
    if (col === "trips") delete d.memories;
    f[col + ":" + o.id] = { col: col, id: o.id, data: d };
  };
  state.dates.forEach(o => put("dates", o));
  state.trips.forEach(t => {
    put("trips", t);
    (t.memories || []).forEach(m => {
      f["memories:" + m.id] = { col: "memories", id: m.id, data: { id: m.id, tripId: t.id, text: m.text } };
    });
  });
  ["our", "isa", "makosh"].forEach(k => (state.prefs[k] || []).forEach(o => put("prefs_" + k, o)));
  state.reasons.forEach(o => put("reasons", o));
  state.coupons.forEach(o => put("coupons", o));
  state.letters.forEach(o => put("letters", o));
  state.wishes.forEach(o => put("wishes", o));
  Object.keys(state.couponUsed).forEach(cid => {
    f["couponUsed:cu_" + cid] = { col: "couponUsed", id: "cu_" + cid, data: { cid: cid, on: state.couponUsed[cid] } };
  });
  if (state.settings && state.settings.bg) {
    f["settings:bg"] = { col: "settings", id: "bg", data: state.settings.bg };
  }
  return f;
}

function listFor(col) {
  if (col.indexOf("prefs_") === 0) return state.prefs[col.slice(6)] || null;
  return { dates: state.dates, trips: state.trips, reasons: state.reasons, coupons: state.coupons,
           letters: state.letters, wishes: state.wishes }[col] || null;
}

// Обновляем объект «на месте», чтобы открытые окна не потеряли ссылку на запись
function assignInPlace(target, src) {
  Object.keys(target).forEach(k => delete target[k]);
  Object.assign(target, src);
}

// Применяем запись, пришедшую с сервера
function applyRemote(it) {
  const d = it.data || {};
  if (it.col === "settings") {
    if (it.id !== "bg") return;
    state.settings.bg = it.deleted ? null : d;
    return;
  }
  if (it.col === "couponUsed") {
    if (it.deleted) delete state.couponUsed[d.cid]; else state.couponUsed[d.cid] = d.on;
    return;
  }
  if (it.col === "memories") {
    const trip = state.trips.find(t => t.id === d.tripId);
    if (!trip) return;
    const i = trip.memories.findIndex(m => m.id === it.id);
    if (it.deleted) { if (i >= 0) trip.memories.splice(i, 1); }
    else if (i >= 0) trip.memories[i].text = d.text;
    else trip.memories.push({ id: it.id, text: d.text });
    return;
  }
  const list = listFor(it.col);
  if (!list) return;
  const i = list.findIndex(x => x.id === it.id);
  if (it.deleted) { if (i >= 0) list.splice(i, 1); return; }
  const obj = Object.assign({}, d);
  if (it.col === "trips") obj.memories = i >= 0 ? list[i].memories : [];
  if (it.col === "trips" || it.col === "wishes") obj.photoCount = (i >= 0 && list[i].photoCount) || 0;
  if (i >= 0) assignInPlace(list[i], obj); else list.push(obj);
}

function labelFor(rec) {
  const d = rec.data || {};
  switch (rec.col) {
    case "dates": case "trips": case "coupons": return d.title || "";
    case "wishes": return d.text || "";
    case "memories": { const t = state.trips.find(x => x.id === d.tripId); return t ? t.title : ""; }
    case "couponUsed": { const c = COUPONS.concat(state.coupons).find(x => x.id === d.cid); return c ? c.title : ""; }
    default: return String(d.text || d.title || "").slice(0, 80);
  }
}

async function pull(initial) {
  const since = initial ? 0 : Number(localStorage.getItem(SINCE_KEY) || 0);
  const res = await (await apiFetch("/api/sync?since=" + since)).json();
  const snap = getSnap();
  const flat = flatten();
  const known = new Set();
  let changed = false;
  // сначала всё, кроме воспоминаний, чтобы поездки уже существовали
  const items = res.items.filter(i => i.col !== "memories").concat(res.items.filter(i => i.col === "memories"));
  items.forEach(it => {
    known.add(it.id);
    const key = it.col + ":" + it.id;
    const mine = flat[key];
    // есть мои неотправленные правки: не затираем их
    const pending = !initial && mine && snap[key] !== stable(mine.data);
    if (pending) return;
    if (it.deleted) {
      if (mine) changed = true;
      applyRemote(it);
      delete snap[key];
      return;
    }
    const s = stable(it.data);
    if (snap[key] === s && !initial) return;
    applyRemote(it);
    snap[key] = s;
    changed = true;
  });
  setSnap(snap);
  try { localStorage.setItem(SINCE_KEY, String(Math.max(0, res.now - 2000))); } catch (e) {}
  lastKnownIds = known;
  if (changed) { persist(); afterRemoteChange(); }
}

function afterRemoteChange() {
  const cur = stack[stack.length - 1];
  if (cur.name !== "gifts") render();
  if (stable(state.settings.bg || null) !== lastBgKey) applyBackground();
}

async function pushDiff(silent) {
  const flat = flatten(), snap = getSnap();
  const ops = [];
  Object.keys(flat).forEach(key => {
    const rec = flat[key];
    if (snap[key] !== stable(rec.data)) ops.push({ op: "put", col: rec.col, id: rec.id, data: rec.data, label: labelFor(rec) });
  });
  Object.keys(snap).forEach(key => {
    if (!(key in flat)) { const i = key.indexOf(":"); ops.push({ op: "del", col: key.slice(0, i), id: key.slice(i + 1) }); }
  });
  for (let i = 0; i < ops.length; i += 25) {
    const chunk = ops.slice(i, i + 25);
    await apiFetch("/api/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ops: chunk, silent: !!silent })
    });
    const sn = getSnap();
    chunk.forEach(o => {
      const key = o.col + ":" + o.id;
      if (o.op === "put") sn[key] = stable(o.data); else delete sn[key];
    });
    setSnap(sn);
  }
}

async function uploadPhoto(ownerId, id, full, thumb, ts) {
  await apiFetch("/api/photo?owner=" + encodeURIComponent(ownerId) + "&id=" + encodeURIComponent(id) +
    "&ts=" + ts + "&tl=" + thumb.size, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: new Blob([thumb, full])
  });
}

// Фото, добавленные раньше на этом устройстве, переносим на сервер
async function migrateLocalPhotos() {
  if (localStorage.getItem("photos_migrated_v1")) return;
  let all = [];
  try { all = await tx("readonly", s => s.getAll()); } catch (e) { all = []; }
  for (const p of all) {
    try {
      const thumb = await resizeImage(p.blob, 360, 0.75);
      await uploadPhoto(p.tripId, p.id, p.blob, thumb, p.ts || Date.now());
      await delPhoto(p.id);
    } catch (e) { return; }
  }
  try { localStorage.setItem("photos_migrated_v1", "1"); } catch (e) {}
}

async function initialSync() {
  await pull(true);
  applySeeds(lastKnownIds);
  await migrateLocalPhotos();
  await pushDiff(true);
  localStorage.setItem(INIT_KEY, "1");
  afterRemoteChange();
}

let syncing = false, again = false;
async function syncNow() {
  if (!SYNC_ON) return;
  if (syncing) { again = true; return; }
  syncing = true;
  setSyncUI("busy");
  try {
    if (!localStorage.getItem(INIT_KEY)) { await initialSync(); refreshPhotoCounts(true); }
    else { await pull(false); await pushDiff(false); }
    lastSyncError = "";
    setSyncUI("ok");
    const pn = stack[stack.length - 1].name;
    if (pn === "home" || pn === "trips" || pn === "wishes") refreshPhotoCounts();
    if (role === "isa" && partnerLinked !== true) fetchRole();
  } catch (e) {
    const code = String(e && e.message || "");
    lastSyncError = code;
    setSyncUI(code === "401" || code === "403" ? "denied" : "err");
  } finally {
    syncing = false;
    if (again) { again = false; setTimeout(syncNow, 300); }
  }
}

const SYNC_LABELS = {
  ok: ["#4fa774", "синхронизировано"], busy: ["#d9a23a", "синхронизация…"],
  err: ["#d4574f", "нет связи"], denied: ["#d4574f", "нет доступа"]
};
function setSyncUI(kind) {
  const was = syncState;
  syncState = kind;
  updateSyncEl();
  // Если выяснилось, что доступа нет, перерисуем главную, чтобы показать подсказку
  if (kind === "denied" && was !== "denied" && stack[stack.length - 1].name === "home") render();
}
function updateSyncEl() {
  const el = document.getElementById("syncdot");
  if (!el) return;
  const m = SYNC_LABELS[syncState];
  el.innerHTML = "";
  el.append(h("span", { class: "sd", style: "background:" + m[0] }), m[1]);
}
function onSyncClick() {
  if (syncState === "denied") toast("Нет доступа. Открой дневник по ссылке-приглашению от Исы", 4000);
  else if (syncState === "err") toast("Нет связи с сервером" + (lastSyncError ? " (" + lastSyncError + ")" : ""), 3000);
  else toast("Всё синхронизировано", 1500);
  syncNow();
}

// Кто я (Иса или второй человек) и подключена ли она. Для Исы сервер ещё даёт ссылку-приглашение
let partnerLinked = null, inviteLink = "";
async function fetchRole() {
  try {
    const r = await (await apiFetch("/api/me")).json();
    let changed = false;
    if (r.key && r.key !== role) {
      role = r.key;
      try { localStorage.setItem("role_v1", role); } catch (e) {}
      changed = true;
    }
    const linked = !!r.linked, link = r.invite || "";
    if (linked !== partnerLinked || link !== inviteLink) { partnerLinked = linked; inviteLink = link; changed = true; }
    if (changed && stack[stack.length - 1].name === "home") render();
  } catch (e) {}
}

function shareInvite() {
  const u = "https://t.me/share/url?url=" + encodeURIComponent(inviteLink) + "&text=" + encodeURIComponent("Это для тебя");
  try { tg.openTelegramLink(u); } catch (e) { openLink(u); }
}
function copyInvite() {
  const ok = () => toast("Ссылка скопирована", 1600);
  const fail = () => toast("Не удалось скопировать, нажми «Отправить ей»", 2600);
  try { navigator.clipboard.writeText(inviteLink).then(ok, fail); } catch (e) { fail(); }
}

// Количество фото в карточках обновляем отдельным лёгким запросом
let lastCountFetch = 0;
async function refreshPhotoCounts(force) {
  if (!REMOTE) return;
  if (!force && Date.now() - lastCountFetch < 20000) return;
  lastCountFetch = Date.now();
  try {
    const r = await (await apiFetch("/api/photocounts")).json();
    const counts = r.counts || {};
    let changed = false;
    state.trips.concat(state.wishes).forEach(o => {
      const c = counts[o.id] || 0;
      if ((o.photoCount || 0) !== c) { o.photoCount = c; changed = true; }
    });
    if (changed) {
      persist();
      const n = stack[stack.length - 1].name;
      if (n === "home" || n === "trips" || n === "wishes") render();
    }
  } catch (e) {}
}

function startSync() {
  if (!SYNC_ON) return;
  fetchRole();
  syncNow();
  setInterval(() => { if (!document.hidden) syncNow(); }, 12000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) syncNow(); });
}
