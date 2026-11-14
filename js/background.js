// =====================================================================
//   ФОН
// =====================================================================
let bgUrl = null;
let homeTop = BG_PRESETS[0].top;
let lastBgKey = null;
let role = SYNC_ON ? (function () { try { return localStorage.getItem("role_v1") || ""; } catch (e) { return ""; } })() : "isa";

// Менять фон может только Иса (на сервере это тоже проверяется)
function canEditBg() { return !REMOTE || role === "isa"; }

async function applyBackground() {
  const el = document.getElementById("bg");
  const b = state.settings && state.settings.bg;
  lastBgKey = stable(b || null);
  if (bgUrl) { URL.revokeObjectURL(bgUrl); bgUrl = null; }
  let top = BG_PRESETS[0].top;
  let usePreset = true;
  if (b && b.type === "photo" && b.id) {
    try {
      const u = await photoApi.url(b.id, "full");
      if (lastBgKey !== stable((state.settings && state.settings.bg) || null)) { URL.revokeObjectURL(u); return; }
      bgUrl = u;
      el.style.background = "";
      el.style.backgroundImage = 'url("' + u + '")';
      el.classList.add("has-photo");
      top = "#0e1013";
      usePreset = false;
    } catch (e) { /* не удалось загрузить: покажем обычный фон */ }
  }
  if (usePreset) {
    const p = BG_PRESETS.find(x => b && x.id === b.id) || BG_PRESETS[0];
    el.classList.remove("has-photo");
    el.style.backgroundImage = "";
    el.style.background = p.css;
    top = p.top;
  }
  homeTop = top;
  syncChrome();
}

// Цвет шапки Telegram: на главной по фону, на внутренних экранах светлый
function syncChrome() {
  const inner = stack.length > 1;
  document.body.classList.toggle("inner", inner);
  const c = inner ? "#dcebd0" : homeTop;
  try { tg.setHeaderColor(c); tg.setBackgroundColor(c); } catch (e) {}
  document.documentElement.style.background = c;
}

function setBg(v) {
  state.settings.bg = v;
  save();
  applyBackground();
}

function openBgSheet() {
  const cur = state.settings.bg;
  const body = h("div", {});
  body.append(h("h3", {}, "Оформление"));
  body.append(h("div", { class: "sub", style: "margin:4px 0 14px" },
    REMOTE ? "Фон увидят и у тебя, и у " + HER + ". Менять его можешь только ты." : "Фон на этом устройстве."));

  const overlay = h("div", { class: "overlay" }, h("div", { class: "sheet" }, body));
  const close = () => overlay.remove();
  const reopen = () => { close(); openBgSheet(); };
  overlay.onclick = e => { if (e.target === overlay) close(); };

  body.append(h("label", {}, "Цвет"));
  const sw = h("div", { class: "swatches" });
  BG_PRESETS.forEach(p => {
    const selected = (!cur && p.id === BG_PRESETS[0].id) || (cur && cur.type === "preset" && cur.id === p.id);
    sw.append(h("button", { class: "swatch" + (selected ? " sel" : ""), style: "background:" + p.css, onclick: () => {
      const old = state.settings.bg;
      setBg({ type: "preset", id: p.id });
      if (old && old.type === "photo") photoApi.remove(old.id).catch(() => {});
      haptic(); reopen();
    } }, p.name));
  });
  body.append(sw);

  body.append(h("label", {}, "Своё фото"));
  const file = h("input", { type: "file", accept: "image/*", style: "display:none" });
  file.onchange = async () => {
    const f = file.files && file.files[0];
    file.value = "";
    if (!f) return;
    const t = toast("Загружаю фон…");
    try {
      const old = state.settings.bg;
      const id = await photoApi.add("bg", f, { max: 1600, quality: 0.8 });
      setBg({ type: "photo", id: id });
      if (old && old.type === "photo") photoApi.remove(old.id).catch(() => {});
      haptic("medium");
    } catch (e) { toast("Не удалось загрузить фото", 2500); }
    t.remove();
    reopen();
  };
  body.append(h("button", { class: "btn ghost wide", onclick: () => file.click() },
    cur && cur.type === "photo" ? "Выбрать другое фото из галереи" : "Выбрать фото из галереи"), file);

  if (cur && (cur.type === "photo" || cur.id !== BG_PRESETS[0].id)) {
    body.append(h("button", { class: "linkbtn", style: "margin-top:8px", onclick: () => {
      const old = state.settings.bg;
      setBg({ type: "preset", id: BG_PRESETS[0].id });
      if (old && old.type === "photo") photoApi.remove(old.id).catch(() => {});
      reopen();
    } }, "Сбросить фон"));
  }
  body.append(h("div", { class: "actions" }, h("button", { class: "btn", onclick: close }, "Готово")));
  document.body.append(overlay);
}
