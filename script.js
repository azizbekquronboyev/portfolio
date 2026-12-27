const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const locationSelect = document.querySelector("#location-select");
const cards = [...document.querySelectorAll(".job-card")];
const filters = [...document.querySelectorAll(".filter")];
const emptyState = document.querySelector("#empty-state");
let activeCategory = "all";
const supabaseConfig = window.SUPABASE_CONFIG || {};
const hasSupabaseConfig =
  supabaseConfig.url &&
  supabaseConfig.anonKey &&
  window.supabase &&
  !supabaseConfig.url.includes("YOURS");
const supabase = hasSupabaseConfig
  ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.anonKey)
  : null;

function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  const location = locationSelect.value;
  let visibleCount = 0;
  const shovotDistrictLocations = new Set([
    "Shovot",
    "Gurlan",
    "Yangibozor",
    "Pitnak",
    "Xazarasp",
    "Yangiariq",
  ]);

  cards.forEach((card) => {
    const categoryMatch = activeCategory === "all" || card.dataset.category === activeCategory;
    const locationMatch =
      location === "all" ||
      card.dataset.location === location ||
      (location === "Shovot" && shovotDistrictLocations.has(card.dataset.location));
    const searchable = (
      card.dataset.search ||
      `${card.textContent} ${card.dataset.category || ""} ${card.dataset.location || ""}`
    ).toLowerCase();
    const searchMatch = !query || searchable.includes(query);
    const visible = categoryMatch && locationMatch && searchMatch;
    card.classList.toggle("hidden", !visible);
    if (visible) visibleCount += 1;
  });

  emptyState.hidden = visibleCount !== 0;
  document.querySelector("#result-count").textContent = String(visibleCount);
  document.querySelector("#search-clear").hidden = searchInput.value.length === 0;
  document.querySelector("#clear-all-filters").hidden =
    searchInput.value.length === 0 &&
    locationSelect.value === "all" &&
    activeCategory === "all";
  updateSearchSuggestions(query);
}

function updateSearchSuggestions(query) {
  const suggestionsBox = document.querySelector("#search-suggestions");
  if (!query) {
    suggestionsBox.hidden = true;
    suggestionsBox.replaceChildren();
    return;
  }

  const unique = new Map();
  const popularTerms = [
    ["sotuvchi", "Lavozim"],
    ["o'qituvchi", "Lavozim"],
    ["haydovchi", "Lavozim"],
    ["kassir", "Lavozim"],
    ["admin", "Lavozim"],
    ["operator", "Lavozim"],
    ["omborchi", "Lavozim"],
    ["Shovot", "Hudud"],
    ["Urganch", "Hudud"],
    ["Xiva", "Hudud"],
  ];
  popularTerms.forEach(([label, type]) => {
    if (label.toLowerCase().includes(query)) unique.set(label, type);
  });
  cards.forEach((card) => {
    const title = card.querySelector("h3")?.textContent.trim();
    const category = card.dataset.category;
    const location = card.dataset.location;
    if (title && title.toLowerCase().includes(query)) unique.set(title, "Lavozim");
    if (category && category.toLowerCase().includes(query)) unique.set(category, "Yo'nalish");
    if (location && location.toLowerCase().includes(query)) unique.set(location, "Hudud");
  });

  const suggestions = [...unique.entries()].slice(0, 6);
  suggestionsBox.replaceChildren();
  suggestions.forEach(([label, type]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "search-suggestion";
    const strong = document.createElement("strong");
    strong.textContent = label;
    const meta = document.createElement("span");
    meta.textContent = type;
    button.append(strong, meta);
    button.addEventListener("click", () => {
      searchInput.value = label;
      suggestionsBox.hidden = true;
      applyFilters();
      document.querySelector("#jobs").scrollIntoView({ behavior: "smooth" });
    });
    suggestionsBox.appendChild(button);
  });
  suggestionsBox.hidden = suggestions.length === 0;
}

searchInput.addEventListener("input", () => {
  applyFilters();
});

searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    searchInput.value = "";
    applyFilters();
  }
});

locationSelect.addEventListener("change", applyFilters);

document.querySelector("#search-clear").addEventListener("click", () => {
  searchInput.value = "";
  searchInput.focus();
  applyFilters();
});

