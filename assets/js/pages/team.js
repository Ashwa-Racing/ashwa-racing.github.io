"use strict";

// ─── Data ─────────────────────────────────────────────────────
// Filled from team.json before the page is built.
const TEAM_URL = "/assets/data/team.json";
let teamData = [];

async function loadTeam() {
  const response = await fetch(TEAM_URL);

  if (!response.ok) {
    throw new Error(`Failed to load team: ${response.status}`);
  }

  const data = await response.json();

  // Fill in anything a hand-edited or freshly synced entry might be missing,
  // so a single sparse entry can't break the whole page.
  return data.map(m => ({
    ...m,
    year:       String(m.year ?? ""),
    roles:      m.roles && m.roles.length ? m.roles : ["Member"],
    subsystem:  [...new Set((m.subsystem || []).map(label =>
      ["Steering", "Finance", "Steering & Finance"].includes(label) ? "Steering & Finance" : label
    ))],
    social:     m.social || {},
    experience: m.experience || ""
  }));
}

// Start fetching as soon as this deferred script runs.
const teamReady = loadTeam().catch(err => {
  console.error(err);
  return null;
});

// ─── State ────────────────────────────────────────────────────
// Initialised to null; set properly on first render from dynamic year list
let activeYear      = null;
const SUBSYSTEM_TITLES = {
  "Leads": "Leadership",
  "Aero": "Aerodynamics",
  "Aerodynamics": "Aerodynamics",
  "Brakes": "Brakes & Logistics",
  "Chassis": "Chassis & Workshop Management",
  "Drivetrain": "Drivetrain & Human Resources",
  "Electrical": "Electrical & Testing",
  "Steering": "Steering & Finance",
  "Finance": "Steering & Finance",
  "Suspension": "Suspension & Admin",
  "SMP": "Sponsorship, Marketing & Public Relations",
  "Sponsorship": "Sponsorship, Marketing & Public Relations",
  "Marketing & Public Relations": "Sponsorship, Marketing & Public Relations",
  "Engine systems": "Engine"
};
const SUBSYSTEM_ORDER = ["Leadership", "Aerodynamics", "Brakes & Logistics", "Chassis & Workshop Management", "Drivetrain & Human Resources", "Electrical & Testing", "Steering & Finance", "Suspension & Admin", "IT", "Sponsorship, Marketing & Public Relations", "Engine"];
const profileParams = new URLSearchParams(window.location.search);
const profileName = profileParams.get("member");
const profileYear = profileParams.get("year");
let profileDialog = null;

// ─── DOM refs ──────────────────────────────────────────────────
const grid        = document.getElementById("member-profiles-grid");
const countEl     = document.getElementById("member-count");
const rosterHeading = document.getElementById("roster-heading");
const yearFilter  = document.getElementById("year-filter");

const PROFILE_BASE           = "https://assets.ashwaracing.org/images/team/members/";
const DEFAULT_PROFILE_IMAGE  = "https://assets.ashwaracing.org/images/team/default.webp";

// ─── Role Classification ───────────────────────────────────────
// Returns the highest-authority role class for a member
function getRoleClass(member) {
  const roles = member.roles.map(r => r.toLowerCase());
  const isCommand =
    roles.some(r => r.includes("team captain") || r.includes("chief engineer") || r.includes("project manager"));
  const isLead =
    !isCommand && roles.some(r => r.includes("lead"));
  if (isCommand) return "is-command";
  if (isLead)    return "is-lead";
  return "";
}

