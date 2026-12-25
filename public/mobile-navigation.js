const mobileNavigation = document.querySelector("[data-mobile-navigation]");
const mobileToggle = mobileNavigation?.querySelector("summary");

if (mobileNavigation && mobileToggle) {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !mobileNavigation.open) return;
    event.preventDefault();
    mobileNavigation.open = false;
    mobileToggle.focus();
  });

  document.addEventListener("pointerdown", (event) => {
    if (mobileNavigation.open && !mobileNavigation.contains(event.target)) {
      mobileNavigation.open = false;
    }
  });

  window.addEventListener("pagehide", () => {
    mobileNavigation.open = false;
  });
}
