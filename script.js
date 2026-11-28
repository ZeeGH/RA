/* RetroAchievements Gallery badge loader
 * Repository: https://github.com/ZeeGH/RA
 * Badge folders: badges/large and badges/small
 */

const OWNER = "ZeeGH";
const REPO = "RA";
const BRANCH = "main";
const API_BASE = `https://api.github.com/repos/${OWNER}/${REPO}`;
const RAW_BASE = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}`;
const IMAGE_EXTENSIONS = /\.(png|jpe?g|gif|webp)$/i;

const badgeSets = [
  {
    folder: "badges/large",
    galleryId: "large-gallery",
    countId: "large-count",
    searchId: "large-search",
    size: 96,
    countLabel: "Mastery Badges"
  },
  {
    folder: "badges/small",
    galleryId: "small-gallery",
    countId: "small-count",
    searchId: "small-search",
    size: 64,
    countLabel: "Achievement Badges"
  }
];

function addGalleryStyles() {
  if (document.getElementById("ra-gallery-runtime-styles")) return;

  const style = document.createElement("style");
  style.id = "ra-gallery-runtime-styles";
  style.textContent = `
    .badge {
      position: relative;
      overflow: visible !important;
      outline: none;
    }
    .badge .badge-tooltip {
      display: none;
      position: absolute;
      z-index: 5;
      top: calc(100% + 7px);
      left: 50%;
      transform: translateX(-50%);
      width: max-content;
      max-width: min(240px, 80vw);
      padding: 8px 11px;
      border: 1px solid #424b5a;
      border-radius: 7px;
      background: #171b22;
      box-shadow: 0 6px 18px rgba(0,0,0,.45);
      text-align: center;
      white-space: normal;
      overflow-wrap: anywhere;
      pointer-events: none;
    }
    .badge:hover .badge-tooltip,
    .badge:focus-visible .badge-tooltip {
      display: block;
    }
    .badge-tooltip .badge-game-name {
      display: block;
      color: #ffffff;
      font-size: 13px;
      font-weight: 700;
    }
    .badge-tooltip .badge-console-name {
      display: block;
      margin-top: 3px;
      color: #8fc5ff;
      font-size: 11px;
    }
    .badge img { flex: 0 0 auto; }
    #modal-image { object-fit: contain; }
    #modal-name { color: #e8edf5; text-align: center; }
    .badge-load-error {
      grid-column: 1 / -1;
      padding: 18px;
      border: 1px solid #743f45;
      border-radius: 8px;
      color: #ffb8bd;
      background: #251416;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
  `;
  document.head.appendChild(style);
}

function parseBadgeFilename(filename) {
  const stem = filename.replace(/\.[^.]+$/, "").trim();
  const match = stem.match(/^(.*?)\s*\[([^\]]+)\]\s*$/);

  if (match) {
    return {
      gameName: match[1].trim() || stem,
      consoleName: match[2].trim()
    };
  }

  return { gameName: stem, consoleName: "Console not specified" };
}

function encodeRepoPath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

async function fetchBadgeFiles(folder) {
  const url = `${API_BASE}/contents/${encodeRepoPath(folder)}?ref=${encodeURIComponent(BRANCH)}`;
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/vnd.github+json" }
  });

  if (!response.ok) {
    let detail = "";
    try {
      const payload = await response.json();
      detail = payload.message || "";
    } catch (_) {
      // Keep the HTTP status as the useful fallback.
    }

    if (response.status === 403) {
      throw new Error(`GitHub API access was limited (403). ${detail} Try again later.`);
    }
    if (response.status === 404) {
      throw new Error(`GitHub could not find “${folder}” on branch “${BRANCH}” (404).`);
    }
    throw new Error(`GitHub API returned ${response.status}. ${detail}`.trim());
  }

  const payload = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error(`GitHub returned an unexpected response for “${folder}”. Check that this path is a folder.`);
  }

  return payload
    .filter(item => item.type === "file" && IMAGE_EXTENSIONS.test(item.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function showLoadError(gallery, count, error) {
  console.error("RetroAchievements Gallery badge loading failed:", error);
  count.textContent = "Unavailable";
  gallery.replaceChildren();

  const message = document.createElement("div");
  message.className = "badge-load-error";
  message.textContent = `Could not load badges: ${error.message}`;
  gallery.appendChild(message);
}

function createBadgeCard(file, set) {
  const info = parseBadgeFilename(file.name);
  const card = document.createElement("div");
  card.className = "badge";
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${info.gameName}, ${info.consoleName}`);
  card.dataset.searchText = `${info.gameName} ${info.consoleName} ${file.name}`.toLowerCase();

  const image = document.createElement("img");
  image.src = file.download_url || `${RAW_BASE}/${encodeRepoPath(set.folder)}/${encodeURIComponent(file.name)}`;
  image.alt = `${info.gameName} badge`;
  image.loading = "lazy";
  image.decoding = "async";
  image.width = set.size;
  image.height = set.size;

  const tooltip = document.createElement("span");
  tooltip.className = "badge-tooltip";
  tooltip.setAttribute("aria-hidden", "true");

  const gameName = document.createElement("span");
  gameName.className = "badge-game-name";
  gameName.textContent = info.gameName;

  const consoleName = document.createElement("span");
  consoleName.className = "badge-console-name";
  consoleName.textContent = info.consoleName;
  tooltip.append(gameName, consoleName);

  card.append(image, tooltip);

  const openPreview = () => {
    const modal = document.getElementById("modal");
    const modalImage = document.getElementById("modal-image");
    const modalName = document.getElementById("modal-name");
    if (!modal || !modalImage || !modalName) return;

    modalImage.src = image.src;
    modalImage.alt = `${info.gameName} badge enlarged`;
    modalImage.style.width = `${set.size * 2}px`;
    modalImage.style.height = `${set.size * 2}px`;
    modalImage.style.maxWidth = "90vw";
    modalImage.style.maxHeight = "75vh";
    modalName.textContent = `${info.gameName} · ${info.consoleName}`;
    modal.classList.add("open");
  };

  card.addEventListener("click", openPreview);
  card.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPreview();
    }
  });

  return card;
}

