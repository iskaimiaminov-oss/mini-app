// =====================================================================
//   НАВИГАЦИЯ
// =====================================================================
let stack = [{ name: "home" }];
let photoUrls = [];
let giftsUnlocked = false;

function go(name, param) { lastCountFetch = 0; stack.push({ name, param }); render(); window.scrollTo(0, 0); }
function back() { if (stack.length > 1) { stack.pop(); render(); window.scrollTo(0, 0); } }
tg.BackButton.onClick(back);

function render() {
  const app = document.getElementById("app");
  app.innerHTML = "";
  app.style.animation = "none"; void app.offsetWidth; app.style.animation = "";
  document.querySelectorAll(".fab").forEach(e => e.remove());
  photoUrls.forEach(u => URL.revokeObjectURL(u)); photoUrls = [];
  const cur = stack[stack.length - 1];
  if (cur.name !== "gifts") giftsUnlocked = false;

  if (stack.length > 1) tg.BackButton.show(); else tg.BackButton.hide();
  syncChrome();
  // Вне Telegram своей кнопки «назад» нет, поэтому рисуем её сами
  if (stack.length > 1 && !tg.initData) {
    app.append(h("button", { class: "backlink", onclick: back }, ic("back"), "Назад"));
    app.lastChild.firstChild.style.cssText = "width:16px;height:16px";
  }

  const pages = {
    home: renderHome, dates: renderDates, trips: renderTrips, trip: renderTrip, prefs: renderPrefs,
    reasons: renderReasons, coupons: renderCoupons, letters: renderLetters,
    wishes: renderWishes, wish: renderWish, gifts: renderGifts
  };
  (pages[cur.name] || renderHome)(app, cur.param);
  if (cur.name === "home" || cur.name === "trips" || cur.name === "wishes") refreshPhotoCounts();
}
