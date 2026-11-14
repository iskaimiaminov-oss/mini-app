// =====================================================================
//   ГЛАВНЫЙ ЭКРАН
// =====================================================================
let countedUp = false;
function renderTogether(app) {
  const start = parseISO(START);
  const today = todayMid();
  const total = Math.round((today - start) / 86400000);
  if (total < 0) return;
  const { y, m, d } = diffYMD(start, today);
  const parts = [];
  if (y > 0) parts.push(y + " " + plural(y, ["год", "года", "лет"]));
  if (m > 0) parts.push(m + " " + plural(m, ["месяц", "месяца", "месяцев"]));
  if (d > 0) parts.push(d + " " + plural(d, ["день", "дня", "дней"]));
  const n = daysUntil({ date: START, repeat: "yearly" });

  const numEl = h("span", { class: "num" }, String(total));
  if (!countedUp) {
    countedUp = true;
    const t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / 700);
      numEl.textContent = String(Math.round(total * (1 - Math.pow(1 - k, 3))));
      if (k < 1 && numEl.isConnected !== false) requestAnimationFrame(tick);
    };
    numEl.textContent = "0";
    requestAnimationFrame(tick);
  }
  app.append(h("div", { class: "together" },
    h("div", { class: "lbl" }, "Мы вместе"),
    h("div", { class: "bignum" }, numEl, h("span", { class: "unit" }, plural(total, ["день", "дня", "дней"]))),
    parts.length ? h("div", { class: "ymd" }, parts.join(" · ")) : null,
    h("div", { class: "next" }, n === 0 ? "Сегодня наша годовщина" : "До годовщины: " + n + " " + plural(n, ["день", "дня", "дней"]))));
}

function homeCard(key, meta, i, sage) {
  const s = SECTIONS[key];
  return h("button", { class: "tile" + (sage ? " sage" : ""), style: delay(i), onclick: () => {
    haptic();
    if (key === "isa" || key === "makosh") go("prefs", key);
    else go(key);
  } },
    iconBox(s.icon),
    h("div", { class: "name" }, s.title),
    h("div", { class: "meta" }, meta));
}

let homeQuery = "";

function searchItems(raw) {
  const q = raw.trim().toLowerCase();
  if (!q) return [];
  const has = (...v) => v.some(x => x && String(x).toLowerCase().includes(q));
  const out = [];
  state.dates.forEach(d => { if (has(d.title, d.note, d.date)) out.push({ icon: "calendar", name: d.title, meta: "Важные даты", to: ["dates"] }); });
  state.trips.forEach(t => {
    const own = has(t.title, t.place, t.when, t.notes);
    const mem = (t.memories || []).some(m => has(m.text));
    if (own || mem) out.push({ icon: "suitcase", name: t.title, meta: "Поездки" + (!own && mem ? " · в воспоминаниях" : ""), to: ["trip", t.id] });
  });
  ["isa", "makosh"].forEach(k => (state.prefs[k] || []).forEach(p => { if (has(p.text)) out.push({ icon: "user", name: p.text, meta: SECTIONS[k].title, to: ["prefs", k] }); }));
  state.wishes.forEach(w => { if (has(w.text, w.note)) out.push({ icon: "compass", name: w.text, meta: "Хотим вместе", to: ["wish", w.id] }); });
  REASONS.concat(state.reasons.map(r => r.text)).forEach(t => { if (has(t)) out.push({ icon: "heart", name: t, meta: "Почему я тебя люблю", to: ["reasons"] }); });
  COUPONS.concat(state.coupons).forEach(c => { if (has(c.title)) out.push({ icon: "ticket", name: c.title, meta: "Купоны любви", to: ["coupons"] }); });
  state.letters.forEach(l => { if (has(l.title)) out.push({ icon: "mail", name: l.title, meta: "Письма в будущее", to: ["letters"] }); });
  return out.slice(0, 30);
}

