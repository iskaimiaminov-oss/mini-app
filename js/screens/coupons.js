// =====================================================================
//   КУПОНЫ
// =====================================================================
const COUPON_FIELDS = [
  { key: "title", label: "Название купона", placeholder: "Например: Купон на завтрак", required: true }
];

function renderCoupons(app) {
  app.append(h("h2", { class: "page-title" }, SECTIONS.coupons.title));

  const all = COUPONS.map(c => ({ id: c.id, title: c.title, custom: false }))
    .concat(state.coupons.map(c => ({ id: c.id, title: c.title, custom: true })));
  const used = all.filter(c => state.couponUsed[c.id]).length;
  app.append(h("div", { class: "sub" }, "Использовано: " + used + " из " + all.length + ". Нажми «Использовать», чтобы активировать купон"));

  const sorted = all.filter(c => !state.couponUsed[c.id]).concat(all.filter(c => state.couponUsed[c.id]));

  sorted.forEach((c, i) => {
    const usedOn = state.couponUsed[c.id];
    const btn = h("button", { class: "btn small" + (usedOn ? " ghost" : "") }, usedOn ? "Вернуть" : "Использовать");
    let armed = false, timer = null;
    btn.onclick = e => {
      e.stopPropagation();
      if (usedOn) { delete state.couponUsed[c.id]; save(); haptic(); render(); return; }
      if (!armed) {
        armed = true; btn.textContent = "Точно?"; haptic();
        timer = setTimeout(() => { armed = false; btn.textContent = "Использовать"; }, 3000);
        return;
      }
      clearTimeout(timer);
      state.couponUsed[c.id] = todayISO(); save();
      burst(btn, 10);
      haptic("heavy"); render();
      toast("Купон использован", 1800);
    };

    app.append(h("div", { class: "card" + (usedOn ? " used" : ""), style: delay(Math.min(i, 8)), onclick: () => {
      if (!c.custom) return;
      const item = state.coupons.find(x => x.id === c.id);
      openForm({
        title: "Изменить купон", fields: COUPON_FIELDS, values: item,
        onSave: v => { item.title = v.title; save(); },
        onDelete: () => { state.coupons = state.coupons.filter(x => x.id !== c.id); delete state.couponUsed[c.id]; save(); }
      });
    } },
      iconBox("ticket"),
      h("div", { class: "body" },
        h("div", { class: "name" }, c.title),
        h("div", { class: "meta" }, usedOn ? "Использован " + formatDate(usedOn) : "Действителен без срока")),
      btn));
  });

  addFab("Добавить купон", () => {
    openForm({
      title: "Новый купон", fields: COUPON_FIELDS,
      onSave: v => { state.coupons.push({ id: uid(), title: v.title }); save(); }
    });
  });
}
