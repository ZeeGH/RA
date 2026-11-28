const OWNER = "ZeeGH";
const REPO = "RA";
const BRANCH = "main";
const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents`;
const IMAGE_EXTENSIONS = /\\.(png|jpe?g|gif|webp)$/i;
const BORDER_COLOR_KEY = "raIconBorderColor";
const DEFAULT_BORDER_COLOR = "#ffff00";

const modal = document.getElementById("modal");
const modalImage = document.getElementById("modal-image");
const modalName = document.getElementById("modal-name");
const modalConsole = document.getElementById("modal-console");

function getBadgeName(filename) {
  return filename.replace(/\\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
}

function getConsoleName(filename) {
  const platforms = [
    "PlayStation 5", "PlayStation 4", "PlayStation 3", "PlayStation 2",
    "PlayStation", "PS5", "PS4", "PS3", "PS2", "Xbox Series X",
    "Xbox One", "Xbox 360", "Xbox", "Nintendo Switch", "Wii U", "Wii",
    "GameCube", "Nintendo 64", "SNES", "NES", "Game Boy Advance",
    "Game Boy", "PC", "Steam"
  ];
  const lower = filename.toLowerCase();
  return platforms.find(name => lower.includes(name.toLowerCase())) || "Console not specified";
}

function applyBorderColor(color) {
  document.documentElement.style.setProperty("--icon-border-color", color);
  const picker = document.getElementById("border-color");
  const output = document.getElementById("border-color-value");
  if (picker) picker.value = color;
  if (output) output.textContent = color.toUpperCase();
  try { localStorage.setItem(BORDER_COLOR_KEY, color); }
  catch (error) { console.warn("Could not save border color:", error); }
}

function setupSettings() {
  const galleryTab = document.getElementById("gallery-tab");
  const settingsTab = document.getElementById("settings-tab");
  const galleryView = document.getElementById("gallery-view");
  const settingsView = document.getElementById("settings-view");

  function showView(settings) {
    galleryView.hidden = settings;
    settingsView.hidden = !settings;
    galleryTab.classList.toggle("active", !settings);
    settingsTab.classList.toggle("active", settings);
    galleryTab.setAttribute("aria-selected", String(!settings));
    settingsTab.setAttribute("aria-selected", String(settings));
  }

  galleryTab.addEventListener("click", () => showView(false));
  settingsTab.addEventListener("click", () => showView(true));

  let saved = DEFAULT_BORDER_COLOR;
  try { saved = localStorage.getItem(BORDER_COLOR_KEY) || DEFAULT_BORDER_COLOR; }
  catch (error) { console.warn("Could not read border color:", error); }
  applyBorderColor(saved);

  document.getElementById("border-color").addEventListener("input", event => {
    applyBorderColor(event.target.value);
  });
  document.getElementById("reset-border-color").addEventListener("click", () => {
    applyBorderColor(DEFAULT_BORDER_COLOR);
  });
}

function openBadgePreview(url, name, consoleName, size) {
  modalImage.src = url;
  modalImage.alt = `${name} badge preview`;
  modalImage.style.setProperty("--preview-width", `${size * 2}px`);
  modalImage.style.setProperty("--preview-height", `${size * 2}px`);
  modalName.textContent = name;
  modalConsole.textContent = consoleName;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.getElementById("close").focus();
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  modalImage.removeAttribute("src");
}

async function loadBadges(folder, galleryId, countId, size) {
  const gallery = document.getElementById(galleryId);
  const count = document.getElementById(countId);
  try {
    const response = await fetch(`${API}/${folder}?ref=${encodeURIComponent(BRANCH)}`);
    if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
    const files = await response.json();
    const images = files
      .filter(file => file.type === "file" && IMAGE_EXTENSIONS.test(file.name))
      .sort((a, b) => a.name.localeCompare(b.name));

    count.textContent = images.length;
    gallery.replaceChildren();

    if (!images.length) {
      gallery.innerHTML = '<p class="empty-state">No badges found in this folder.</p>';
      return;
    }

    for (const file of images) {
      const name = getBadgeName(file.name);
      const consoleName = getConsoleName(file.name);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "badge";
      card.setAttribute("aria-label", `${name}, ${consoleName}`);

      const image = document.createElement("img");
      image.src = file.download_url;
      image.alt = name;
      image.width = size;
      image.height = size;
      image.loading = "lazy";
      image.decoding = "async";

      const tooltip = document.createElement("span");
      tooltip.className = "badge-tooltip";
      const nameLine = document.createElement("span");
      nameLine.className = "badge-name-tooltip";
      nameLine.textContent = name;
      const consoleLine = document.createElement("span");
      consoleLine.className = "badge-console-tooltip";
      consoleLine.textContent = consoleName;
      tooltip.append(nameLine, consoleLine);
      card.append(image, tooltip);

      card.addEventListener("click", () => openBadgePreview(file.download_url, name, consoleName, size));
      gallery.append(card);
    }
  } catch (error) {
    console.error(`Unable to load ${folder}:`, error);
    count.textContent = "—";
    gallery.innerHTML = '<p class="empty-state">Could not load badges. Check the GitHub repository, branch, and folder path.</p>';
  }
}

function setupSearch(inputId, galleryId) {
  const input = document.getElementById(inputId);
  input.addEventListener("input", () => {
    const term = input.value.trim().toLowerCase();
    const cards = [...document.querySelectorAll(`#${galleryId} .badge`)];
    let visible = 0;
    cards.forEach(card => {
      const match = card.getAttribute("aria-label").toLowerCase().includes(term);
      card.hidden = !match;
      if (match) visible++;
    });
    let empty = document.querySelector(`#${galleryId} .search-empty`);
    if (!visible && cards.length) {
      if (!empty) {
        empty = document.createElement("p");
        empty.className = "empty-state search-empty";
        empty.textContent = "No badges match your search.";
        document.getElementById(galleryId).append(empty);
      }
    } else if (empty) empty.remove();
  });
}

document.getElementById("close").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && modal.classList.contains("open")) closeModal();
});

setupSettings();
setupSearch("large-search", "large-gallery");
setupSearch("small-search", "small-gallery");
loadBadges("badges/large", "large-gallery", "large-count", 96);
loadBadges("badges/small", "small-gallery", "small-count", 64);
