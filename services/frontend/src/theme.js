const KEY = "mv_theme";

function applyTheme(mode) {
  const resolved = mode === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content", resolved === "dark" ? "#101113" : "#ffffff"
  );
  return resolved;
}

export function initTheme() {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  function sync() {
    let saved;
    try { saved = localStorage.getItem(KEY); } catch { /* No persistent storage */ }
    if (saved === "dark" || saved === "light") return applyTheme(saved);
    return applyTheme(media.matches ? "dark" : "light");
  }
  media.addEventListener("change", sync);
  return sync();
}

export function toggleTheme(current) {
  const next = applyTheme(current === "dark" ? "light" : "dark");
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Без доступа к хранилищу тема действует до перезагрузки.
  }
  return next;
}