// ─── Card Builder ──────────────────────────────────────────────
function createMemberCard(member) {
  const card = document.createElement("div");
  card.classList.add("member-card");

  const roleClass = getRoleClass(member);
  if (roleClass) card.classList.add(roleClass);

  // A manually set photo/image in team.json wins; otherwise use the
  // standard {year}/{name}.webp location.
  const explicitImage = member.photo || member.image;
  const imgPath = explicitImage
    ? (explicitImage.startsWith("http") ? explicitImage : `${PROFILE_BASE}${member.year}/${explicitImage.split("/").pop()}`)
    : `${PROFILE_BASE}${member.year}/${member.name}.webp`;

  // Social links
  const linkedinLink = member.social.linkedin && member.social.linkedin !== "#"
    ? `<a href="${member.social.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>`
    : "";
  const githubLink = member.social.github
    ? `<a href="${member.social.github}" target="_blank" rel="noopener" aria-label="GitHub"><i class="fab fa-github"></i></a>`
    : "";
  const email = member.email || member.social.gmail || "";
  const gmailLink = email
    ? `<a href="mailto:${email}" aria-label="Email ${email}"><i class="fas fa-envelope"></i><span>${email}</span></a>`
    : "";

  // Akshay's hand-built 3D card character
  const easterEggCanvas = member.name === "N Akshay Urs"
    ? `<div class="member-3d"><canvas></canvas><button class="member-3d-close" type="button" aria-label="Close 3D Akshay">CLOSE ×</button></div>`
    : "";

  const hasExperience = Boolean(member.experience?.trim());
  // Subsystem display — strip duplicate entries cleanly
  const uniqueSubs = [...new Set(member.subsystem)].join(" · ");

  const profileUrl = new URL(window.location.href);
  profileUrl.searchParams.set("member", member.name);
  profileUrl.searchParams.set("year", member.year);
  const detailsHTML = `<div class="member-experience" aria-label="More about ${member.name}">
      ${hasExperience ? `<p>${member.experience}</p>` : ""}
      <p class="member-detail-subsystem">${uniqueSubs}</p>
      <div class="member-social">${linkedinLink}${githubLink}${gmailLink}</div>
      <button class="member-close" type="button" aria-label="Close details">Close <span aria-hidden="true">&times;</span></button>
    </div>`;

  card.innerHTML = `
    ${easterEggCanvas}

    <div class="member-card-image">
      <div class="profile-img-container">
        <img
          src="${imgPath}"
          alt="Photo of ${member.name}"
          loading="lazy"
          class="member-img"
        >
      </div>
      ${email ? `<a class="member-mail-hint" href="mailto:${email}" aria-label="Email ${member.name}"><i class="fas fa-envelope" aria-hidden="true"></i></a>` : ""}
      ${detailsHTML}
    </div>
    <div class="member-card-content">
      <a class="member-name member-profile-link" href="${profileUrl.pathname}?${profileUrl.searchParams.toString()}">${member.name}</a>
      <p class="member-role">${member.roles.join(" · ")}</p>
      <button class="member-expand" type="button" aria-expanded="false" aria-label="Show details for ${member.name}"><span aria-hidden="true">+</span></button>
    </div>
  `;

  {
    const expandButton = card.querySelector(".member-expand");
    card.classList.add("has-more");
    expandButton.addEventListener("click", () => {
      const expanded = card.classList.toggle("is-expanded");
      expandButton.setAttribute("aria-expanded", String(expanded));
    });
    card.querySelector(".member-close").addEventListener("click", () => {
      card.classList.remove("is-expanded");
      expandButton.setAttribute("aria-expanded", "false");
    });
  }

  // Image error fallback — try space/underscore x webp/jpg combos, then default
  const img = card.querySelector(".member-img");
  img.addEventListener("error", function () {
    if (this.src.includes("default.webp")) return;

    const stages = ["underscore-webp", "lowercase-webp", "lowercase-underscore-webp", "space-jpg", "underscore-jpg", "default"];
    const current = this.dataset.stage;
    const nextStage = current ? stages[stages.indexOf(current) + 1] : stages[0];

    const base = imgPath.slice(0, imgPath.lastIndexOf("/") + 1);
    const nameWithSpaces = member.name;
    const nameWithUnderscores = member.name.replace(/ /g, "_");

    switch (nextStage) {
      case "underscore-webp":
        this.src = `${base}${nameWithUnderscores}.webp`;
        break;
      case "lowercase-webp":
        this.src = `${base}${nameWithSpaces.toLowerCase()}.webp`;
        break;
      case "lowercase-underscore-webp":
        this.src = `${base}${nameWithUnderscores.toLowerCase()}.webp`;
        break;
      case "space-jpg":
        this.src = `${base}${nameWithSpaces}.jpg`;
        break;
      case "underscore-jpg":
        this.src = `${base}${nameWithUnderscores}.jpg`;
        break;
      case "default":
      default:
        this.src = DEFAULT_PROFILE_IMAGE;
        break;
    }

    this.dataset.stage = nextStage;
  });

  return card;
}