document.querySelector("#clear-all-filters").addEventListener("click", () => {
  searchInput.value = "";
  locationSelect.value = "all";
  activeCategory = "all";
  filters.forEach((filter) => {
    filter.classList.toggle("active", filter.dataset.category === "all");
  });
  applyFilters();
});
applyFilters();

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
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
  event.preventDefault();
  const submitButton = event.currentTarget.querySelector("button");
  const formData = new FormData(event.currentTarget);
  const jobId = formData.get("jobId");

  if (supabase && jobId) {
    supabase.auth.getSession().then(async ({ data: sessionData }) => {
      const user = sessionData.session?.user;
      if (!user) {
        modal.close();
        openAuth("register");
        return;
      }

      const { error } = await supabase.from("applications").insert({
        job_id: jobId,
        applicant_id: user.id,
        full_name: formData.get("name"),
        phone: normalizePhone(formData.get("phone")),
        message: formData.get("message"),
      });

      if (error) {
        submitButton.textContent = error.message;
        return;
      }

      submitButton.textContent = "Yuborildi ✓";
      submitButton.disabled = true;
      setTimeout(() => {
        modal.close();
        event.currentTarget.reset();
        submitButton.innerHTML = "Yuborish <span>→</span>";
        submitButton.disabled = false;
      }, 900);
    });
    return;
  }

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
const employerPanel = document.querySelector("#employer-panel");
const otpFields = document.querySelector(".otp-fields");
const resetPasswordField = document.querySelector(".reset-password-field");
const accountModal = document.querySelector("#account-modal");
let otpWaiting = false;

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
  otpWaiting = false;
  authTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.authMode === mode));
  authRegisterFields.hidden = mode !== "register";
  otpFields.hidden = mode !== "sms" && mode !== "reset";
  resetPasswordField.hidden = mode !== "reset";
  authForm.elements.otp.required = mode === "sms" || mode === "reset";
  authForm.elements.newPassword.required = mode === "reset";
  authForm.elements.password.hidden = mode === "sms" || mode === "reset";
  authForm.elements.password.closest("label").hidden = mode === "sms" || mode === "reset";
  authForm.elements.password.required = mode === "login" || mode === "register";
  authTitle.textContent =
    mode === "register" ? "Yangi profil yarating" :
    mode === "sms" ? "SMS orqali kirish" :
    mode === "reset" ? "Parolni tiklash" :
    "Profilga kiring";
  authSubmit.innerHTML =
    mode === "register" ? "Ro'yxatdan o'tish <span>→</span>" :
    mode === "sms" ? "SMS kodini olish <span>→</span>" :
    mode === "reset" ? "Tiklash kodini olish <span>→</span>" :
    "Kirish <span>→</span>";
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

async function openAccountModal() {
  const session = getSession();
  if (!session) {
    openAuth("login");
    return;
  }

  document.querySelector("#account-name").textContent = session.fullName || "Profil";
  document.querySelector("#account-role").textContent =
    session.role === "employer" ? "Ish beruvchi" :
    session.role === "admin" ? "Administrator" :
    "Ish izlovchi";
  document.querySelector("#account-phone").textContent = session.phone || "";
  document.querySelector("#account-avatar").textContent =
    (session.fullName || "F").charAt(0).toUpperCase();

  const employerButton = document.querySelector("#account-employer-action");
  employerButton.hidden = session.role !== "employer" && session.role !== "admin";

  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    if (user) {
      const [applicationsResult, jobsResult] = await Promise.all([
        supabase.from("applications").select("id", { count: "exact", head: true }).eq("applicant_id", user.id),
        supabase.from("jobs").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
      ]);
      document.querySelector("#account-applications-count").textContent =
        String(applicationsResult.count || 0);
      document.querySelector("#account-jobs-count").textContent =
        String(jobsResult.count || 0);
    }
  }

  accountModal.showModal();
}

window.openAccountModal = openAccountModal;

function openAuth(mode = "login") {
  setAuthMode(mode);
  authModal.showModal();
}

window.openAuthModal = openAuth;

authTabs.forEach((tab) => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.authMode));
});
document.querySelectorAll("[data-auth-mode='sms'], [data-auth-mode='reset']").forEach((button) => {
  button.addEventListener("click", () => setAuthMode(button.dataset.authMode));
});

document.querySelector("[data-close-auth]").addEventListener("click", () => authModal.close());
document.querySelector("#auth-logout").addEventListener("click", () => {
  localStorage.removeItem("shovotIshBorSession");
  updateAccountButton();
  authModal.close();
});

document.querySelector("[data-close-account]").addEventListener("click", () => accountModal.close());
accountModal.addEventListener("click", (event) => {
  if (event.target === accountModal) accountModal.close();
});
document.querySelector("#account-logout").addEventListener("click", async () => {
  if (supabase) await supabase.auth.signOut();
  localStorage.removeItem("shovotIshBorSession");
  updateAccountButton();
  accountModal.close();
});
document.querySelector("#account-employer-action").addEventListener("click", () => {
  accountModal.close();
  employerPanel.showModal();
});
document.querySelector("#account-job-action").addEventListener("click", () => {
  accountModal.close();
  document.querySelector("#jobs").scrollIntoView({ behavior: "smooth" });
});

document.querySelector("[data-close-employer]").addEventListener("click", () => {
  employerPanel.close();
});
employerPanel.addEventListener("click", (event) => {
  if (event.target === employerPanel) employerPanel.close();
});

