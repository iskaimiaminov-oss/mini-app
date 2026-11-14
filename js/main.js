// =====================================================================
//   СТАРТ
// =====================================================================
applyBackground();
render();
startSync();
try { if (!localStorage.getItem("welcomed_v1")) showWelcome(); } catch (e) { showWelcome(); }
