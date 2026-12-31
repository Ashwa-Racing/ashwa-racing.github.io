"use strict";

const PROGRAMMES = {
  cv: { code: "CV", title: "Combustion", accent: "#e8001d" },
  ev: { code: "EV", title: "Electric", accent: "#3b82f6" },
  hyb: { code: "HYB", title: "Hybrid", accent: "#f59e0b" },
  hyp: { code: "HYP", title: "Hyperloop", accent: "#7c3aed" },
  dv: { code: "DV", title: "Driverless", accent: "#35a7ff" }
};

const nav = document.getElementById("prototype-years");
const grid = document.getElementById("prototype-grid");
const yearTitle = document.getElementById("prototype-active-year");
const yearSummary = document.getElementById("prototype-year-summary");
const newerButton = document.getElementById("prototype-years-newer");
const olderButton = document.getElementById("prototype-years-older");
const projectYears = new Map();

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function titleOf(programme, data, year) {
  return data.title || data.name || data.changes?.[0] || `${programme.title} ${year} prototype`;
}

function cardImagePosition(value) {
  const position = String(value || "center").trim();
  return /^(center|left|right|top|bottom|\d{1,3}%)(\s+(center|left|right|top|bottom|\d{1,3}%))?$/.test(position)
    ? position
    : "center";
}

function specItems(specs = {}) {
  const labelFor = key => key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, character => character.toUpperCase());
  return Object.entries(specs)
    .filter(([key, value]) => key !== "accelerationLabel" && value && value !== "—" && value !== "-")
    .map(([key, value]) => [key === "acceleration" && specs.accelerationLabel ? specs.accelerationLabel : labelFor(key), value]);
}

