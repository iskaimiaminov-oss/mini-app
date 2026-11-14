// =====================================================================
//   ФОТО НА УСТРОЙСТВЕ (IndexedDB): используется, пока нет сервера
// =====================================================================
let dbPromise;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const r = indexedDB.open("isa_makosh_photos", 1);
      r.onupgradeneeded = () => {
        const s = r.result.createObjectStore("photos", { keyPath: "id" });
        s.createIndex("tripId", "tripId");
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }
  return dbPromise;
}
function tx(mode, fn) {
  return db().then(d => new Promise((resolve, reject) => {
    const t = d.transaction("photos", mode);
    const req = fn(t.objectStore("photos"));
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(t.error);
  }));
}
const putPhoto = rec => tx("readwrite", s => s.put(rec));
const getPhotos = ownerId => tx("readonly", s => s.index("tripId").getAll(ownerId));
const delPhoto = id => tx("readwrite", s => s.delete(id));

function resizeImage(file, max, quality) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => { URL.revokeObjectURL(url); b ? resolve(b) : reject(new Error("blob")); }, "image/jpeg", quality || 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("img")); };
    img.src = url;
  });
}
