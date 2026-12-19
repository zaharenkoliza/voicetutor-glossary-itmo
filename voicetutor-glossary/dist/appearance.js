(() => {
  let saved;
  try { saved = localStorage.getItem("voicetutor-appearance"); } catch {}
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = saved === "light" || saved === "dark" ? saved : (dark ? "dark" : "light");
})();
