const desktopQuery = window.matchMedia("(min-width: 761px)");

export function navigateToSection(id, { updateHistory = true } = {}) {
  const section = document.getElementById(id);
  if (!section) return false;
  const top = section.getBoundingClientRect().top + window.scrollY;
  if (updateHistory) history.pushState({ section: id }, "", `#${id}`);
  window.scrollTo({ top, behavior: document.documentElement.dataset.motion === "reduced" ? "instant" : "smooth" });
  return true;
}

export function initNavigation({ onProgress = () => {} } = {}) {
  const header = document.querySelector(".site-header");
  const navLinks = [...document.querySelectorAll("[data-nav]")];
  const sections = [...document.querySelectorAll("[data-section]")];
  const menu = document.querySelector("#mobileMenu");
  const menuButton = document.querySelector("#menuTrigger");
  const menuScrim = document.querySelector("#mobileScrim");
  let wheelTarget = window.scrollY;
  let raf = 0;
  let lastWheel = 0;

  function navigate(id, options) {
    const section = document.getElementById(id);
    if (!section) return false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    wheelTarget = section.getBoundingClientRect().top + window.scrollY;
    lastWheel = 0;
    return navigateToSection(id, options);
  }

  const menuIsOpen = () => menu.classList.contains("open");
  const closeMenu = () => {
    menu.classList.remove("open");
    menuScrim.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation menu");
  };
  const openMenu = () => {
    menu.classList.add("open");
    menuScrim.classList.add("open");
    menu.setAttribute("aria-hidden", "false");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close navigation menu");
    menu.querySelector("a")?.focus();
  };

  function updateActive(id) {
    navLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${id}`;
      if (link.closest(".desktop-nav")) {
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
      if (link.closest(".mobile-menu")) link.classList.toggle("active", active);
    });
  }
  const sectionObserver = new IntersectionObserver((entries) => {
    const active = entries.filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (active) updateActive(active.target.id);
  }, { rootMargin: "-25% 0px -55% 0px", threshold: [0, .15, .35, .6] });
  sections.forEach((section) => sectionObserver.observe(section));

  function updateProgress() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    onProgress(Math.max(0, Math.min(3, (scrollY / max) * 3)));
  }
  addEventListener("scroll", updateProgress, { passive: true });
  addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  function smoothWheel(event) {
    if (!desktopQuery.matches || event.ctrlKey || document.body.classList.contains("modal-open")) return;
    event.preventDefault();
    if (!raf) wheelTarget = window.scrollY;
    wheelTarget = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, wheelTarget + event.deltaY));
    lastWheel = performance.now();
    if (raf) return;
    const tick = () => {
      const current = window.scrollY;
      const next = current + (wheelTarget - current) * .09;
      window.scrollTo(0, Math.abs(wheelTarget - next) < .5 ? wheelTarget : next);
      if (Math.abs(wheelTarget - window.scrollY) > .5 || performance.now() - lastWheel < 120) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        wheelTarget = window.scrollY;
      }
    };
    raf = requestAnimationFrame(tick);
  }
  addEventListener("wheel", smoothWheel, { passive: false });

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.hasAttribute("data-project")) return;
    const id = link.getAttribute("href").slice(1);
    if (!document.getElementById(id)) return;
    event.preventDefault();
    closeMenu();
    navigate(id);
  });
  menuButton.addEventListener("click", () => menuIsOpen() ? closeMenu() : openMenu());
  menuScrim.addEventListener("click", closeMenu);
  addEventListener("keydown", (event) => {
    if (!menuIsOpen()) return;
    if (event.key === "Escape") {
      closeMenu();
      menuButton.focus();
      return;
    }
    if (event.key === "Tab") {
      const focusable = [...menu.querySelectorAll("a[href]")];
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
  addEventListener("popstate", () => {
    const id = location.hash.slice(1);
    if (id) navigate(id, { updateHistory: false });
  });
  desktopQuery.addEventListener("change", () => {
    closeMenu();
    wheelTarget = window.scrollY;
  });
  header.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") header.style.setProperty("--pointer-x", `${event.clientX}px`);
  }, { passive: true });
  if (location.hash && document.getElementById(location.hash.slice(1))) {
    requestAnimationFrame(() => navigate(location.hash.slice(1), { updateHistory: false }));
  }
  return { closeMenu, navigateToSection: navigate };
}