async function loadBadges(set) {
  const gallery = document.getElementById(set.galleryId);
  const count = document.getElementById(set.countId);

  if (!gallery || !count) {
    console.error(`Gallery elements not found for ${set.folder}. Check the IDs in index.html.`);
    return;
  }

  gallery.setAttribute("aria-busy", "true");
  count.textContent = "Loading…";

  try {
    const files = await fetchBadgeFiles(set.folder);
    const fragment = document.createDocumentFragment();
    files.forEach(file => fragment.appendChild(createBadgeCard(file, set)));
    gallery.replaceChildren(fragment);
    count.textContent = `${files.length} ${set.countLabel}`;
    applySearch(set);
  } catch (error) {
    showLoadError(gallery, count, error);
  } finally {
    gallery.setAttribute("aria-busy", "false");
  }
}

function applySearch(set) {
  const input = document.getElementById(set.searchId);
  const gallery = document.getElementById(set.galleryId);
  if (!input || !gallery || input.dataset.raSearchBound === "true") return;

  input.dataset.raSearchBound = "true";
  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    gallery.querySelectorAll(".badge").forEach(card => {
      card.style.display = card.dataset.searchText.includes(query) ? "flex" : "none";
    });
  });
}

function setupModal() {
  const modal = document.getElementById("modal");
  const close = document.getElementById("close");
  if (!modal) return;

  const closeModal = () => modal.classList.remove("open");
  if (close) close.addEventListener("click", closeModal);
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
  });
}

function setupNavigation() {
  const views = {
    "gallery-tab": "gallery-view",
    "set-ideas-tab": "set-ideas-view",
    "masteries-tab": "masteries-view",
    "settings-tab": "settings-view"
  };

  const tabs = Object.keys(views)
    .map(id => document.getElementById(id))
    .filter(Boolean);

  function showView(activeTab) {
    for (const [tabId, viewId] of Object.entries(views)) {
      const tab = document.getElementById(tabId);
      const view = document.getElementById(viewId);
      if (!tab || !view) continue;

      const active = tabId === activeTab;
      view.hidden = !active;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    }
  }

  for (const tab of tabs) {
    tab.addEventListener("click", () => showView(tab.id));
  }
}

function initGallery() {
  addGalleryStyles();
  setupNavigation();
  setupModal();
  badgeSets.forEach(loadBadges);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGallery, { once: true });
} else {
  initGallery();
}
