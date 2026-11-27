import { portfolioConfig } from "./config.js";

export const projects = [
  {
    id: "bansal-academy",
    title: "Bansal Academy's Parent App",
    category: "Mobile",
    date: "03/2025",
    type: "React Native CLI Live Project",
    status: "GitHub repository",
    cover: "cover-bansal",
    description: "A cross-platform parent engagement application connecting families with school activity and student progress.",
    technologies: ["React Native", "MongoDB", "Push notifications"],
    features: ["Attendance and academic progress visibility", "Assignments for parents and students", "Parent–teacher communication", "Push notifications"],
    github: "https://github.com/Gaurav-Nandanwar/Bansal-Academy-s-Parent-App",
    liveUrl: "",
  },
  {
    id: "finewood-hr",
    title: "FineWood Furnitures & AGlobia Furnitures HR App",
    category: "Mobile",
    date: "03/2024",
    type: "React Native CLI Live Project",
    status: "GitHub repository",
    cover: "cover-finewood",
    description: "A role-based HR mobile app for furniture businesses, supporting employee workflows and secure access to company services.",
    technologies: ["React Native", "API integration"],
    features: ["Role-based authentication and profile management", "Attendance tracking and leave management", "Inquiry handling and file management", "Responsive navigation, real-time updates and exportable reports", "Performance optimization"],
    github: "https://github.com/Gaurav-Nandanwar/FineWood-Furnitures-and-AGlobia-Furnitures-HR-App",
    liveUrl: "",
  },
  {
    id: "school-staff-parent",
    title: "School Staff & Parent App",
    category: "Mobile",
    date: "06/2025",
    type: "React Native CLI Live Project",
    status: "GitHub repository",
    cover: "cover-school",
    description: "A school management app serving staff and parent workflows, with tools for classroom operations and family communication.",
    technologies: ["React Native", "JWT", "MongoDB"],
    features: ["Attendance tracking and lesson planning", "Fee management and communication tools", "JWT authentication", "MongoDB-backed workflows and offline sync", "Responsive UI and workflow optimization"],
    github: "https://github.com/Gaurav-Nandanwar/School-Staff-And-Parent-App",
    liveUrl: "",
  },
];

const filters = ["All", "Mobile", "Frontend", "Full Stack", "Other"];
let activeFilter = "All";
let query = "";
let modal;
let onSkill = () => {};

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

function visibleProjects() {
  const search = query.trim().toLowerCase();
  return projects.filter((project) => {
    const matchesFilter = activeFilter === "All" || project.category === activeFilter;
    const content = [project.title, project.description, project.type, ...project.technologies, ...project.features].join(" ").toLowerCase();
    return matchesFilter && (!search || content.includes(search));
  });
}

function renderFilters(root) {
  root.innerHTML = filters.map((filter) =>
    `<button class="filter-chip${activeFilter === filter ? " active" : ""}" type="button" aria-pressed="${activeFilter === filter}" data-filter="${escapeHtml(filter)}">${escapeHtml(filter)}</button>`,
  ).join("");
}

function renderCards(root) {
  const visible = visibleProjects();
  if (!visible.length) {
    root.innerHTML = `<div class="empty-projects"><p>No projects match this search.</p><button class="text-link" type="button" data-clear-search>Clear search <span>↗</span></button></div>`;
    root.querySelector("[data-clear-search]")?.addEventListener("click", () => {
      query = "";
      document.querySelector("#projectSearch").value = "";
      renderCards(root);
    });
    return;
  }
  root.innerHTML = visible.map((project, index) => `
    <article class="project-card reveal in-view" style="transition-delay:${index * 70}ms">
      <a class="project-open project-open-main" href="#projectModal" data-project="${project.id}" aria-label="View details for ${escapeHtml(project.title)}">
        <div class="project-cover ${project.cover}" aria-hidden="true">
          <div class="device"><div class="device-line"></div><div class="device-line short"></div><div class="device-block"></div><div class="device-line"></div><div class="device-line short"></div><div class="device-circles"><i></i><i></i><i></i></div></div>
          <span class="project-cover-label">Mobile product · ${escapeHtml(project.date)}</span>
        </div>
        <div class="project-info">
          <div class="project-meta"><span class="project-type">${escapeHtml(project.category)} / Live work</span><span>${escapeHtml(project.date)}</span></div>
          <h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.description)}</p>
        </div>
      </a>
      <div class="project-bottom"><div class="skill-tags">${project.technologies.slice(0, 3).map((tech) => `<button class="tag skill-link" type="button" data-skill="${escapeHtml(tech)}">${escapeHtml(tech)}</button>`).join("")}</div><button class="project-open project-arrow" type="button" data-project="${project.id}" aria-label="Open ${escapeHtml(project.title)} details">↗</button></div>
    </article>
  `).join("");
  root.querySelectorAll(".project-open").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      openProject(button.dataset.project);
    });
  });
  root.querySelectorAll("[data-skill]").forEach((tag) => tag.addEventListener("click", (event) => {
    event.stopPropagation();
    onSkill(tag.dataset.skill);
  }));
}

