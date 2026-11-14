// =====================================================================
//   ПРИВЕТСТВИЕ
// =====================================================================
function showWelcome() {
  const w = h("div", { class: "welcome" },
    h("h1", {}, WELCOME_TITLE),
    h("p", {}, WELCOME_TEXT),
    h("button", { class: "btn", onclick: () => {
      try { localStorage.setItem("welcomed_v1", "1"); } catch (e) {}
      haptic("medium");
      w.style.transition = "opacity .4s"; w.style.opacity = "0";
      setTimeout(() => w.remove(), 400);
    } }, "Войти"));
  document.body.append(w);
}
