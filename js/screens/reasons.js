// =====================================================================
//   ПОЧЕМУ Я ТЕБЯ ЛЮБЛЮ
// =====================================================================
let lastReason = -1;
let showAllReasons = false;
const REASON_FIELDS = [
  { key: "text", label: "Причина", type: "textarea", placeholder: "Например: Твой смех, который заражает всех", required: true }
];

function allReasons() {
  return REASONS.map((t, i) => ({ id: "r" + i, text: t, custom: false }))
    .concat(state.reasons.map(r => ({ id: r.id, text: r.text, custom: true })));
}

function renderReasons(app) {
  app.append(h("h2", { class: "page-title" }, SECTIONS.reasons.title));
  app.append(h("div", { class: "sub" }, "Нажми на кнопку, чтобы увидеть случайную причину"));

  const all = allReasons();
  const num = h("div", { class: "reason-num" }, "");
  const txt = h("div", { class: "reason-text" }, "Здесь появится причина");
  const card = h("div", { class: "reason-card" }, num, txt);
  const btn = h("button", { class: "btn wide" }, "Показать причину");
  btn.onclick = () => {
    if (!all.length) return;
    let i;
    do { i = Math.floor(Math.random() * all.length); } while (all.length > 1 && i === lastReason);
    lastReason = i;
    num.textContent = "Причина № " + (i + 1);
    txt.textContent = all[i].text;
    card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
    burst(card, 14);
    haptic("medium");
  };
  app.append(card, btn);

  app.append(h("button", { class: "linkbtn", style: "margin-top:10px", onclick: () => { showAllReasons = !showAllReasons; render(); } },
    showAllReasons ? "Скрыть список" : "Показать все причины (" + all.length + ")"));

  if (showAllReasons) {
    all.forEach((r, i) => {
      app.append(h("div", { class: "card", style: delay(Math.min(i, 8)), onclick: () => {
        if (!r.custom) { toast("Эту причину можно изменить только в коде", 2000); return; }
        const item = state.reasons.find(x => x.id === r.id);
        openForm({
          title: "Изменить причину", fields: REASON_FIELDS, values: item,
          onSave: v => { item.text = v.text; save(); },
          onDelete: () => { state.reasons = state.reasons.filter(x => x.id !== r.id); save(); }
        });
      } },
        h("div", { class: "ico sm", style: "font-weight:700;font-size:14px" }, String(i + 1)),
        h("div", { class: "body" }, h("div", { style: "line-height:1.45" }, r.text)),
        r.custom ? h("div", { class: "arrow" }, ic("pencil")) : null));
    });
  }

  addFab("Добавить причину", () => {
    openForm({
      title: "Новая причина", fields: REASON_FIELDS,
      onSave: v => { state.reasons.push({ id: uid(), text: v.text }); save(); }
    });
  });
}
