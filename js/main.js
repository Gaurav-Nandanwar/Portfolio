import { portfolioConfig, skillGroups, education, preloaderConfig } from "./config.js";
import { initNavigation } from "./navigation.js";
import { highlightSkill, initAnimations, showToast } from "./animations.js";
import { initProjects } from "./projects.js?v=2";
import { initContact } from "./contact.js";
import { initTheme } from "./theme.js";
import { initThreeScene, setSceneMotionReduced, setSceneProgress, startScene } from "./three-scene.js";
import { mountWordsPreloader } from "./words-preloader.js";

function renderSkills() {
  const filters = document.querySelector(".skill-filters");
  const grid = document.querySelector("#skillsGrid");
  const categories = ["All", ...skillGroups.map((group) => group.category)];
  let selected = "All";

  const render = () => {
    filters.innerHTML = categories.map((category) =>
      `<button class="filter-chip${category === selected ? " active" : ""}" type="button" aria-pressed="${category === selected}" data-skill-filter="${category}">${category}</button>`,
    ).join("");
    const visible = skillGroups.filter((group) => selected === "All" || group.category === selected);
    grid.innerHTML = visible.map((group) => `
      <article class="skill-card reveal in-view">
        <span class="skill-card-index">CAPABILITY / ${String(skillGroups.indexOf(group) + 1).padStart(2, "0")}</span>
        <h3>${group.category}</h3>
        <div class="skill-tags">${group.items.map((skill) => `<button class="tag skill-item" type="button" data-skill="${skill}">${skill}</button>`).join("")}</div>
      </article>
    `).join("");
    grid.querySelectorAll(".skill-item").forEach((button) => button.addEventListener("click", () => highlightSkill(button.dataset.skill)));
    if (selected !== "All") grid.querySelectorAll(".skill-card").forEach((card, index) => {
      card.style.animation = `modalIn .35s var(--ease) ${index * 45}ms both`;
    });
  };
  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-skill-filter]");
    if (!button) return;
    selected = button.dataset.skillFilter;
    render();
  });
  render();
}

function renderEducation() {
  document.querySelector("#educationList").innerHTML = education.map((item, index) => `
    <article class="education-card reveal in-view">
      <span class="mono-label">EDUCATION / ${String(index + 1).padStart(2, "0")} · ${item.label}</span>
      <h3>${item.title}</h3><p>${item.school}</p><strong>${item.result}</strong>
    </article>
  `).join("");
}

function renderSocialLinks() {
  const socialRoot = document.querySelector("#socialLinks");
  const socialLabels = { linkedin: "LinkedIn", github: "GitHub", instagram: "Instagram" };
  socialRoot.innerHTML = Object.entries(portfolioConfig.social)
    .filter(([, url]) => Boolean(url))
    .map(([network, url]) => `<a class="social-link" href="${url}" target="_blank" rel="noopener noreferrer">${socialLabels[network]} ↗</a>`)
    .join("");
}

function renderConfiguredContent() {
  document.querySelectorAll("[data-config]").forEach((element) => {
    const key = element.dataset.config;
    if (key in portfolioConfig) element.textContent = portfolioConfig[key];
  });
  document.querySelectorAll("[data-experience]").forEach((element) => {
    const key = element.dataset.experience;
    if (key in portfolioConfig.experience) element.textContent = portfolioConfig.experience[key];
  });
  document.querySelector(".experience-date").textContent = portfolioConfig.experience.dates;
  document.querySelector(".experience-location").textContent = portfolioConfig.experience.location;
}

async function setupResume() {
  const button = document.querySelector("[data-resume]");
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const response = await fetch(portfolioConfig.resumeUrl, { method: "HEAD" });
      if (!response.ok) {
        showToast("Resume PDF not found. Place it at assets/Gaurav-Nandanwar-Resume.pdf.");
        return;
      }
      const link = document.createElement("a");
      link.href = portfolioConfig.resumeUrl;
      link.download = "Gaurav-Nandanwar-Resume.pdf";
      document.body.append(link);
      link.click();
      link.remove();
    } catch (error) {
      console.warn("Resume availability check failed.", error);
      showToast("Could not check the resume file. Run the site locally and add the PDF under assets/.");
    } finally {
      button.disabled = false;
    }
  });
}

function initExperience() {
  initTheme({ onMotionChange: setSceneMotionReduced });
  let preloaderComplete = false;
  let sceneAvailable = false;
  mountWordsPreloader({
    root: document.querySelector("#wordsPreloader"),
    ...preloaderConfig,
    onComplete: () => {
      preloaderComplete = true;
      document.body.classList.add("ready");
      if (sceneAvailable) startScene();
    },
  });
  initAnimations();
  const navigation = initNavigation({ onProgress: setSceneProgress });
  renderConfiguredContent();
  renderSkills();
  renderEducation();
  renderSocialLinks();
  initProjects({ highlightSkill });
  initContact();
  setupResume();

  window.navigateToSection = navigation.navigateToSection;
  window.openProject = (id) => import("./projects.js").then(({ openProject }) => openProject(id));
  window.closeProject = () => import("./projects.js").then(({ closeProject }) => closeProject());
  window.filterProjects = (filter) => import("./projects.js").then(({ filterProjects }) => filterProjects(filter));

  const scenePromise = initThreeScene();
  scenePromise.then((result) => {
    if (!result.available) {
      document.body.classList.add("no-webgl");
      return;
    }
    sceneAvailable = true;
    if (preloaderComplete) startScene();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initExperience, { once: true });
} else {
  initExperience();
}
