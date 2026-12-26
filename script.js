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

const authModal = document.querySelector("#auth-modal");
const authForm = document.querySelector("#auth-form");
const authTabs = [...document.querySelectorAll(".auth-tab")];
const authRegisterFields = document.querySelector(".auth-register-fields");
const authTitle = document.querySelector("#auth-title");
const authSubmit = document.querySelector("#auth-submit");
const authError = document.querySelector("#auth-error");
let authMode = "login";

function normalizePhone(phone) {
  return phone.replace(/[^\d+]/g, "");
}

async function hashPassword(password) {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem("shovotIshBorUsers") || "[]");
  } catch {
    return [];
  }
}

function getSession() {
  try {
    return JSON.parse(localStorage.getItem("shovotIshBorSession") || "null");
  } catch {
    return null;
  }
}

function setAuthMode(mode) {
  authMode = mode;
  authTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.authMode === mode));
  authRegisterFields.hidden = mode !== "register";
  authTitle.textContent = mode === "register" ? "Yangi profil yarating" : "Profilga kiring";
  authSubmit.innerHTML = mode === "register" ? "Ro'yxatdan o'tish <span>→</span>" : "Kirish <span>→</span>";
  authForm.elements.fullName.required = mode === "register";
  authForm.elements.password.autocomplete = mode === "register" ? "new-password" : "current-password";
  authError.textContent = "";
  const logoutButton = document.querySelector("#auth-logout");
  logoutButton.hidden = mode !== "login" || !getSession();
  if (getSession() && mode === "login") {
    authTitle.textContent = "Profilingiz";
  }
}

function updateAccountButton() {
  const session = getSession();
  const button = document.querySelector(".login-button");
  if (!button) return;
  if (session) {
    button.textContent = session.fullName || "Profil";
  } else {
    button.textContent = "Kirish";
  }
}

function openAuth(mode = "login") {
  setAuthMode(mode);
  authModal.showModal();
}

document.querySelectorAll("[data-open-auth]").forEach((button) => {
  button.addEventListener("click", () => openAuth("login"));
});

authTabs.forEach((tab) => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.authMode));
});

document.querySelector("[data-close-auth]").addEventListener("click", () => authModal.close());
document.querySelector("#auth-logout").addEventListener("click", () => {
  localStorage.removeItem("shovotIshBorSession");
  updateAccountButton();
  authModal.close();
});
authModal.addEventListener("click", (event) => {
  if (event.target === authModal) authModal.close();
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  authError.textContent = "";

  const formData = new FormData(authForm);
  const phone = normalizePhone(formData.get("phone"));
  const password = formData.get("password");

  if (!phone || password.length < 6) {
    authError.textContent = "Telefon va kamida 6 belgili parolni kiriting.";
    return;
  }

  const passwordHash = await hashPassword(password);
  const users = getUsers();

  if (authMode === "register") {
    const fullName = String(formData.get("fullName") || "").trim();
    if (!fullName) {
      authError.textContent = "Ism familiyangizni kiriting.";
      return;
    }
    if (users.some((user) => user.phone === phone)) {
      authError.textContent = "Bu telefon raqami bilan profil mavjud.";
      return;
    }

    const user = {
      fullName,
      phone,
      role: formData.get("role"),
      passwordHash,
    };
    users.push(user);
    localStorage.setItem("shovotIshBorUsers", JSON.stringify(users));
    localStorage.setItem("shovotIshBorSession", JSON.stringify({ fullName: user.fullName, phone: user.phone, role: user.role }));
  } else {
    const user = users.find((item) => item.phone === phone && item.passwordHash === passwordHash);
    if (!user) {
      authError.textContent = "Telefon raqami yoki parol noto'g'ri.";
      return;
    }
    localStorage.setItem("shovotIshBorSession", JSON.stringify({ fullName: user.fullName, phone: user.phone, role: user.role }));
  }

  authModal.close();
  authForm.reset();
  updateAccountButton();
});

document.querySelectorAll("[data-post-job]").forEach((button) => {
  button.addEventListener("click", () => {
    const session = getSession();
    if (!session) {
      openAuth("register");
      authError.textContent = "Ish joylash uchun ro'yxatdan o'ting.";
      return;
    }
    if (session.role !== "employer") {
      openAuth("login");
      authError.textContent = "Bu bo'lim faqat ish beruvchilar uchun.";
      return;
    }
    modal.showModal();
  });
});

updateAccountButton();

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
        if (!getSession()) {
          openAuth("register");
          authError.textContent = "Murojaat qilish uchun ro'yxatdan o'ting.";
        } else {
          modal.showModal();
        }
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