document.querySelector("#employer-job-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const errorElement = document.querySelector("#employer-error");
  errorElement.textContent = "";

  const formData = new FormData(event.currentTarget);
  const job = {
    title: formData.get("title"),
    category: formData.get("category"),
    location: formData.get("location"),
    salary: formData.get("salary") || "Kelishiladi",
    description: formData.get("description"),
  };

  if (!supabase) {
    errorElement.textContent = "Backend ulanmagan. Supabase sozlamalarini qo'shing.";
    return;
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) {
    employerPanel.close();
    openAuth("login");
    return;
  }

  const { error } = await supabase.from("jobs").insert({
    owner_id: user.id,
    ...job,
    status: "pending",
  });

  if (error) {
    errorElement.textContent = error.message;
    return;
  }

  employerPanel.close();
  event.currentTarget.reset();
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
  const otp = String(formData.get("otp") || "").trim();
  const newPassword = String(formData.get("newPassword") || "");

  if (!phone) {
    authError.textContent = "Telefon raqamingizni kiriting.";
    return;
  }

  if ((authMode === "login" || authMode === "register") && password.length < 6) {
    authError.textContent = "Telefon va kamida 6 belgili parolni kiriting.";
    return;
  }

  if (supabase) {
    try {
      if (authMode === "sms" || authMode === "reset") {
        if (!otpWaiting) {
          const { error } = await supabase.auth.signInWithOtp({
            phone,
            options: authMode === "reset" ? { shouldCreateUser: false } : { shouldCreateUser: true },
          });
          if (error) throw error;
          otpWaiting = true;
          authSubmit.innerHTML = "SMS kodini tasdiqlash <span>→</span>";
          authError.textContent = "SMS tasdiqlash kodi yuborildi.";
          authForm.elements.otp.required = true;
          return;
        }

        if (otp.length !== 6) {
          authError.textContent = "6 xonali SMS kodini kiriting.";
          return;
        }

        const { data, error } = await supabase.auth.verifyOtp({
          phone,
          token: otp,
          type: "sms",
        });
        if (error) throw error;

        if (authMode === "reset") {
          if (newPassword.length < 6) {
            authError.textContent = "Yangi parol kamida 6 belgidan iborat bo‘lsin.";
            return;
          }
          const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
          if (updateError) throw updateError;
        }

        if (data?.session) {
          const user = data.session.user;
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .maybeSingle();
          localStorage.setItem(
            "shovotIshBorSession",
            JSON.stringify({
              fullName: profile?.full_name || user.phone,
              phone: user.phone,
              role: profile?.role || "jobseeker",
            })
          );
          updateAccountButton();
        }
        authModal.close();
        authForm.reset();
        otpWaiting = false;
        return;
      }

      if (authMode === "register") {
        const fullName = String(formData.get("fullName") || "").trim();
        if (!fullName) {
          authError.textContent = "Ism familiyangizni kiriting.";
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          phone,
          password,
          options: {
            data: {
              full_name: fullName,
              role: formData.get("role"),
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          authError.textContent = "SMS tasdiqlash kodi yuborildi. Telefonni tasdiqlang.";
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ phone, password });
        if (error) throw error;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", user.id)
          .maybeSingle();
        localStorage.setItem(
          "shovotIshBorSession",
          JSON.stringify({
            fullName: profile?.full_name || user.phone,
            phone: user.phone,
            role: profile?.role || "jobseeker",
          })
        );
        updateAccountButton();
      }
      authModal.close();
      authForm.reset();
      return;
    } catch (error) {
      authError.textContent = error.message || "Kirish vaqtida xatolik yuz berdi.";
      return;
    }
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
    employerPanel.showModal();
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
  applyFilters();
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
      document.querySelector('#modal-form [name="jobId"]').value = post.id || "";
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

function bindStaticDetailButtons() {
  const detailModal = document.querySelector("#job-detail-modal");
  const callButton = document.querySelector("#detail-call");

  document.querySelectorAll("[data-static-detail]").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".job-card");
      document.querySelector("#detail-location").textContent =
        card.dataset.location || "Hudud";
      document.querySelector("#detail-title").textContent =
        card.querySelector("h3")?.textContent || "Ish o'rinlari";
      document.querySelector("#detail-category").textContent =
        card.dataset.category || "Ish";
      document.querySelector("#detail-salary").textContent =
        card.querySelector(".job-card-foot strong")?.textContent.trim() || "Kelishiladi";

      const company = card.querySelector(".job-card-body > p")?.textContent || "";
      const meta = [...card.querySelectorAll(".job-meta span")].map((item) => item.textContent.trim()).join("\n");
      document.querySelector("#detail-description").textContent =
        `${company}\n${meta}\n\nBatafsil ma'lumotlar uchun murojaat qiling.`;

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

bindStaticDetailButtons();

fetch("jobs.json", { cache: "no-store" })
  .then((response) => (response.ok ? response.json() : null))
  .then(async (payload) => {
    if (!payload) payload = { channel: "Xorazm_ish", posts: [] };

    if (supabase) {
      const { data: jobs, error } = await supabase
        .from("jobs")
        .select("id,title,description,category,location,salary,created_at")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(40);

      if (!error && jobs?.length) {
        const websiteJobs = jobs.map((job) => ({
          id: job.id,
          title: job.title,
          description: job.description,
          category: job.category,
          location: job.location,
          salary: job.salary || "Kelishiladi",
          date: job.created_at,
          link: "",
        }));
        payload.posts = [...websiteJobs, ...payload.posts];
      }
    }

    if (payload.posts.length) renderTelegramJobs(payload);
  })
  .catch(() => {});