// ─── Sort order ────────────────────────────────────────────────
// Command > Lead > Member
function roleSortWeight(member) {
  const cls = getRoleClass(member);
  if (cls === "is-command") return 0;
  if (cls === "is-lead")    return 1;
  return 2;
}

// ─── Render ────────────────────────────────────────────────────
function subsystemTitle(label) {
  return SUBSYSTEM_TITLES[label] || label || "Other";
}

function renderMembers(year) {
  grid.style.opacity = "0";

  setTimeout(() => {
    document.querySelectorAll(".member-3d").forEach(stage => stage.remove());
    grid.innerHTML = "";

    const results = teamData
      .filter(member => member.year === year)
      .sort((a, b) => roleSortWeight(a) - roleSortWeight(b));
    const groupedMembers = new Map();

    results.forEach(member => {
      const labels = [...new Set((member.subsystem || []).map(subsystemTitle))];
      (labels.length ? labels : ["Other"]).forEach(label => {
        if (!groupedMembers.has(label)) groupedMembers.set(label, []);
        groupedMembers.get(label).push(member);
      });
    });
    const groups = [...groupedMembers.entries()].sort(([a], [b]) => {
      const aIndex = SUBSYSTEM_ORDER.indexOf(a);
      const bIndex = SUBSYSTEM_ORDER.indexOf(b);
      return (aIndex < 0 ? SUBSYSTEM_ORDER.length : aIndex) - (bIndex < 0 ? SUBSYSTEM_ORDER.length : bIndex) || a.localeCompare(b);
    });

    if (countEl) {
      countEl.textContent = results.length
        ? `${results.length} member${results.length === 1 ? "" : "s"} · ${groups.length} subsystems`
        : "—";
    }

    if (rosterHeading) rosterHeading.textContent = `Full Team — ${year}`;

    if (results.length === 0) {
      grid.innerHTML = `
        <div class="no-members">
          <i class="fas fa-users-slash"></i>
          <p>No members found for this filter.</p>
        </div>`;
    } else {
      let cardIndex = 0;
      groups.forEach(([label, members], groupIndex) => {
        const section = document.createElement("section");
        section.className = "team-subsystem-group";
        section.setAttribute("aria-labelledby", `team-subsystem-${groupIndex}`);
        section.innerHTML = `<header class="team-subsystem-heading"><div><span class="team-subsystem-index">Subsystem ${String(groupIndex + 1).padStart(2, "0")}</span><h3 id="team-subsystem-${groupIndex}"></h3></div><span class="team-subsystem-count"></span></header><div class="member-grid"></div>`;
        section.querySelector("h3").textContent = label;
        section.querySelector(".team-subsystem-count").textContent = `${members.length} member${members.length === 1 ? "" : "s"}`;
        const memberGrid = section.querySelector(".member-grid");

        members.forEach(member => {
          const card = createMemberCard(member);
          card.style.animationDelay = `${cardIndex++ * 0.055}s`;
          if (member.name === "N Akshay Urs") {
            card.classList.add("easter-egg");
            initCard3D(card);
          }
          memberGrid.appendChild(card);
        });

        grid.appendChild(section);
      });
    }

    grid.style.opacity = "1";
  }, 160);
}

function closeMemberProfile() {
  if (profileDialog?.open) profileDialog.close();
}

