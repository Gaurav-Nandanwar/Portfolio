export function initAnimations() {
  const reducedQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .12, rootMargin: "0px 0px -5% 0px" });
  document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

  const glow = document.querySelector(".cursor-glow");
  let pointerFrame = 0;
  let pointer = null;
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || reducedQuery.matches) return;
    pointer = event;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      glow.style.opacity = ".8";
      glow.style.transform = `translate(${pointer.clientX - 130}px,${pointer.clientY - 130}px)`;
      pointerFrame = 0;
    });
  }, { passive: true });
  addEventListener("pointerleave", () => { glow.style.opacity = "0"; });

  document.querySelectorAll(".magnetic").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || reducedQuery.matches) return;
      const rect = button.getBoundingClientRect();
      const dx = (event.clientX - rect.left - rect.width / 2) * .09;
      const dy = (event.clientY - rect.top - rect.height / 2) * .12;
      button.style.transform = `translate(${dx}px,${dy}px)`;
    });
    button.addEventListener("pointerleave", () => { button.style.transform = ""; });
  });
}

export function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeoutId);
  showToast.timeoutId = setTimeout(() => toast.classList.remove("show"), 3600);
}

export function highlightSkill(skill) {
  const matching = [...document.querySelectorAll("[data-skill]")].filter((el) =>
    el.dataset.skill.toLowerCase() === skill.toLowerCase(),
  );
  const target = matching.find((el) => el.classList.contains("skill-item")) || matching[0];
  if (!target) {
    showToast(`“${skill}” is part of the project details.`);
    return;
  }
  const card = target.closest(".skill-card");
  if (card) {
    card.classList.add("is-highlighted");
    card.scrollIntoView({ behavior: document.documentElement.dataset.motion === "reduced" ? "instant" : "smooth", block: "center" });
    setTimeout(() => card.classList.remove("is-highlighted"), 2200);
  } else {
    showToast(`Explore ${skill} in the Skills section.`);
  }
}
