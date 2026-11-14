// =====================================================================
//   ПИСЬМА В БУДУЩЕЕ
// =====================================================================
const LETTER_FIELDS = [
  { key: "title", label: "Заголовок", placeholder: "Например: Открой в нашу годовщину", required: true },
  { key: "from", label: "От кого", type: "select", options: [["isa", "От Исы"], ["her", "От " + HER]] },
  { key: "openDate", label: "Откроется", type: "date", required: true },
  { key: "text", label: "Текст письма", type: "textarea", placeholder: "Напиши, что хочешь сказать", required: true }
];

function renderLetters(app) {
  app.append(h("h2", { class: "page-title" }, SECTIONS.letters.title));
  app.append(h("div", { class: "sub" }, "Письмо закрыто до выбранной даты, а потом его можно прочитать"));

  const today = todayISO();
  const locked = state.letters.filter(l => l.openDate > today).sort((a, b) => a.openDate.localeCompare(b.openDate));
  const opened = state.letters.filter(l => l.openDate <= today).sort((a, b) => b.openDate.localeCompare(a.openDate));

  if (!state.letters.length) {
    app.append(h("div", { class: "empty" }, "Писем пока нет.", h("br"), "Напиши первое кнопкой ниже."));
  }

  let i = 0;
  locked.forEach(l => {
    const n = daysUntil({ date: l.openDate });
    app.append(h("div", { class: "card", style: delay(Math.min(i++, 8)), onclick: () => {
      haptic(); toast("Откроется " + formatDate(l.openDate), 2200);
    } },
      iconBox("lock"),
      h("div", { class: "body" },
        h("div", { class: "name" }, l.title),
        h("div", { class: "meta" }, fromLabel(l.from) + " · откроется " + formatDate(l.openDate)),
        h("span", { class: "badge" }, "Через " + n + " " + plural(n, ["день", "дня", "дней"]))),
      h("button", { class: "btn small ghost", "aria-label": "Изменить", onclick: e => {
        e.stopPropagation();
        openForm({
          title: "Изменить письмо", fields: LETTER_FIELDS, values: l,
          onSave: v => { Object.assign(l, { title: v.title, from: v.from, openDate: v.openDate, text: v.text }); save(); },
          onDelete: () => { state.letters = state.letters.filter(x => x.id !== l.id); save(); }
        });
      } }, ic("pencil"))));
  });
  document.querySelectorAll(".card .btn.small svg").forEach(s => { s.style.cssText = "width:16px;height:16px;display:block"; });

  opened.forEach(l => {
    app.append(h("div", { class: "card", style: delay(Math.min(i++, 8)), onclick: () => {
      openReader(l.title, fromLabel(l.from) + " · " + formatDate(l.openDate), l.text, () => {
        state.letters = state.letters.filter(x => x.id !== l.id); save();
      });
    } },
      iconBox("mail", "on"),
      h("div", { class: "body" },
        h("div", { class: "name" }, l.title),
        h("div", { class: "meta" }, fromLabel(l.from) + " · " + formatDate(l.openDate)),
        h("span", { class: "badge" }, "Открыто")),
      arrow()));
  });

  addFab("Написать письмо", () => {
    openForm({
      title: "Новое письмо", fields: LETTER_FIELDS,
      onSave: v => { state.letters.push({ id: uid(), title: v.title, from: v.from, openDate: v.openDate, text: v.text }); save(); }
    });
  });
}