function finishMemberProfile() {
  if (!profileDialog) return;

  const targetYear = profileDialog.dataset.year;
  activeYear = targetYear;
  yearFilter.querySelectorAll(".year-item").forEach(item => {
    const isActive = item.dataset.year === targetYear;
    item.classList.toggle("is-active", isActive);
    item.querySelector(".filter-btn")?.classList.toggle("active", isActive);
  });
  updateYearNavigation();

  const url = new URL(window.location.href);
  url.searchParams.delete("member");
  url.searchParams.set("year", targetYear);
  window.history.replaceState({}, "", `${url.pathname}?${url.searchParams.toString()}${url.hash}`);
  renderMembers(targetYear);
  document.getElementById("filters-start")?.scrollIntoView({ block: "start", behavior: "smooth" });
}

function openMemberProfile(member) {
  const dialog = document.createElement("dialog");
  dialog.className = "member-profile-dialog";
  dialog.setAttribute("aria-labelledby", "member-profile-title");
  dialog.dataset.year = member.year;
  dialog.innerHTML = `
    <button class="member-profile-dialog__close" type="button" aria-label="Close ${member.name}'s profile">
      <span aria-hidden="true">&times;</span>
    </button>
    <p class="member-profile-dialog__eyebrow">Ashwa Racing · ${member.year}</p>
    <div class="member-profile-dialog__content"></div>
  `;

  const card = createMemberCard(member);
  card.classList.add("member-profile-feature");
  const nameLink = card.querySelector(".member-profile-link");
  const title = document.createElement("h2");
  title.className = "member-name member-profile-link";
  title.id = "member-profile-title";
  title.textContent = member.name;
  nameLink.replaceWith(title);
  dialog.querySelector(".member-profile-dialog__content").appendChild(card);

  dialog.querySelector(".member-profile-dialog__close").addEventListener("click", closeMemberProfile);
  dialog.addEventListener("click", event => {
    if (event.target === dialog) closeMemberProfile();
  });
  dialog.addEventListener("close", () => {
    finishMemberProfile();
    dialog.remove();
    profileDialog = null;
  }, { once: true });

  document.body.appendChild(dialog);
  profileDialog = dialog;
  dialog.showModal();
  dialog.querySelector(".member-profile-dialog__close").focus();
}

// ─── 3D Easter Egg ────────────────────────────────────────────
let threeReady;
function loadThree() {
  if (!threeReady) {
    threeReady = Promise.all([
      import("https://esm.sh/three@0.160.0")
    ]).then(([THREE]) => THREE);
  }
  return threeReady;
}

