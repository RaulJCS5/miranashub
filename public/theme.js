(() => {
  const root = document.documentElement;
  const key = "miranas.appearance";
  const scheme = document.querySelector('meta[name="color-scheme"]');
  const themeColors = document.querySelectorAll("meta[data-theme-color]");
  let picker;

  function apply(value) {
    const preference = value === "light" || value === "dark" ? value : "system";
    root.dataset.theme = preference;
    scheme?.setAttribute(
      "content",
      preference === "system" ? "light dark" : preference,
    );
    for (const meta of themeColors) {
      const mode = meta.dataset.themeColor;
      const media =
        preference === "system"
          ? `(prefers-color-scheme: ${mode})`
          : preference === mode
            ? "all"
            : "not all";
      meta.setAttribute("media", media);
    }
    if (picker) picker.value = preference;
  }

  let stored;
  try {
    stored = localStorage.getItem(key);
  } catch {
    // O esquema nativo continua disponível sem armazenamento.
  }
  apply(stored);

  document.addEventListener("DOMContentLoaded", () => {
    picker = document.querySelector("[data-theme-select]");
    if (!picker) return;
    picker.value = root.dataset.theme;
    picker.addEventListener("change", () => {
      apply(picker.value);
      try {
        localStorage.setItem(key, picker.value);
      } catch {
        // Mantém a escolha nesta página quando não é possível guardá-la.
      }
    });
    picker.closest("[data-theme-picker]").hidden = false;
  });

  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
})();
