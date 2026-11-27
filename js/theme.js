const THEME_KEY = "portfolio-theme";
const MOTION_KEY = "portfolio-motion";
let closeSettings = () => {};

function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn(`Could not read the saved ${key} preference.`, error);
    return null;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.warn(`Could not save the ${key} preference.`, error);
  }
}

function setPressed(root, value) {
  root.querySelectorAll("button[data-value]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.value === value));
  });
}

export function getMotionPreference() {
  const saved = readPreference(MOTION_KEY);
  if (["full", "reduced"].includes(saved)) return saved;
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduced" : "full";
}

export function initTheme({ onMotionChange = () => {} } = {}) {
  const root = document.documentElement;
  const drawer = document.querySelector("#settingsDrawer");
  const scrim = document.querySelector("#settingsScrim");
  const triggers = document.querySelectorAll(".settings-trigger");
  const closeButton = document.querySelector(".drawer-close");
  const themeOptions = document.querySelector("#themeOptions");
  const motionOptions = document.querySelector("#motionOptions");

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    savePreference(THEME_KEY, theme);
    setPressed(themeOptions, theme);
  };
  const applyMotion = (motion, persist = true) => {
    root.dataset.motion = motion;
    if (persist) savePreference(MOTION_KEY, motion);
    window.portfolioMotionReduced = motion === "reduced";
    setPressed(motionOptions, motion);
    onMotionChange(motion === "reduced");
  };
  const open = () => {
    drawer.classList.add("open");
    scrim.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    triggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "true"));
    closeButton.focus();
  };
  closeSettings = () => {
    drawer.classList.remove("open");
    scrim.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    triggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
  };

  const savedTheme = readPreference(THEME_KEY);
  const theme = ["light", "dark", "system"].includes(savedTheme) ? savedTheme : "light";
  const motionSaved = readPreference(MOTION_KEY);
  const motion = ["full", "reduced"].includes(motionSaved) ? motionSaved : getMotionPreference();
  applyTheme(theme);
  applyMotion(motion, motionSaved !== null);

  triggers.forEach((trigger) => trigger.addEventListener("click", open));
  closeButton.addEventListener("click", closeSettings);
  scrim.addEventListener("click", closeSettings);
  themeOptions.addEventListener("click", (event) => {
    const option = event.target.closest("[data-value]");
    if (option) applyTheme(option.dataset.value);
  });
  motionOptions.addEventListener("click", (event) => {
    const option = event.target.closest("[data-value]");
    if (option) applyMotion(option.dataset.value);
  });
  addEventListener("keydown", (event) => {
    if (!drawer.classList.contains("open")) return;
    if (event.key === "Escape") {
      closeSettings();
      document.querySelector(".settings-trigger").focus();
      return;
    }
    if (event.key === "Tab") {
      const focusable = [...drawer.querySelectorAll("button:not(:disabled)")];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (root.dataset.theme === "system") root.dataset.theme = "system";
  });
  const reducedQuery = matchMedia("(prefers-reduced-motion: reduce)");
  reducedQuery.addEventListener("change", (event) => {
    if (!["full", "reduced"].includes(readPreference(MOTION_KEY))) {
      applyMotion(event.matches ? "reduced" : "full", false);
    }
  });
}

export function closeSettingsDrawer() {
  closeSettings();
}
