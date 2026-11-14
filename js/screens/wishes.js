// =====================================================================
//   ХОТИМ ВМЕСТЕ
// =====================================================================
const WISH_FIELDS = [
  { key: "text", label: "Что хотим сделать", placeholder: "Например: Съездить на море", required: true },
  { key: "note", label: "Заметка", type: "textarea", placeholder: "Детали или впечатления" }
];

function renderWishes(app) {
  app.append(h("h2", { class: "page-title" }, SECTIONS.wishes.title));
  const done = state.wishes.filter(w => w.done).length;
  app.append(h("div", { class: "sub" }, "Сделано: " + done + " из " + state.wishes.length + ". Места, фильмы, свидания, идеи"));

  if (!state.wishes.length) {
    app.append(h("div", { class: "empty" }, "Пока пусто.", h("br"), "Запиши, что хотите сделать вместе."));
  }

  const sorted = state.wishes.filter(w => !w.done).concat(state.wishes.filter(w => w.done));
  sorted.forEach((w, i) => {
    const chk = h("button", { class: "check" + (w.done ? " on" : ""), "aria-label": "Отметить", onclick: e => {
      e.stopPropagation();
      w.done = !w.done; save();
      haptic(w.done ? "medium" : "light");
      render();
    } }, w.done ? ic("check") : null);
    app.append(h("div", { class: "card", style: delay(Math.min(i, 8)), onclick: () => { haptic(); go("wish", w.id); } },
      chk,
      h("div", { class: "body" },
        h("div", { class: "name" + (w.done ? " strike" : "") }, w.text),
        (w.note || w.photoCount) ? h("div", { class: "meta" }, [w.note ? "есть заметка" : "", w.photoCount ? "фото: " + w.photoCount : ""].filter(Boolean).join(" · ")) : null),
      arrow()));
  });

  addFab("Добавить в список", () => {
    openForm({
      title: "Новое желание", fields: WISH_FIELDS,
      onSave: v => { state.wishes.push({ id: "w" + uid(), text: v.text, note: v.note, done: false, photoCount: 0 }); save(); }
    });
  });
}

function renderWish(app, id) {
  const w = state.wishes.find(x => x.id === id);
  if (!w) { back(); return; }

  app.append(h("h2", { class: "page-title" + (w.done ? " strike" : "") }, w.text));
  app.append(h("div", {}, h("span", { class: "badge" }, w.done ? "Сделано" : "В планах")));
  if (w.note) app.append(h("div", { class: "note", style: "margin:12px 0 0" }, w.note));

  app.append(h("div", { class: "row", style: "margin-top:16px" },
    h("button", { class: "btn", onclick: () => {
      w.done = !w.done; save();
      haptic("medium");
      render();
    } }, w.done ? "Вернуть в планы" : "Мы это сделали"),
    h("button", { class: "btn ghost", onclick: () => {
      openForm({
        title: "Изменить", fields: WISH_FIELDS, values: w,
        onSave: v => { w.text = v.text; w.note = v.note; save(); },
        onDelete: () => { state.wishes = state.wishes.filter(x => x.id !== w.id); save(); },
        afterDelete: () => { stack.pop(); }
      });
    } }, "Изменить")));

  photoBlock(w, app, w.text);
}
