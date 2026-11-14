// =====================================================================
//   ОКНА: ФОРМА И ЧТЕНИЕ
// =====================================================================
function openForm(opts) {
  const values = Object.assign({}, opts.values || {});
  const inputs = {};
  const body = h("div", {});
  body.append(h("h3", {}, opts.title));

  opts.fields.forEach(f => {
    body.append(h("label", {}, f.label));
    if (f.type === "level") {
      if (!values[f.key]) values[f.key] = "red";
      const wrap = h("div", { class: "levels" });
      Object.keys(LEVELS).forEach(k => {
        const b = h("button", { type: "button", class: "level " + k },
          h("div", { class: "dot " + k, style: "margin:0 auto 8px" }),
          LEVELS[k].name,
          h("div", { style: "font-size:11px;color:var(--hint);margin-top:3px" }, LEVELS[k].hint));
        b.onclick = () => {
          values[f.key] = k;
          wrap.querySelectorAll(".level").forEach(x => x.classList.remove("sel"));
          b.classList.add("sel");
          haptic();
        };
        if (values[f.key] === k) b.classList.add("sel");
        wrap.append(b);
      });
      body.append(wrap);
    } else if (f.type === "select") {
      const s = h("select", {}, f.options.map(o => h("option", { value: o[0] }, o[1])));
      s.value = values[f.key] || f.options[0][0];
      inputs[f.key] = s;
      body.append(s);
    } else if (f.type === "textarea") {
      const t = h("textarea", { placeholder: f.placeholder || "" });
      t.value = values[f.key] || "";
      inputs[f.key] = t;
      body.append(t);
    } else {
      const i = h("input", { type: f.type || "text", placeholder: f.placeholder || "" });
      i.value = values[f.key] || "";
      inputs[f.key] = i;
      body.append(i);
    }
  });

  const overlay = h("div", { class: "overlay" }, h("div", { class: "sheet" }, body));
  const close = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) close(); };

  const actions = h("div", { class: "actions" });
  actions.append(h("button", { class: "btn ghost", onclick: close }, "Отмена"));
  actions.append(h("button", { class: "btn", onclick: () => {
    const out = Object.assign({}, values);
    for (const k in inputs) out[k] = inputs[k].value.trim();
    const missing = opts.fields.find(f => f.required && !out[f.key]);
    if (missing) { inputs[missing.key].focus(); haptic(); return; }
    opts.onSave(out);
    haptic("medium");
    close();
    render();
  } }, "Сохранить"));
  body.append(actions);

  if (opts.onDelete) {
    let armed = false;
    const del = h("button", { class: "btn danger wide", style: "margin-top:12px" }, "Удалить");
    del.onclick = () => {
      if (!armed) { armed = true; del.textContent = "Нажми ещё раз, чтобы удалить"; return; }
      opts.onDelete();
      close();
      if (opts.afterDelete) opts.afterDelete();
      render();
    };
    body.append(del);
  }

  document.body.append(overlay);
}

function openReader(title, sub, text, onDelete) {
  const body = h("div", {},
    h("h3", {}, title),
    sub ? h("div", { class: "sub", style: "margin:4px 0 14px" }, sub) : null,
    h("div", { style: "white-space:pre-wrap;line-height:1.65;font-size:17px;word-break:break-word" }, text));
  const overlay = h("div", { class: "overlay" }, h("div", { class: "sheet" }, body));
  const close = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) close(); };
  body.append(h("div", { class: "actions" }, h("button", { class: "btn", onclick: close }, "Закрыть")));
  if (onDelete) {
    let armed = false;
    const del = h("button", { class: "btn danger wide", style: "margin-top:12px" }, "Удалить");
    del.onclick = () => {
      if (!armed) { armed = true; del.textContent = "Нажми ещё раз, чтобы удалить"; return; }
      onDelete(); close(); render();
    };
    body.append(del);
  }
  document.body.append(overlay);
}
