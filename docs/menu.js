/* The Layers menu opens without a script. This closes it again: on Escape, on a click elsewhere, or when the keyboard moves on. */
(() => {
  const menu = document.querySelector(".menu"), button = menu.querySelector("summary");
  addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.open) { menu.open = false; button.focus(); } });
  addEventListener("pointerdown", (e) => { if (!menu.contains(e.target)) menu.open = false; });
  menu.addEventListener("focusout", (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
  addEventListener("pageshow", (e) => { if (e.persisted) menu.open = false; });
})();