function initCard3D(card) {
  const stage = card.querySelector(".member-3d");
  const canvas = stage?.querySelector("canvas");
  if (!canvas) return;
  // Keep the fullscreen scene outside the animated/overflow-clipped card.
  document.body.appendChild(stage);

  let initialized = false;
  let running = false;
  let animate;
  let resize;

  const activate = async () => {
    if (initialized) {
      if (resize) resize();
      running = true;
      animate?.();
      return;
    }
    initialized = true;

    try {
      const THREE = await loadThree();
      if (!card.isConnected) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 0, 7.2);
      camera.lookAt(0, 0, 0);
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });

      resize = () => {
        const r = { width: window.innerWidth, height: window.innerHeight };
        if (!r.width || !r.height) return;
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / r.height;
        camera.updateProjectionMatrix();
      };

      resize();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x24202c, 2));
      const keyLight = new THREE.DirectionalLight(0xffd8b0, 3);
      keyLight.position.set(3, 4, 5);
      scene.add(keyLight);
      const rimLight = new THREE.PointLight(0xe90024, 28, 8);
      rimLight.position.set(-2, 1, -2);
      scene.add(rimLight);

      // Akshay on all six faces. Maximum cube. Minimum subtlety.
      const facePhoto = await new THREE.TextureLoader().loadAsync("/assets/images/akshay-urs-texture.webp");
      if (THREE.SRGBColorSpace) facePhoto.colorSpace = THREE.SRGBColorSpace;
      const photoMaterial = new THREE.MeshBasicMaterial({ map: facePhoto });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), Array(6).fill(photoMaterial));
      scene.add(cube);

      animate = () => {
        if (!running) return;
        requestAnimationFrame(animate);
        const t = performance.now() * 0.001;
        cube.rotation.x += 0.017 + Math.sin(t * 3.1) * 0.009;
        cube.rotation.y += 0.024;
        cube.rotation.z += 0.013 + Math.cos(t * 2.4) * 0.008;
        cube.position.y = Math.sin(t * 3.5) * 0.16;
        cube.position.z = Math.sin(t * 0.9) * 0.8;
        renderer.render(scene, camera);
      };
      running = true;
      animate();
    } catch (error) {
      initialized = false;
      console.error(error);
    }
  };

  card.addEventListener("mouseenter", activate);
  card.addEventListener("focusin", activate);
  card.addEventListener("mouseenter", () => stage.classList.add("is-visible"));
  card.addEventListener("focusin", () => stage.classList.add("is-visible"));
  card.addEventListener("click", event => {
    if (event.target.closest("a")) return;
    card.classList.toggle("is-3d-active");
    const pinned = card.classList.contains("is-3d-active");
    stage.classList.toggle("is-pinned", pinned);
    stage.classList.toggle("is-visible", pinned);
    if (pinned) activate();
    else running = false;
  });
  card.querySelector(".member-3d-close")?.addEventListener("click", event => {
    event.stopPropagation();
    card.classList.remove("is-3d-active");
    stage.classList.remove("is-pinned", "is-visible");
    running = false;
    event.currentTarget.blur();
  });
  card.addEventListener("mouseleave", () => {
    if (!card.classList.contains("is-3d-active")) {
      stage.classList.remove("is-visible");
      running = false;
    }
  });
  card.addEventListener("focusout", () => {
    if (!card.classList.contains("is-3d-active")) {
      stage.classList.remove("is-visible");
      running = false;
    }
  });
}

// ─── Filter Scroll Helper ─────────────────────────────────────
// ─── Arrow Buttons ────────────────────────────────────────────
function updateYearNavigation() {
  const activeItem = yearFilter.querySelector(".year-item.is-active");
  if (!activeItem || !yearFilter.clientWidth) return;
  const inset = parseFloat(getComputedStyle(yearFilter).getPropertyValue("--year-rail-inset")) || 12;
  const railWidth = Math.max(1, yearFilter.clientWidth - inset * 2);
  const markerX = activeItem.offsetLeft - yearFilter.scrollLeft + activeItem.clientWidth / 2;
  const start = Math.max(0, Math.min(100, ((markerX - inset) / railWidth) * 100));
  yearFilter.style.setProperty("--year-progress-start", `${start}%`);
}
yearFilter.addEventListener("scroll", updateYearNavigation, { passive: true });
window.addEventListener("resize", updateYearNavigation);

// ─── Wheel Scroll ─────────────────────────────────────────────
yearFilter.addEventListener("wheel", event => {
  if (yearFilter.scrollWidth <= yearFilter.clientWidth) return;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (!delta) return;
  event.preventDefault();
  yearFilter.scrollLeft += delta;
}, { passive: false });

let yearRailDrag = null;
let suppressYearRailClick = false;
yearFilter.addEventListener("pointerdown", event => {
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  yearRailDrag = { x: event.clientX, scrollLeft: yearFilter.scrollLeft, moved: false };
  yearFilter.classList.add("is-dragging");
});
window.addEventListener("pointermove", event => {
  if (!yearRailDrag) return;
  const distance = event.clientX - yearRailDrag.x;
  if (Math.abs(distance) > 4) yearRailDrag.moved = true;
  if (yearRailDrag.moved) yearFilter.scrollLeft = yearRailDrag.scrollLeft - distance;
});
window.addEventListener("pointerup", () => {
  suppressYearRailClick = Boolean(yearRailDrag?.moved);
  yearRailDrag = null;
  yearFilter.classList.remove("is-dragging");
});
window.addEventListener("pointercancel", () => {
  yearRailDrag = null;
  yearFilter.classList.remove("is-dragging");
});
yearFilter.addEventListener("click", event => {
  if (!suppressYearRailClick) return;
  event.preventDefault();
  event.stopPropagation();
  suppressYearRailClick = false;
}, true);
yearFilter.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    yearFilter.scrollBy({ left: event.key === "ArrowRight" ? 150 : -150, behavior: "smooth" });
  } else if (event.key === "Home" || event.key === "End") {
    event.preventDefault();
    yearFilter.scrollTo({ left: event.key === "Home" ? 0 : yearFilter.scrollWidth, behavior: "smooth" });
  }
});
// Subsystem groups are browsed vertically with the roster, so they have no filter wheel.

