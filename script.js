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
