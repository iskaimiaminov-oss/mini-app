// =====================================================================
//   ПОМОЩНИКИ
// =====================================================================
function h(tag, attrs, ...children) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    if (k === "class") e.className = attrs[k];
    else if (k.startsWith("on")) e[k] = attrs[k];
    else e.setAttribute(k, attrs[k]);
  }
  children.flat().forEach(c => {
    if (c == null || c === false) return;
    e.append(c.nodeType ? c : document.createTextNode(c));
  });
  return e;
}

const ICONS = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  suitcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  rings:    '<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
  user:     '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  compass:  '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  gift:     '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8c-2 0-4-1-4-3s3-2.5 4 0c1-2.5 4-2 4 0s-2 3-4 3z"/>',
  heart:    '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  ticket:   '<path d="M4 7h16v3.2a1.8 1.8 0 0 0 0 3.6V17H4v-3.2a1.8 1.8 0 0 0 0-3.6z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
  mail:     '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  lock:     '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  check:    '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chevron:  '<path d="M9 6l6 6-6 6"/>',
  back:     '<path d="M15 6l-6 6 6 6"/>',
  pencil:   '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  quote:    '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
  sliders:  '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  search:   '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.2-4.2"/>'
};
function ic(name) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("fill", "none");
  s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "1.6");
  s.setAttribute("stroke-linecap", "round");
  s.setAttribute("stroke-linejoin", "round");
  s.innerHTML = ICONS[name] || "";
  return s;
}
const iconBox = (name, cls) => h("div", { class: "ico" + (cls ? " " + cls : "") }, ic(name));
const arrow = () => h("div", { class: "arrow" }, ic("chevron"));

function haptic(type) { try { tg.HapticFeedback.impactOccurred(type || "light"); } catch (e) {} }
function openLink(url) { try { tg.openLink(url); } catch (e) { window.open(url, "_blank"); } }

function toast(text, ms) {
  const t = h("div", { class: "toast" }, text);
  document.body.append(t);
  if (ms) setTimeout(() => t.remove(), ms);
  return t;
}

function pad2(n) { return String(n).padStart(2, "0"); }
function todayISO() { const d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function parseISO(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function todayMid() { const t = new Date(); t.setHours(0, 0, 0, 0); return t; }

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return d + "." + m + "." + y;
}

function plural(n, forms) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

function daysUntil(item) {
  if (!item.date) return null;
  const [y, m, d] = item.date.split("-").map(Number);
  const today = todayMid();
  let target = new Date(y, m - 1, d);
  if (item.repeat === "yearly") {
    target = new Date(today.getFullYear(), m - 1, d);
    if (target < today) target = new Date(today.getFullYear() + 1, m - 1, d);
  }
  return Math.round((target - today) / 86400000);
}

function daysLabel(n) {
  if (n === null) return "";
  if (n === 0) return "Сегодня";
  if (n === 1) return "Завтра";
  if (n > 1) return "Через " + n + " " + plural(n, ["день", "дня", "дней"]);
  return Math.abs(n) + " " + plural(n, ["день", "дня", "дней"]) + " назад";
}

function diffYMD(a, b) {
  let y = b.getFullYear() - a.getFullYear();
  let m = b.getMonth() - a.getMonth();
  let d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return { y, m, d };
}

const fromLabel = v => "От " + (isHer(v) ? HER : "Исы");
