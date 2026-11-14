// =====================================================================
//   ПОЕЗДКИ
// =====================================================================
const TRIP_FIELDS = [
  { key: "title", label: "Название поездки", placeholder: "Например: Стамбул 2025", required: true },
  { key: "place", label: "Место", placeholder: "Страна, город" },
  { key: "when", label: "Когда", placeholder: "Например: июль 2025" },
  { key: "notes", label: "Общее описание", type: "textarea", placeholder: "Как всё было" }
];

function renderTrips(app) {
  app.append(h("h2", { class: "page-title" }, "Наши поездки"));
  app.append(h("div", { class: "sub" }, "Открой поездку, чтобы заполнить её, добавить воспоминания и фото"));

  state.trips.forEach((t, i) => {
    const filled = t.place || t.when || t.notes || t.memories.length || t.photoCount;
    const extra = [];
    if (t.memories.length) extra.push("воспоминаний: " + t.memories.length);
    if (t.photoCount) extra.push("фото: " + t.photoCount);
    app.append(h("div", { class: "card", style: delay(Math.min(i, 8)), onclick: () => { haptic(); go("trip", t.id); } },
      iconBox("suitcase", filled ? "on" : ""),
      h("div", { class: "body" },
        h("div", { class: "name" }, t.title),
        h("div", { class: "meta" }, [[t.place, t.when].filter(Boolean).join(" · ") || "Ещё не заполнено"].concat(extra).join(" · "))),
      arrow()));
  });

  addFab("Добавить поездку", () => {
    openForm({
      title: "Новая поездка", fields: TRIP_FIELDS,
      onSave: v => { state.trips.push({ id: uid(), title: v.title, place: v.place, when: v.when, notes: v.notes, memories: [], photoCount: 0 }); save(); }
    });
  });
}

const MEMORY_FIELDS = [
  { key: "text", label: "Воспоминание", type: "textarea", placeholder: "Что запомнилось", required: true }
];

function renderTrip(app, id) {
  const trip = state.trips.find(t => t.id === id);
  if (!trip) { back(); return; }

  app.append(h("h2", { class: "page-title" }, trip.title));
  if (trip.place || trip.when) app.append(h("div", { class: "sub", style: "margin-bottom:8px" }, [trip.place, trip.when].filter(Boolean).join(" · ")));
  if (trip.notes) app.append(h("div", { class: "note", style: "margin:0 0 14px" }, trip.notes));

  app.append(h("div", { class: "row" },
    h("button", { class: "btn ghost", onclick: () => {
      openForm({
        title: "Данные поездки", fields: TRIP_FIELDS, values: trip,
        onSave: v => { Object.assign(trip, { title: v.title, place: v.place, when: v.when, notes: v.notes }); save(); },
        onDelete: () => { state.trips = state.trips.filter(t => t.id !== trip.id); save(); },
        afterDelete: () => { stack.pop(); }
      });
    } }, "Изменить данные")));

  photoBlock(trip, app, trip.title);

  app.append(h("div", { class: "section-title" }, "Воспоминания"));
  if (!trip.memories.length) app.append(h("div", { class: "empty", style: "padding:18px" }, "Воспоминаний пока нет"));

  trip.memories.forEach((m, i) => {
    app.append(h("div", { class: "card", style: delay(i), onclick: () => {
      openForm({
        title: "Воспоминание", fields: MEMORY_FIELDS, values: m,
        onSave: v => { m.text = v.text; save(); },
        onDelete: () => { trip.memories = trip.memories.filter(x => x.id !== m.id); save(); }
      });
    } }, iconBox("quote", "sm"),
      h("div", { class: "body" }, h("div", { style: "white-space:pre-wrap;word-break:break-word;line-height:1.5;font-size:15px" }, m.text))));
  });

  addFab("Добавить воспоминание", () => {
    openForm({
      title: "Новое воспоминание", fields: MEMORY_FIELDS,
      onSave: v => { trip.memories.push({ id: uid(), text: v.text }); save(); }
    });
  });
}
