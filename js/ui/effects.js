// Лёгкие всплывающие значки: зелёные сердечки и стаканчики с матчей
const FX_HEART = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.4 5c2 0 3.5 1.1 4.3 2.4h2.6C14.1 6.1 15.6 5 17.6 5 21 5 23.1 8.4 21.6 11.8 19.5 16.4 12 21 12 21z" fill="currentColor"/></svg>';
const FX_CUP = '<svg viewBox="0 0 24 24"><path d="M16.2 2l-1.3 6" stroke="#6f9a45" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M6 8h12l-1.4 12.2a1.8 1.8 0 0 1-1.8 1.6H9.2a1.8 1.8 0 0 1-1.8-1.6L6 8z" fill="#eef5e3" stroke="#8bb55a" stroke-width="1.2"/><path d="M6.4 11.6h11.2l-.9 8.1a1.6 1.6 0 0 1-1.6 1.4H8.9a1.6 1.6 0 0 1-1.6-1.4z" fill="#8bb55a"/></svg>';
function burst(anchor, n) {
  try { if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) {}
  const r = anchor.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const greens = ["#6f9a45", "#8bb55a", "#a9c97a", "#4b7335"];
  n = n || 12;
  for (let i = 0; i < n; i++) {
    const cup = i % 6 === 2;
    const size = cup ? 26 : 12 + Math.random() * 12;
    const el = document.createElement("div");
    el.className = "fx";
    el.innerHTML = cup ? FX_CUP : FX_HEART;
    el.style.cssText = "left:" + (cx + (Math.random() - .5) * r.width * .7 - size / 2) + "px;top:" + (cy + (Math.random() - .2) * r.height * .4) + "px;width:" + size + "px;height:" + size + "px;"
      + "color:" + (i % 5 === 4 ? "#e0647c" : greens[i % greens.length]) + ";"
      + "--x:" + ((Math.random() - .5) * 90) + "px;--y:" + (-(90 + Math.random() * 110)) + "px;--s:" + (.9 + Math.random() * .5) + ";--r:" + ((Math.random() - .5) * 50) + "deg;"
      + "--d:" + (1.4 + Math.random() * .9) + "s;animation-delay:" + (Math.random() * .25) + "s";
    document.body.append(el);
    setTimeout(() => el.remove(), 2900);
  }
}

function addFab(text, onclick) { document.body.append(h("button", { class: "fab", onclick }, text)); }
function delay(i) { return "animation-delay:" + (i * 0.04) + "s"; }