function sponsorLogoUrl(value) {
  const logo = String(value || "").trim();
  if (!logo) return "";
  if (/^https?:\/\//i.test(logo) || logo.startsWith("/")) return logo;
  const filename = encodeURIComponent(logo);
  return /\.svg$/i.test(logo)
    ? `https://assets.ashwaracing.org/images/sponsors/${filename}`
    : `https://assets.ashwaracing.org/cdn-cgi/image/width=420,format=auto,quality=78/images/sponsors/${filename}`;
}

function sponsorMarkup(sponsors = {}) {
  const tierLabels = {
    executive: "Executive",
    platinum: "Platinum",
    gold: "Gold",
    silver: "Silver",
    technical: "Technical"
  };
  const tierOrder = ["executive", "platinum", "gold", "silver", "technical"];
  const tiers = tierOrder.map(key => ({
    key,
    label: tierLabels[key],
    sponsors: (Array.isArray(sponsors?.[key]) ? sponsors[key] : [])
      .filter(sponsor => sponsor && (sponsor.name || sponsor.logo))
  })).filter(tier => tier.sponsors.length);

  if (!tiers.length) {
    return `<section class="prototype-sponsors"><h4>Season partners</h4><p class="prototype-sponsors-empty">Partner details coming soon.</p></section>`;
  }

  function tierMarkupFor({ label, sponsors: tierSponsors, key }) {
    const items = tierSponsors.map(sponsor => {
      const name = esc(sponsor.name || "Project partner");
      const logo = sponsor.logo
        ? `<img class="footer-sponsor-logo" src="${esc(sponsorLogoUrl(sponsor.logo))}" alt="${name}" loading="lazy" decoding="async">`
        : `<span class="footer-sponsor-fallback">${name}</span>`;
      const item = sponsor.url
        ? `<a href="${esc(sponsor.url)}" target="_blank" rel="noopener noreferrer" aria-label="${name}">${logo}</a>`
        : `<span aria-label="${name}">${logo}</span>`;
      return `<div class="footer-sponsor-partner footer-sponsor-partner--${key}">${item}</div>`;
    }).join("");
    const listClass = key === "technical" ? "footer-sponsor-partner-grid" : "prototype-sponsor-tier-list";
    return `<section class="footer-sponsor-tier footer-sponsor-tier--${key} prototype-sponsor-tier" aria-label="${esc(label)} sponsors"><div class="${listClass}">${items}</div></section>`;
  }

  const premium = tiers.filter(tier => tier.key === "executive" || tier.key === "platinum").map(tierMarkupFor).join("");
  const standard = tiers.filter(tier => tier.key !== "executive" && tier.key !== "platinum").map(tierMarkupFor).join("");
  return `<section class="prototype-sponsors"><h4>Season partners</h4>${premium ? `<div class="prototype-sponsor-premium">${premium}</div>` : ""}${standard ? `<div class="prototype-sponsor-standard">${standard}</div>` : ""}</section>`;
}

function projectCard(project, year, index) {
  const { programme, data } = project;
  const title = titleOf(programme, data, year);
  const listedImages = Array.isArray(data.images) ? data.images.filter(Boolean) : [];
  const fallbackImage = data.image || "";
  const images = listedImages.length ? listedImages : (fallbackImage ? [fallbackImage] : []);
  const image = images[0] || "";
  const imagePosition = cardImagePosition(data.cardImagePosition);
  const video = typeof data.video === "string" ? data.video : data.video?.src || "";
  const photosMarkup = images.length
    ? `<div class="prototype-image-track" data-active-index="0" aria-label="${esc(title)} photos">${images.map((src, imageIndex) => `<img src="${esc(src)}" alt="${esc(title)}${images.length > 1 ? ` photo ${imageIndex + 1} of ${images.length}` : ""}" style="object-position:${imagePosition}" loading="lazy" decoding="async">`).join("")}</div>${images.length > 1 ? `<button class="prototype-image-arrow prototype-image-arrow--previous" type="button" data-image-step="-1" aria-label="Previous ${esc(title)} photo">&#8592;</button><button class="prototype-image-arrow prototype-image-arrow--next" type="button" data-image-step="1" aria-label="Next ${esc(title)} photo">&#8594;</button><span class="prototype-image-count" aria-live="polite">01 / ${String(images.length).padStart(2, "0")}</span>` : ""}`
    : `<div class="prototype-image-empty">ASHWA RACING · ${esc(year)}</div>`;
  const mediaMarkup = `${photosMarkup}${video ? `<video class="prototype-card-video" preload="none" playsinline poster="${esc(image)}" style="object-position:${imagePosition}" aria-label="${esc(title)} video" hidden></video><button class="prototype-video-trigger" type="button" data-video-src="${esc(video)}" aria-label="Load video for ${esc(title)}">Load video</button><button class="prototype-video-back" type="button" hidden>Back to photos</button><span class="prototype-video-status" aria-live="polite"></span>` : ""}`;
  const specs = specItems(data.specs);
  const changes = (data.changes || []).slice(1);
  const results = data.eventResults || [];
  const achievements = data.achievements || [];
  const technicalDetails = data.technicalDetails || {};
  const stats = specs.map(([label, value]) =>
    `<div class="prototype-stat"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`
  ).join("");
  const resultsMarkup = results.length
    ? `<details class="prototype-detail" open><summary>Event results <span>${results.length}</span></summary><div class="prototype-results"><table><tbody>${results.map(result => `<tr><th scope="row">${esc(result.event)}</th><td>${esc(result.result)}</td></tr>`).join("")}</tbody></table></div></details>`
    : "";
  const achievementsMarkup = achievements.length
    ? `<section class="prototype-achievements"><h4>Achievements</h4><ul>${achievements.map(achievement => `<li>${esc(achievement)}</li>`).join("")}</ul></section>`
    : "";
  const technicalMarkup = Object.keys(technicalDetails).length
    ? `<details class="prototype-detail"><summary>Technical details <span>${Object.keys(technicalDetails).length} systems</span></summary><div class="prototype-technical">${Object.entries(technicalDetails).map(([category, details]) => `<section><h4>${esc(category)}</h4><ul>${(Array.isArray(details) ? details : [details]).map(detail => `<li>${esc(detail)}</li>`).join("")}</ul></section>`).join("")}</div></details>`
    : "";

  return `<article class="prototype-card" style="--prototype-accent:${programme.accent};--prototype-order:${index}">
    <div class="prototype-card-image">
      ${mediaMarkup}
      <span class="prototype-card-code">${esc(programme.code)} · ${esc(year)}</span>
    </div>
    <div class="prototype-card-body">
      <header class="prototype-card-heading"><p>${esc(programme.title)} prototype</p><h3>${esc(title)}</h3></header>
      ${data.badge ? `<p class="prototype-badge">${esc(data.badge)}</p>` : ""}
      ${stats ? `<div class="prototype-stats">${stats}</div>` : ""}
      ${data.desc ? `<p class="prototype-description">${esc(data.desc)}</p>` : ""}
      ${changes.length ? `<ul class="prototype-highlights">${changes.map(change => `<li>${esc(change)}</li>`).join("")}</ul>` : ""}
      ${achievementsMarkup}
      ${resultsMarkup}
      ${technicalMarkup}
      ${sponsorMarkup(data.sponsors)}
    </div>
  </article>`;
}

function renderYear(year, updateUrl = true) {
  const projects = projectYears.get(String(year));
  if (!projects) return;

  yearTitle.textContent = year;
  yearSummary.textContent = `${projects.length} ${projects.length === 1 ? "project" : "projects"} in this season`;
  grid.classList.toggle("has-single-project", projects.length === 1);
  grid.innerHTML = projects.map((project, index) => projectCard(project, year, index)).join("");

  nav.querySelectorAll("[data-year]").forEach(button => {
    const active = button.dataset.year === String(year);
    button.classList.toggle("is-active", active);
    if (active) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
    if (active) button.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  });

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set("year", year);
    history.pushState({ year: String(year) }, "", url);
  }
}

