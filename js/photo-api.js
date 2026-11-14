// Фото: на сервере (если подключён) или на устройстве
const photoApi = {
  async list(ownerId) {
    if (REMOTE) { const r = await apiFetch("/api/photos?owner=" + encodeURIComponent(ownerId)); return (await r.json()).photos || []; }
    const l = await getPhotos(ownerId);
    return l.map(p => ({ id: p.id, ts: p.ts }));
  },
  async url(id, size) {
    if (!REMOTE) {
      const rec = await tx("readonly", s => s.get(id));
      return URL.createObjectURL(rec.blob);
    }
    const path = "/api/photo/" + encodeURIComponent(id) + "?size=" + size;
    const key = API_BASE + path;
    let resp = null, cache = null;
    try { cache = await caches.open("isa-photos-v1"); resp = await cache.match(key); } catch (e) {}
    if (!resp) {
      resp = await apiFetch(path);
      if (cache) { try { await cache.put(key, resp.clone()); } catch (e) {} }
    }
    return URL.createObjectURL(await resp.blob());
  },
  // возвращает id добавленного фото
  async add(ownerId, file, opts) {
    opts = opts || {};
    const id = uid();
    if (!REMOTE) {
      const blob = await resizeImage(file, opts.max || 1280, opts.quality || 0.82);
      await putPhoto({ id: id, tripId: ownerId, blob: blob, ts: Date.now() });
      return id;
    }
    const full = await resizeImage(file, opts.max || 1280, opts.quality || 0.82);
    const thumb = await resizeImage(file, 360, 0.75);
    await uploadPhoto(ownerId, id, full, thumb, Date.now());
    return id;
  },
  async remove(id) {
    if (REMOTE) await apiFetch("/api/photo/" + encodeURIComponent(id), { method: "DELETE" });
    else await delPhoto(id);
  },
  notify(count, label) {
    if (!REMOTE) return;
    apiFetch("/api/notify", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "photos", count: count, label: label })
    }).catch(() => {});
  }
};
