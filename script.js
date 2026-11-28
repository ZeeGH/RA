
const OWNER = "ZeeGH";
const REPO = "RA";
const BRANCH = "main";

const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents`;

const imageExtensions = /\.(png|jpe?g|gif|webp)$/i;

async function loadBadges(folder, galleryId, countId, size) {
  const gallery = document.getElementById(galleryId);
  const count = document.getElementById(countId);

  try {
    const response = await fetch(
      `${API}/${folder}?ref=${BRANCH}`
    );

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`);
    }

    const files = await response.json();

    const images = files
      .filter(file =>
        file.type === "file" &&
        imageExtensions.test(file.name)
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    count.textContent = `${images.length} ${size} Badges`;

    gallery.replaceChildren();

    images.forEach(file => {
      const card = document.createElement("div");
      card.className = "badge";

      const img = document.createElement("img");
      img.src = file.download_url;
      img.alt = file.name.replace(/\.[^.]+$/, "");
      img.loading = "lazy";
      img.width = size;
      img.height = size;

      const label = document.createElement("span");
      label.textContent = file.name.replace(/\.[^.]+$/, "");

      card.append(img, label);

      card.addEventListener("click", () => {
        document.getElementById("modal-image").src =
          file.download_url;
        document.getElementById("modal-name").textContent =
          label.textContent;
        document.getElementById("modal").classList.add("open");
      });

      gallery.appendChild(card);
    });

    return images;
  } catch (error) {
    gallery.textContent = "Unable to load badges. Check the folder and branch.";
    console.error(error);
    count.textContent = "Unavailable";
    return [];
  }
}

function setupSearch(inputId, galleryId) {
  document.getElementById(inputId).addEventListener("input", event => {
    const search = event.target.value.toLowerCase();

    document.querySelectorAll(`#${galleryId} .badge`).forEach(card => {
      card.style.display = card.textContent.toLowerCase().includes(search)
        ? "flex"
        : "none";
    });
  });
}

document.getElementById("close").onclick = () => {
  document.getElementById("modal").classList.remove("open");
};

document.getElementById("modal").onclick = event => {
  if (event.target.id === "modal") {
    event.currentTarget.classList.remove("open");
  }
};

setupSearch("large-search", "large-gallery");
setupSearch("small-search", "small-gallery");

loadBadges("badges/large", "large-gallery", "large-count", 96);
loadBadges("badges/small", "small-gallery", "small-count", 64);

