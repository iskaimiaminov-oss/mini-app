// =====================================================================
//   ИДЕИ ПОДАРКОВ (с PIN-кодом)
// =====================================================================
const PIN_KEY = "gifts_pin_v1";
let pinDraft = null;
let giftFilter = "all";

function hashPin(p) {
  let x = 5381; const s = "isa-makosh:" + p;
  for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) >>> 0;
  return String(x);
}

function pinPad(app, title, sub, onComplete) {
  let val = "";
  const dots = h("div", { class: "pin-dots" }, [0, 1, 2, 3].map(() => h("span", {})));
  const upd = () => dots.querySelectorAll("span").forEach((s, i) => s.classList.toggle("on", i < val.length));
  function press(d) {
    if (val.length >= 4) return;
    val += d; haptic(); upd();
    if (val.length === 4) {
      const v = val;
      setTimeout(() => {
        const ok = onComplete(v);
        if (ok === false) {
          val = ""; upd();
          dots.classList.add("shake"); haptic("heavy");
          setTimeout(() => dots.classList.remove("shake"), 450);
        }
      }, 140);
    }
  }
  const keypad = h("div", { class: "keypad" });
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].forEach(k => {
    if (k === "") { keypad.append(h("button", { class: "key empty" }, "")); return; }
    keypad.append(h("button", { class: "key", onclick: () => {
      if (k === "⌫") { val = val.slice(0, -1); upd(); haptic(); } else press(k);
    } }, k));
  });
  app.append(h("div", { class: "pin-wrap" },
    h("div", { class: "lock" }, ic("lock")),
    h("h2", { class: "page-title", style: "margin-top:10px" }, title),
    h("div", { class: "sub", style: "margin-bottom:0" }, sub),
    dots, keypad));
}

const GIFT_FIELDS = [
  { key: "text", label: "Что хочется", placeholder: "Например: Тёплый плед", required: true },
  { key: "for", label: "Для кого", type: "select", options: [["her", "Для " + HER], ["isa", "Для Исы"]] },
  { key: "note", label: "Заметка или ссылка", type: "textarea", placeholder: "Размер, цвет, где купить" }
];

function renderGifts(app) {
  const pin = (() => { try { return localStorage.getItem(PIN_KEY); } catch (e) { return null; } })();

  if (!pin) {
    const step2 = pinDraft !== null;
    pinPad(app, step2 ? "Повтори PIN-код" : "Придумай PIN-код", step2 ? "Введи те же 4 цифры ещё раз" : "4 цифры, которые закроют этот раздел", v => {
      if (!step2) { pinDraft = v; render(); return true; }
      if (v === pinDraft) {
        try { localStorage.setItem(PIN_KEY, hashPin(v)); } catch (e) {}
        pinDraft = null; giftsUnlocked = true; haptic("medium"); render(); return true;
      }
      pinDraft = null; toast("PIN-коды не совпали, попробуй заново", 2200); render(); return true;
    });
    return;
  }

  if (!giftsUnlocked) {
    pinPad(app, "Введи PIN-код", "Раздел «Идеи подарков» закрыт", v => {
      if (hashPin(v) === pin) { giftsUnlocked = true; haptic("medium"); render(); return true; }
      return false;
    });
    let armed = false;
    const forgot = h("button", { class: "linkbtn", style: "margin-top:24px" }, "Забыл PIN-код");
    forgot.onclick = () => {
      if (!armed) { armed = true; forgot.textContent = "Сброс удалит все идеи подарков. Нажми ещё раз"; return; }
      try { localStorage.removeItem(PIN_KEY); } catch (e) {}
      state.gifts = []; save(); render();
    };
    app.append(forgot);
    return;
  }

  app.append(h("h2", { class: "page-title" }, SECTIONS.gifts.title));
  app.append(h("div", { class: "sub" }, "Записывай, что хочется получить или подарить"));

  const chips = h("div", { class: "chips" });
  [["all", "Все"], ["her", "Для " + HER], ["isa", "Для Исы"]].forEach(([val, name]) => {
    chips.append(h("button", { class: "chip" + (giftFilter === val ? " active" : ""), onclick: () => { giftFilter = val; render(); } }, name));
  });
  app.append(chips);

  const list = state.gifts.filter(g => giftFilter === "all" || g.for === giftFilter);
  if (!list.length) app.append(h("div", { class: "empty" }, "Пока пусто"));

  list.forEach((g, i) => {
    app.append(h("div", { class: "card", style: delay(Math.min(i, 8)), onclick: () => {
      openForm({
        title: "Изменить идею", fields: GIFT_FIELDS, values: g,
        onSave: v => { Object.assign(g, { text: v.text, for: v.for, note: v.note }); save(); },
        onDelete: () => { state.gifts = state.gifts.filter(x => x.id !== g.id); save(); }
      });
    } },
      iconBox("gift", "sm"),
      h("div", { class: "body" },
        h("div", { class: "name" }, g.text),
        h("div", { class: "meta" }, "Для " + (g.for === "isa" ? "Исы" : HER)),
        g.note ? h("div", { class: "note" }, g.note) : null),
      h("div", { class: "arrow" }, ic("pencil"))));
  });

  addFab("Добавить идею", () => {
    openForm({
      title: "Новая идея", fields: GIFT_FIELDS,
      onSave: v => { state.gifts.push({ id: uid(), text: v.text, for: v.for, note: v.note }); save(); }
    });
  });
}