function populateModal(project) {
  modal.querySelector("#modalTitle").textContent = project.title;
  modal.querySelector("#modalMeta").textContent = `${project.type} · ${project.date}`;
  modal.querySelector("#modalDescription").textContent = project.description;
  const cover = modal.querySelector(".modal-cover");
  cover.className = `modal-cover project-cover ${project.cover}`;
  cover.innerHTML = `<div class="device" aria-hidden="true"><div class="device-line"></div><div class="device-line short"></div><div class="device-block"></div><div class="device-line"></div><div class="device-line short"></div><div class="device-circles"><i></i><i></i><i></i></div></div><span class="project-cover-label">${escapeHtml(project.status)}</span>`;
  modal.querySelector("#modalFeatures").innerHTML = project.features.map((feature) => `<li>${escapeHtml(feature)}</li>`).join("");
  const techRoot = modal.querySelector("#modalTech");
  techRoot.innerHTML = project.technologies.map((tech) => `<button class="tag skill-link" type="button" data-skill="${escapeHtml(tech)}">${escapeHtml(tech)}</button>`).join("");
  techRoot.querySelectorAll("[data-skill]").forEach((tag) => tag.addEventListener("click", () => {
    closeProject();
    onSkill(tag.dataset.skill);
  }));
  const links = modal.querySelector("#modalLinks");
  links.innerHTML = "";
  if (project.github) links.insertAdjacentHTML("beforeend", `<a class="button button-glass" href="${escapeHtml(project.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`);
  if (project.liveUrl) links.insertAdjacentHTML("beforeend", `<a class="button button-primary" href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">Live demo ↗</a>`);
  if (!project.github && !project.liveUrl) links.innerHTML = `<span class="private-label">${escapeHtml(project.status)}</span>`;
}

export function openProject(projectId) {
  const project = projects.find((item) => item.id === projectId);
  if (!project || !modal) return;
  populateModal(project);
  modal.showModal();
  document.body.classList.add("modal-open");
}

export function closeProject() {
  if (!modal?.open) return;
  modal.close();
  document.body.classList.remove("modal-open");
}

export function filterProjects(filter) {
  if (filters.includes(filter)) activeFilter = filter;
  const chips = document.querySelector(".project-filters");
  const root = document.querySelector("#projectsGrid");
  if (chips && root) {
    renderFilters(chips);
    renderCards(root);
  }
}

export function initProjects({ highlightSkill = () => {} } = {}) {
  onSkill = highlightSkill;
  modal = document.querySelector("#projectModal");
  const chips = document.querySelector(".project-filters");
  const root = document.querySelector("#projectsGrid");
  renderFilters(chips);
  renderCards(root);
  chips.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (button) filterProjects(button.dataset.filter);
  });
  document.querySelector("#projectSearch").addEventListener("input", (event) => {
    query = event.target.value;
    renderCards(root);
  });
  modal.querySelectorAll("[data-modal-close]").forEach((element) => element.addEventListener("click", closeProject));
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeProject();
  });
  modal.addEventListener("close", () => document.body.classList.remove("modal-open"));
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.open) closeProject();
  });
}
