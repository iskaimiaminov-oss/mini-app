// =====================================================================
//   ВАЖНЫЕ ДАТЫ
// =====================================================================
const DATE_FIELDS = [
  { key: "title", label: "Название", placeholder: "Например: День рождения", required: true },
  { key: "date", label: "Дата", type: "date" },
  { key: "repeat", label: "Повтор", type: "select", options: [["", "Не повторяется"], ["yearly", "Каждый год"]] },
  { key: "note", label: "Заметка", type: "textarea", placeholder: "Что важно помнить" }
];

function renderDates(app) {
  app.append(h("h2", { class: "page-title" }, SECTIONS.dates.title));
  app.append(h("div", { class: "sub" }, "Ближайшие даты показаны первыми"));

  if (!state.dates.length) {
    app.append(h("div", { class: "empty" }, "Пока пусто.", h("br"), "Добавь первую дату кнопкой ниже."));
  }

  const sorted = state.dates.slice().sort((a, b) => {
    const da = daysUntil(a), db2 = daysUntil(b);
    if (da === null) return 1; if (db2 === null) return -1;
    const pa = da < 0, pb = db2 < 0;
    if (pa !== pb) return pa ? 1 : -1;
    return pa ? db2 - da : da - db2;
  });

  sorted.forEach((item, i) => {
    const n = daysUntil(item);
    app.append(h("div", { class: "card", style: delay(i), onclick: () => editDate(item) },
      h("div", { class: "body" },
        h("div", { class: "name" }, item.title),
        h("div", { class: "meta" }, formatDate(item.date) + (item.repeat === "yearly" ? " · каждый год" : "")),
        n !== null ? h("span", { class: "badge" }, daysLabel(n)) : null,
        item.note ? h("div", { class: "note" }, item.note) : null),
      h("div", { class: "arrow" }, ic("pencil"))));
  });

  addFab("Добавить дату", () => {
    openForm({
      title: "Новая дата", fields: DATE_FIELDS,
      onSave: v => { state.dates.push({ id: uid(), title: v.title, date: v.date, repeat: v.repeat, note: v.note }); save(); }
    });
  });
}

function editDate(item) {
  openForm({
    title: "Изменить дату", fields: DATE_FIELDS, values: item,
    onSave: v => { Object.assign(item, { title: v.title, date: v.date, repeat: v.repeat, note: v.note }); save(); },
    onDelete: () => { state.dates = state.dates.filter(x => x.id !== item.id); save(); }
  });
}
