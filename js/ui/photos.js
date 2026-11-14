// =====================================================================
//   ФОТО-БЛОК (для поездок и желаний)
// =====================================================================
function photoBlock(owner, app, title) {
  app.append(h("div", { class: "section-title" }, "Фотографии"));

  const fileInput = h("input", { type: "file", accept: "image/*", multiple: "multiple", style: "display:none" });
  const gallery = h("div", { class: "gallery" });

  fileInput.onchange = async () => {
    const files = Array.from(fileInput.files || []);
    fileInput.value = "";
    if (!files.length) return;
    const t = toast("Загружаю фото…");
    let added = 0;
    for (const f of files) {
      try { await photoApi.add(owner.id, f); added++; } catch (e) {}
    }
    t.remove();
    if (added) photoApi.notify(added, title);
    if (added < files.length) toast("Не все фото удалось добавить", 2500);
    else toast("Добавлено: " + added, 1500);
    haptic("medium");
    fillGallery();
  };

  app.append(h("div", { class: "row" }, h("button", { class: "btn", onclick: () => fileInput.click() }, "Добавить фото"), fileInput));
  app.append(gallery);

  async function fillGallery() {
    let list = [];
    try { list = await photoApi.list(owner.id); } catch (e) {}
    list.sort((a, b) => a.ts - b.ts);
    if ((owner.photoCount || 0) !== list.length) { owner.photoCount = list.length; persist(); }
    photoUrls.forEach(u => URL.revokeObjectURL(u)); photoUrls = [];
    gallery.innerHTML = "";
    if (!list.length) {
      gallery.style.display = "block";
      gallery.append(h("div", { class: "empty", style: "padding:18px" }, "Фотографий пока нет"));
      return;
    }
    gallery.style.display = "";
    list.forEach((p, idx) => {
      const img = h("img", { alt: "" });
      photoApi.url(p.id, "thumb").then(u => { photoUrls.push(u); img.src = u; }).catch(() => {});
      gallery.append(h("div", { class: "photo", onclick: () => openViewer(list, idx, owner, fillGallery) }, img));
    });
  }
  fillGallery();
}

function openViewer(list, startIdx, owner, onChange) {
  let idx = startIdx;
  let currentUrl = null;
  let armed = false;
  let token = 0;
  const img = h("img", { alt: "" });
  const counter = h("div", { class: "counter" });
  const stage = h("div", { class: "stage" }, img);
  const prev = h("button", { class: "btn ghost" }, "‹");
  const next = h("button", { class: "btn ghost" }, "›");
  const del = h("button", { class: "btn danger", style: "flex:2" }, "Удалить");
  const closeBtn = h("button", { class: "btn ghost", style: "flex:2" }, "Закрыть");
  const viewer = h("div", { class: "viewer" }, counter, stage, h("div", { class: "bar" }, prev, closeBtn, del, next));

  function show() {
    const my = ++token;
    counter.textContent = (idx + 1) + " / " + list.length;
    del.textContent = "Удалить";
    armed = false;
    photoApi.url(list[idx].id, "full").then(u => {
      if (my !== token) { URL.revokeObjectURL(u); return; }
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = u;
      img.src = u;
    }).catch(() => {});
  }
  const closeViewer = () => { token++; if (currentUrl) URL.revokeObjectURL(currentUrl); viewer.remove(); };

  prev.onclick = () => { idx = (idx - 1 + list.length) % list.length; show(); };
  next.onclick = () => { idx = (idx + 1) % list.length; show(); };
  closeBtn.onclick = closeViewer;
  del.onclick = async () => {
    if (!armed) { armed = true; del.textContent = "Точно?"; return; }
    try { await photoApi.remove(list[idx].id); } catch (e) { toast("Не удалось удалить", 2000); return; }
    list.splice(idx, 1);
    owner.photoCount = list.length; persist();
    onChange();
    if (!list.length) { closeViewer(); return; }
    if (idx >= list.length) idx = list.length - 1;
    show();
  };

  let x0 = null;
  stage.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (dx > 50) prev.onclick(); else if (dx < -50) next.onclick();
  });

  document.body.append(viewer);
  show();
}