// ─── Subsystem Filter Click ───────────────────────────────────
// ─── Back to Top ──────────────────────────────────────────────
const backToTopBtn = document.getElementById("back-to-top");

window.addEventListener("scroll", () => {
  backToTopBtn.style.display = window.scrollY > 400 ? "flex" : "none";
});

backToTopBtn.addEventListener("click", () => {
  const anchor = document.getElementById("filters-start");
  (anchor || document.documentElement).scrollIntoView({ behavior: "smooth" });
});

// ─── Init ─────────────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", async () => {

  const loaded = await teamReady;

  if (!loaded) {
    grid.innerHTML = `
      <div class="no-members">
        <i class="fas fa-users-slash"></i>
        <p>Team data couldn't be loaded right now. Please try again later.</p>
      </div>`;
    if (countEl) countEl.textContent = "—";
    return;
  }

  teamData = loaded;

  // Build year filter dynamically from teamData (newest to oldest)
  const years   = [...new Set(teamData.map(m => m.year))].sort((a, b) => Number(b) - Number(a));
  const spacers = yearFilter.querySelectorAll(".spacer");

  years.forEach(year => {
    const item          = document.createElement("div");
    item.className      = "year-item";
    item.dataset.year   = year;

    const btn           = document.createElement("button");
    btn.className       = "filter-btn";
    btn.textContent     = year;

    btn.addEventListener("click", () => {
      yearFilter.querySelectorAll(".filter-btn").forEach(x => x.classList.remove("active"));
      yearFilter.querySelectorAll(".year-item").forEach(x => x.classList.remove("is-active"));
      btn.classList.add("active");
      item.classList.add("is-active");
      activeYear = year;
      updateYearNavigation();
      renderMembers(activeYear);
    });

    item.appendChild(btn);
    yearFilter.insertBefore(item, spacers[spacers.length - 1]);
  });

  // Activate the first available year
  const firstYearItem = [...yearFilter.children].find(el => el.dataset.year === profileYear)
    || [...yearFilter.children].find(el => el.dataset.year);
  if (firstYearItem) {
    activeYear = firstYearItem.dataset.year;
    firstYearItem.classList.add("is-active");
    firstYearItem.querySelector(".filter-btn").classList.add("active");
  }

  renderMembers(activeYear);
  if (profileName) {
    const member = teamData.find(m => m.name === profileName && (!profileYear || m.year === profileYear));
    if (member) {
      activeYear = member.year;
      const matchingYear = [...yearFilter.children].find(el => el.dataset.year === member.year);
      if (matchingYear) {
        yearFilter.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active"));
        yearFilter.querySelectorAll(".year-item").forEach(item => item.classList.remove("is-active"));
        matchingYear.classList.add("is-active");
        matchingYear.querySelector(".filter-btn")?.classList.add("active");
      }
      openMemberProfile(member);
    } else {
      const url = new URL(window.location.href);
      url.searchParams.delete("member");
      window.history.replaceState({}, "", `${url.pathname}?${url.searchParams.toString()}${url.hash}`);
    }
  }

  // Centre the active filter items on load
  setTimeout(() => {
    if (firstYearItem) {
      yearFilter.scrollLeft =
        firstYearItem.offsetLeft - yearFilter.clientWidth / 2 + firstYearItem.clientWidth / 2;
    }
    updateYearNavigation();
  }, 100);
});