function renderSearch(app) {
  const input = h("input", { type: "search", placeholder: "Поиск по дневнику", autocomplete: "off", enterkeyhint: "search" });
  input.value = homeQuery;
  const clear = h("button", { class: "clear", "aria-label": "Очистить", onclick: () => { input.value = ""; input.dispatchEvent(new Event("input")); input.focus(); } }, "×");
  const box = h("div", { class: "search" + (homeQuery ? " has" : "") }, ic("search"), input, clear);
  const results = h("div", { id: "sres" });
  const body = h("div", { id: "homebody" });
  const draw = () => {
    homeQuery = input.value;
    box.classList.toggle("has", !!homeQuery);
    results.innerHTML = "";
    const q = homeQuery.trim();
    body.style.display = q ? "none" : "";
    if (!q) return;
    const found = searchItems(q);
    if (!found.length) { results.append(h("div", { class: "empty" }, "Ничего не найдено")); return; }
    found.forEach((r, i) => results.append(h("div", { class: "card", style: delay(Math.min(i, 8)), onclick: () => { haptic(); go(r.to[0], r.to[1]); } },
      iconBox(r.icon, "sm"),
      h("div", { class: "body" }, h("div", { class: "name" }, r.name), h("div", { class: "meta" }, r.meta)),
      arrow())));
  };
  input.addEventListener("input", draw);
  app.append(box, results, body);
  draw();
  return body;
}

function renderHome(app) {
  const actions = h("div", { class: "topactions" });
  if (SYNC_ON) { actions.append(h("button", { id: "syncdot", class: "sync", onclick: onSyncClick })); }
  if (canEditBg()) actions.append(h("button", { class: "iconbtn", "aria-label": "Оформление", onclick: () => { haptic(); openBgSheet(); } }, ic("sliders")));
  app.append(h("div", { class: "topbar" }, actions));
  updateSyncEl();

  app.append(h("h1", { class: "lead" }, "Это приложение создано для нашего удобства и заботы друг о друге ❤️"));
  app = renderSearch(app);

  // Иса: пока второй человек не подключён, показываем приглашение
  if (SYNC_ON && role === "isa" && partnerLinked === false) {
    app.append(h("div", { class: "invite" },
      h("div", { class: "lbl" }, "Подключение"),
      h("div", { class: "name" }, HER + " ещё не подключена"),
      h("div", { class: "note", style: "margin:0 0 14px" }, inviteLink
        ? "Отправь ей эту ссылку. Ей нужно только нажать на неё и на кнопку Start: без регистрации и без поиска ID."
        : "Ссылка пока недоступна. Отправь боту команду /invite."),
      inviteLink ? h("div", { class: "row", style: "margin:0" },
        h("button", { class: "btn", onclick: shareInvite }, "Отправить ей"),
        h("button", { class: "btn ghost", onclick: copyInvite }, "Скопировать")) : null));
  }
  // Тот, кто открыл без приглашения
  if (SYNC_ON && syncState === "denied") {
    app.append(h("div", { class: "invite" },
      h("div", { class: "lbl" }, "Нет доступа"),
      h("div", { class: "note", style: "margin:6px 0 0" }, "Открой дневник по ссылке-приглашению от Исы: нажми на неё и на кнопку Start.")));
  }

  renderTogether(app);

  const filledTrips = state.trips.filter(t => t.place || t.when || t.notes || t.memories.length || t.photoCount).length;
  const usedCoupons = COUPONS.concat(state.coupons).filter(c => state.couponUsed[c.id]).length;
  const totalCoupons = COUPONS.length + state.coupons.length;
  const doneWishes = state.wishes.filter(w => w.done).length;

  const tiles = h("div", { class: "tiles" });
  const list = [
    ["dates", "Записей: " + state.dates.length],
    ["trips", "Заполнено: " + filledTrips + " из " + state.trips.length],
    ["isa", "Записей: " + state.prefs.isa.length],
    ["makosh", "Записей: " + state.prefs.makosh.length],
    ["wishes", "Сделано: " + doneWishes + " из " + state.wishes.length],
    ["gifts", "Закрыто PIN-кодом"]
  ];
  list.forEach((x, n) => tiles.append(homeCard(x[0], x[1], n, n % 4 === 0 || n % 4 === 3)));
  app.append(tiles);

  app.append(h("div", { class: "section-title" }, "Маленькие сюрпризы"));
  const small = h("div", { class: "tiles three" });
  small.append(homeCard("reasons", "Причин: " + (REASONS.length + state.reasons.length), 6));
  small.append(homeCard("coupons", "Использовано: " + usedCoupons + " из " + totalCoupons, 7));
  small.append(homeCard("letters", "Писем: " + state.letters.length, 8));
  app.append(small);
}