function updateYearArrows() {
  if (!nav || !newerButton || !olderButton) return;
  const maxScroll = nav.scrollWidth - nav.clientWidth;
  const canGoNewer = nav.scrollLeft > 4;
  const canGoOlder = maxScroll - nav.scrollLeft > 4;
  newerButton.disabled = !canGoNewer;
  olderButton.disabled = !canGoOlder;
  newerButton.hidden = maxScroll <= 4;
  olderButton.hidden = maxScroll <= 4;
}

function handleCardMediaClick(event) {
  const imageButton = event.target.closest(".prototype-image-arrow");
  if (imageButton && grid.contains(imageButton)) {
    const track = imageButton.closest(".prototype-card-image").querySelector(".prototype-image-track");
    if (!track) return;
    const count = track.children.length;
    const index = Number(track.dataset.activeIndex || 0);
    const nextIndex = (index + Number(imageButton.dataset.imageStep) + count) % count;
    track.dataset.activeIndex = String(nextIndex);
    const countLabel = track.closest(".prototype-card-image").querySelector(".prototype-image-count");
    if (countLabel) countLabel.textContent = `${String(nextIndex + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;
    track.scrollTo({ left: nextIndex * track.clientWidth, behavior: "smooth" });
    return;
  }

  const backButton = event.target.closest(".prototype-video-back");
  if (backButton && grid.contains(backButton)) {
    const media = backButton.closest(".prototype-card-image");
    const video = media.querySelector(".prototype-card-video");
    const photoElements = media.querySelectorAll(".prototype-image-track, .prototype-image-empty, .prototype-image-arrow, .prototype-image-count");
    const trigger = media.querySelector(".prototype-video-trigger");
    const status = media.querySelector(".prototype-video-status");
    video.pause();
    video.controls = false;
    video.hidden = true;
    video.removeAttribute("src");
    video.load();
    photoElements.forEach(element => { element.hidden = false; });
    trigger.hidden = false;
    trigger.disabled = false;
    trigger.dataset.state = "idle";
    trigger.textContent = "Load video";
    backButton.hidden = true;
    status.textContent = "";
    return;
  }

  const button = event.target.closest(".prototype-video-trigger");
  if (!button || !grid.contains(button)) return;

  const media = button.closest(".prototype-card-image");
  const video = media.querySelector(".prototype-card-video");
  const status = media.querySelector(".prototype-video-status");
  if (!video || button.disabled) return;

  if (button.dataset.state === "ready") {
    button.hidden = true;
    video.controls = true;
    status.textContent = "";
    video.play().catch(() => {
      button.hidden = false;
      button.textContent = "Play video";
      status.textContent = "Tap play to start the video.";
    });
    return;
  }

  if (button.dataset.state === "buffering") return;
  button.dataset.state = "buffering";
  button.disabled = true;
  button.textContent = "Buffering…";
  video.hidden = false;
  media.querySelectorAll(".prototype-image-track, .prototype-image-empty, .prototype-image-arrow, .prototype-image-count").forEach(element => { element.hidden = true; });
  media.querySelector(".prototype-video-back").hidden = false;
  status.textContent = "Buffering video…";

  video.addEventListener("canplay", () => {
    if (video.hidden) return;
    button.dataset.state = "ready";
    button.disabled = false;
    button.textContent = "Play video";
    status.textContent = "Video ready";
  }, { once: true });
  video.addEventListener("error", () => {
    if (video.hidden) return;
    button.dataset.state = "error";
    button.disabled = false;
    button.textContent = "Try again";
    status.textContent = "Video could not be loaded.";
  }, { once: true });

  video.preload = "auto";
  video.src = button.dataset.videoSrc;
  video.load();
}

grid.addEventListener("click", handleCardMediaClick);
grid.addEventListener("scroll", event => {
  const track = event.target;
  if (!track.matches?.(".prototype-image-track")) return;
  const index = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  track.dataset.activeIndex = String(index);
  const count = track.closest(".prototype-card-image").querySelector(".prototype-image-count");
  if (count) count.textContent = `${String(index + 1).padStart(2, "0")} / ${String(track.children.length).padStart(2, "0")}`;
}, true);

function buildArchive(data) {
  const order = ["cv", "ev", "hyb", "dv", "hyp"];
  for (const key of order) {
    const rawProgramme = data[key];
    const identity = PROGRAMMES[key];
    if (!rawProgramme || !identity) continue;
    for (const [year, season] of Object.entries(rawProgramme.years || {})) {
      if (season.hidden) continue;
      const projects = projectYears.get(year) || [];
      projects.push({ programme: { ...identity, title: rawProgramme.title || identity.title }, data: season });
      projectYears.set(year, projects);
    }
  }

  const years = [...projectYears.keys()].sort((a, b) => Number(b) - Number(a));
  nav.innerHTML = years.map(year => {
    const projects = projectYears.get(year);
    const names = projects.map(project => titleOf(project.programme, project.data, year).split(/\s[—–-]\s/)[0].trim());
    const name = names.join(" + ");
    return `<button class="prototype-year" type="button" data-year="${esc(year)}" aria-label="${esc(year)}: ${esc(name)}"><span class="prototype-year-projects">${esc(name)}</span><span class="prototype-year-number">${esc(year)}</span></button>`;
  }).join("");

  nav.querySelectorAll("[data-year]").forEach(button => {
    button.addEventListener("click", () => renderYear(button.dataset.year));
  });
  nav.addEventListener("scroll", updateYearArrows, { passive: true });
  newerButton?.addEventListener("click", () => nav.scrollBy({ left: -nav.clientWidth * 0.72, behavior: "smooth" }));
  olderButton?.addEventListener("click", () => nav.scrollBy({ left: nav.clientWidth * 0.72, behavior: "smooth" }));
  window.addEventListener("resize", updateYearArrows);
  requestAnimationFrame(updateYearArrows);

  const requestedYear = new URLSearchParams(window.location.search).get("year");
  const initialYear = projectYears.has(requestedYear) ? requestedYear : years[0];
  renderYear(initialYear, false);
  window.addEventListener("popstate", () => {
    const year = new URLSearchParams(window.location.search).get("year");
    if (projectYears.has(year)) renderYear(year, false);
  });
}

fetch("/assets/data/projects.json")
  .then(response => {
    if (!response.ok) throw new Error(`Could not load project archive (${response.status})`);
    return response.json();
  })
  .then(buildArchive)
  .catch(error => {
    console.error(error);
    yearSummary.textContent = "The project archive could not be loaded.";
  });
