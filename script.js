const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const locationSelect = document.querySelector("#location-select");
const cards = [...document.querySelectorAll(".job-card")];
const filters = [...document.querySelectorAll(".filter")];
const emptyState = document.querySelector("#empty-state");
let activeCategory = "all";

function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  const location = locationSelect.value;
  let visibleCount = 0;

  cards.forEach((card) => {
    const categoryMatch = activeCategory === "all" || card.dataset.category === activeCategory;
    const locationMatch = location === "all" || card.dataset.location === location;
    const searchMatch = !query || card.dataset.search.includes(query);
    const visible = categoryMatch && locationMatch && searchMatch;
    card.classList.toggle("hidden", !visible);
    if (visible) visibleCount += 1;
  });

  emptyState.hidden = visibleCount !== 0;
}

searchForm.addEventListener("submit", (event) => {
  event.preventEventDefault();
  applyFilters();
  document.querySelector("#jobs").scrollIntoView({ behavior: "smooth" });
});

filters.forEach((filter) => {
  filter.addEventListener("click", () => {
    filters.forEach((item) => item.classList.remove("active"));
    filter.classList.add("active");
    activeCategory = filter.dataset.category;
    applyFilters();
  });
});

const menuButton = document.querySelector(".menu-button");
const nav = document.querySelector(".nav");
menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

const modal = document.querySelector("#job-modal");
document.querySelectorAll("[data-open-modal]").forEach((button) => {
  button.addEventListener("click", () => modal.showModal());
});

document.querySelector(".modal-close").addEventListener("click", () => modal.close());

modal.addEventListener("click", (event) => {
  if (event.target === modal) modal.close();
});

document.querySelector("#modal-form").addEventListener("submit", (event) => {
  event.preventEventDefault();
  const submitButton = event.currentTarget.querySelector("button");
  submitButton.textContent = "Yuborildi ✓";
  submitButton.disabled = true;
  setTimeout(() => {
    modal.close();
    event.currentTarget.reset();
    submitButton.innerHTML = "Yuborish <span>→</span>";
    submitButton.disabled = false;
  }, 900);
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function dateLabel(value) {
  if (!value) return "Yangi";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Yangi";
  const diffDays = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (diffDays <= 0) return "Bugun";
  if (diffDays === 1) return "1 kun oldin";
  return `${diffDays} kun oldin`;
}

function renderTelegramJobs(payload) {
  if (!payload?.posts?.length) return;

  const grid = document.querySelector("#job-grid");
  grid.replaceChildren();
  const statValues = document.querySelectorAll(".stats strong");
  if (statValues.length) statValues[0].textContent = String(payload.posts.length);

  payload.posts.forEach((post) => {
    const card = document.createElement("article");
    card.className = "job-card";
    card.dataset.category = post.category;
    card.dataset.location = post.location;
    card.dataset.search = `${post.title} ${post.description}`.toLowerCase();

    const logoText = escapeHtml(post.category.slice(0, 2).toUpperCase());
    const logoClasses = {
      "Ta'lim": "logo-blue",
      "Transport": "logo-yellow",
      "Servis": "logo-purple",
      "Ulgurji": "logo-red",
      "Do'kon": "logo-green",
    };
    const logoClass = logoClasses[post.category] || "logo-green";
    const cleanTitle = post.title
      .replace(/^📋\s*/, "")
      .replace(/^\s*(#ish|ish)\s*/i, "")
      .replace(/\s+/g, " ")
      .trim();
    card.innerHTML = `
      <div class="job-card-head">
        <div class="company-logo ${logoClass}">${logoText}</div>
        <span class="job-type">Saytdan</span>
      </div>
      <div class="job-card-body">
        <p>${escapeHtml(post.category)}</p>
        <h3>${escapeHtml(cleanTitle || post.title)}</h3>
        <div class="job-meta">
          <span><svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/></svg> ${escapeHtml(post.location)}</span>
          <span>${escapeHtml(dateLabel(post.date))}</span>
        </div>
      </div>
      <div class="job-card-foot">
        <strong>${escapeHtml(post.salary)}</strong>
        <button class="job-detail-button" type="button" data-detail-index="${grid.children.length}">Batafsil</button>
      </div>
    `;
    grid.appendChild(card);
  });

  cards.splice(0, cards.length, ...[...grid.querySelectorAll(".job-card")]);
  bindDetailButtons(payload.posts);
}

function bindDetailButtons(posts) {
  const detailModal = document.querySelector("#job-detail-modal");
  const closeButton = detailModal.querySelector("[data-close-detail]");
  const callButton = document.querySelector("#detail-call");

  closeButton.addEventListener("click", () => detailModal.close());
  detailModal.addEventListener("click", (event) => {
    if (event.target === detailModal) detailModal.close();
  });

  document.querySelectorAll(".job-detail-button").forEach((button) => {
    button.addEventListener("click", () => {
      const post = posts[Number(button.dataset.detailIndex)];
      if (!post) return;

      document.querySelector("#detail-location").textContent = post.location;
      document.querySelector("#detail-title").textContent = post.title;
      document.querySelector("#detail-category").textContent = post.category;
      document.querySelector("#detail-salary").textContent = post.salary;
      document.querySelector("#detail-description").textContent = post.description;
      callButton.onclick = () => {
        detailModal.close();
        modal.showModal();
      };
      detailModal.showModal();
    });
  });
}

fetch("jobs.json", { cache: "no-store" })
  .then((response) => (response.ok ? response.json() : null))
  .then((payload) => {
    if (payload) renderTelegramJobs(payload);
  })
  .catch(() => {});
