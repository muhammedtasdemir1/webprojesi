
/**
 * İşlem Rehberi - Ana Uygulama Mantığı (app.js)
 * Filtreleme, gelişmiş arama, detay modalı,
 * belge kontrolü ve tema yönetimi
 */

document.addEventListener("DOMContentLoaded", () => {

  // --- DOM Elementleri ---
  const guidesGrid = document.getElementById("guidesGrid");
  const emptyState = document.getElementById("emptyState");
  const categoryTabs = document.getElementById("categoryTabs");
  const searchInput = document.getElementById("searchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const resultsCount = document.getElementById("resultsCount");
  const resetFilterBtn = document.getElementById("resetFilterBtn");
  const emptyClearBtn = document.getElementById("emptyClearBtn");
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const toast = document.getElementById("toast");
  const toastMessage = document.getElementById("toastMessage");

  // --- Modal Elementleri ---
  const guideModal = document.getElementById("guideModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalCloseBottomBtn = document.getElementById("modalCloseBottomBtn");
  const modalIcon = document.getElementById("modalIcon");
  const modalCategoryTag = document.getElementById("modalCategoryTag");
  const modalTitle = document.getElementById("modalTitle");
  const modalEstimatedTime = document.getElementById("modalEstimatedTime");
  const modalCost = document.getElementById("modalCost");
  const modalEligibilityList = document.getElementById("modalEligibilityList");
  const modalDocumentsList = document.getElementById("modalDocumentsList");
  const docProgressBar = document.getElementById("docProgressBar");
  const docProgressText = document.getElementById("docProgressText");
  const modalStepsTimeline = document.getElementById("modalStepsTimeline");
  const modalSourceTitle = document.getElementById("modalSourceTitle");
  const modalSourcePlatform = document.getElementById("modalSourcePlatform");
  const modalSourceLink = document.getElementById("modalSourceLink");
  const modalPrintBtn = document.getElementById("modalPrintBtn");
  const modalShareBtn = document.getElementById("modalShareBtn");

  // --- Durum Yönetimi ---
  let activeCategory = "all";
  let searchQuery = "";
  let currentOpenGuide = null;

  // --- Kaydedilen Belge İşaretlemeleri ---
  const STORAGE_DOCS_KEY = "islem_rehberi_checked_docs";

  let checkedDocsMap = {};

  try {
    const saved = localStorage.getItem(STORAGE_DOCS_KEY);

    if (saved) {
      checkedDocsMap = JSON.parse(saved);
    }

  } catch (e) {
    checkedDocsMap = {};
  }

  // --- Türkçe Duyarlı Arama ---
  function normalizeTr(text) {

    if (!text) return "";

    return text
      .toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .trim();
  }

  // --- Kategori Sekmelerini Oluşturma ---
  function renderCategories() {

    categoryTabs.innerHTML = "";

    CATEGORIES.forEach((cat) => {

      let count = 0;

      if (cat.id === "all") {
        count = GUIDES_DATA.length;
      } else {
        count = GUIDES_DATA.filter(
          (g) => g.category === cat.id
        ).length;
      }

      const pill = document.createElement("button");

      pill.className =
        `category-pill ${activeCategory === cat.id ? "active" : ""}`;

      pill.setAttribute("data-category", cat.id);

      pill.innerHTML = `
        <i class="fa-solid ${cat.icon}"></i>
        <span>${cat.label}</span>
        <span class="pill-count">${count}</span>
      `;

      pill.addEventListener("click", () => {

        activeCategory = cat.id;

        renderCategories();
        applyFilters();

      });

      categoryTabs.appendChild(pill);

    });
  }

  // --- GELİŞMİŞ ARAMA VE FİLTRELEME ---
  function applyFilters() {

    const normalizedQuery = normalizeTr(searchQuery);

    // Aranan ifadeyi kelimelere ayır
    const searchWords = normalizedQuery
      .split(/\s+/)
      .filter(Boolean);

    const filtered = GUIDES_DATA.filter((guide) => {

      // Kategori kontrolü
      const matchesCategory =
        activeCategory === "all" ||
        guide.category === activeCategory;

      if (!matchesCategory) return false;

      // Aranabilecek bütün bilgileri birleştir
      const searchableText = normalizeTr([

        guide.title,
        guide.shortDesc,
        guide.categoryLabel,

        ...guide.requiredDocuments.map(
          (doc) => doc.name + " " + (doc.note || "")
        ),

        ...guide.whoCanApply,

        ...guide.steps.map(
          (step) => step.title + " " + step.desc
        )

      ].join(" "));

      // Kelimelerin sırası önemli olmadan arama yap
      return searchWords.every((word) =>
        searchableText.includes(word)
      );

    });

    renderGuideCards(filtered);
    updateFilterMeta(filtered.length);

  }

  // --- Rehber Kartlarını Ekrana Basma ---
  function renderGuideCards(guides) {

    guidesGrid.innerHTML = "";

    if (guides.length === 0) {

      guidesGrid.style.display = "none";
      emptyState.classList.add("active");

      return;
    }

    guidesGrid.style.display = "grid";
    emptyState.classList.remove("active");

    guides.forEach((guide) => {

      const card = document.createElement("article");

      card.className = "guide-card";
      card.setAttribute("data-id", guide.id);

      card.innerHTML = `
        <div>
          <div class="guide-card-header">

            <div class="guide-card-icon">
              <i class="fa-solid ${guide.icon}"></i>
            </div>

            <span class="guide-card-badge">
              ${guide.badge || guide.categoryLabel}
            </span>

          </div>

          <h3 class="guide-card-title">
            ${guide.title}
          </h3>

          <p class="guide-card-desc">
            ${guide.shortDesc}
          </p>
        </div>

        <div>

          <div class="guide-card-meta">

            <span class="meta-item">
              <i class="fa-regular fa-clock"></i>
              ${guide.estimatedTime}
            </span>

            <span class="meta-item">
              <i class="fa-solid fa-tag"></i>
              ${guide.cost}
            </span>

          </div>

          <div class="guide-card-footer">

            <button class="btn-open-guide"
                    data-id="${guide.id}">

              <span>Rehberi İncele</span>

              <i class="fa-solid fa-arrow-right"></i>

            </button>

          </div>

        </div>
      `;

      const openBtn = card.querySelector(".btn-open-guide");

      openBtn.addEventListener("click", () => {
        openGuideModal(guide.id);
      });

      const titleEl = card.querySelector(".guide-card-title");

      titleEl.style.cursor = "pointer";

      titleEl.addEventListener("click", () => {
        openGuideModal(guide.id);
      });

      guidesGrid.appendChild(card);

    });
  }

  // --- Filtre Sayacını Güncelleme ---
  function updateFilterMeta(matchCount) {

    resultsCount.textContent =
      `${matchCount} rehber listeleniyor`;

    const isFiltered =
      activeCategory !== "all" ||
      searchQuery.length > 0;

    if (isFiltered) {

      resetFilterBtn.classList.add("active");

    } else {

      resetFilterBtn.classList.remove("active");

    }

    if (searchQuery.length > 0) {

      clearSearchBtn.classList.add("active");

    } else {

      clearSearchBtn.classList.remove("active");

    }
  }

  // --- Filtreleri Sıfırlama ---
  function resetAllFilters() {

    activeCategory = "all";
    searchQuery = "";
    searchInput.value = "";

    renderCategories();
    applyFilters();

  }

  // --- Rehber Detayını Gösterme ---
  function openGuideModal(guideId) {

    const guide = GUIDES_DATA.find(
      (g) => g.id === guideId
    );

    if (!guide) return;

    currentOpenGuide = guide;

    // Üst başlık bilgileri
    modalIcon.innerHTML =
      `<i class="fa-solid ${guide.icon}"></i>`;

    modalCategoryTag.textContent = guide.categoryLabel;

    modalTitle.textContent = guide.title;

    modalEstimatedTime.innerHTML =
      `<i class="fa-regular fa-clock"></i>
       ${guide.estimatedTime}`;

    modalCost.innerHTML =
      `<i class="fa-solid fa-tag"></i>
       ${guide.cost}`;

    // --- Kimler Başvurabilir? ---
    modalEligibilityList.innerHTML = "";

    guide.whoCanApply.forEach((item) => {

      const li = document.createElement("li");

      li.className = "eligibility-item";

      li.innerHTML = `
        <i class="fa-solid fa-circle-check"></i>
        <span>${item}</span>
      `;

      modalEligibilityList.appendChild(li);

    });

    // --- Gerekli Belgeler ---
    modalDocumentsList.innerHTML = "";

    const totalDocs = guide.requiredDocuments.length;

    let checkedCount = 0;

    guide.requiredDocuments.forEach((doc) => {

      const storageKey = `${guide.id}_${doc.id}`;

      const isChecked = !!checkedDocsMap[storageKey];

      if (isChecked) checkedCount++;

      const li = document.createElement("li");

      li.className =
        `document-item ${isChecked ? "checked" : ""}`;

      li.innerHTML = `
        <input
          type="checkbox"
          id="chk_${storageKey}"
          class="document-checkbox"
          ${isChecked ? "checked" : ""}
        >

        <div class="document-info">

          <label for="chk_${storageKey}"
                 class="document-name">

            ${doc.name}

          </label>

          ${doc.note ? `
            <span class="document-note">
              <i class="fa-solid fa-circle-info"></i>
              ${doc.note}
            </span>
          ` : ""}

        </div>
      `;

      const chk = li.querySelector(".document-checkbox");

      chk.addEventListener("change", (e) => {

        const checked = e.target.checked;

        checkedDocsMap[storageKey] = checked;

        try {

          localStorage.setItem(
            STORAGE_DOCS_KEY,
            JSON.stringify(checkedDocsMap)
          );

        } catch (err) {}

        if (checked) {

          li.classList.add("checked");

        } else {

          li.classList.remove("checked");

        }

        updateDocumentProgress(guide);

      });

      modalDocumentsList.appendChild(li);

    });

    updateDocumentProgressBar(
      checkedCount,
      totalDocs
    );

    // --- Adım Adım İşlem Süreci ---
    modalStepsTimeline.innerHTML = "";

    guide.steps.forEach((step) => {

      const stepDiv = document.createElement("div");

      stepDiv.className = "timeline-step";

      stepDiv.innerHTML = `

        <div class="step-marker">
          ${step.stepNumber}
        </div>

        <div class="step-content">

          <h4 class="step-heading">
            ${step.title}
          </h4>

          <p class="step-description">
            ${step.desc}
          </p>

        </div>
      `;

      modalStepsTimeline.appendChild(stepDiv);

    });

    // --- Resmî Kaynak Bağlantısı ---
    modalSourceTitle.textContent =
      guide.officialSource.title;

    modalSourcePlatform.textContent =
      guide.officialSource.platformName;

    modalSourceLink.href =
      guide.officialSource.url;

    // Modalı aç
    guideModal.classList.add("active");

    document.body.style.overflow = "hidden";

    window.location.hash = guide.id;

  }

  // --- Belge İlerleme Durumu ---
  function updateDocumentProgress(guide) {

    if (!guide) return;

    const totalDocs = guide.requiredDocuments.length;

    let checkedCount = 0;

    guide.requiredDocuments.forEach((doc) => {

      const key = `${guide.id}_${doc.id}`;

      if (checkedDocsMap[key]) {
        checkedCount++;
      }

    });

    updateDocumentProgressBar(
      checkedCount,
      totalDocs
    );

  }

  // --- İlerleme Çubuğu ---
  function updateDocumentProgressBar(checked, total) {

    const percentage = total > 0
      ? Math.round((checked / total) * 100)
      : 0;

    docProgressBar.style.width = `${percentage}%`;

    docProgressText.textContent =
      `${checked} / ${total} Tamamlandı (%${percentage})`;

  }

  // --- Modalı Kapatma ---
  function closeGuideModal() {

    guideModal.classList.remove("active");

    document.body.style.overflow = "";

    currentOpenGuide = null;

    if (window.location.hash) {

      history.replaceState(null, null, " ");

    }
  }

  // --- Bildirim Gösterme ---
  function showToast(message) {

    toastMessage.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {

      toast.classList.remove("show");

    }, 3000);

  }

  // --- Tema Yönetimi ---
  const THEME_STORAGE_KEY = "islem_rehberi_theme";

  function applyTheme(theme) {

    if (theme === "dark") {

      document.documentElement.setAttribute(
        "data-theme",
        "dark"
      );

      themeToggleBtn.innerHTML =
        '<i class="fa-solid fa-sun"></i>';

      themeToggleBtn.setAttribute(
        "title",
        "Aydınlık Temaya Geç"
      );

    } else {

      document.documentElement.removeAttribute(
        "data-theme"
      );

      themeToggleBtn.innerHTML =
        '<i class="fa-solid fa-moon"></i>';

      themeToggleBtn.setAttribute(
        "title",
        "Karanlık Temaya Geç"
      );

    }
  }

  const savedTheme =
    localStorage.getItem(THEME_STORAGE_KEY) ||
    (
      window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
    );

  applyTheme(savedTheme);

  themeToggleBtn.addEventListener("click", () => {

    const isDark =
      document.documentElement.getAttribute("data-theme")
      === "dark";

    const nextTheme = isDark ? "light" : "dark";

    applyTheme(nextTheme);

    try {

      localStorage.setItem(
        THEME_STORAGE_KEY,
        nextTheme
      );

    } catch (e) {}

  });

  // --- Canlı Arama ---
  searchInput.addEventListener("input", (e) => {

    searchQuery = e.target.value;

    applyFilters();

  });

  // --- Aramayı Temizleme ---
  clearSearchBtn.addEventListener("click", () => {

    searchQuery = "";
    searchInput.value = "";

    searchInput.focus();

    applyFilters();

  });

  // --- Filtreleri Sıfırlama ---
  resetFilterBtn.addEventListener(
    "click",
    resetAllFilters
  );

  emptyClearBtn.addEventListener(
    "click",
    resetAllFilters
  );

  // --- Hızlı Arama Butonları ---
  document.querySelectorAll(".tag-btn").forEach((tagBtn) => {

    tagBtn.addEventListener("click", () => {

      const term = tagBtn.getAttribute("data-search");

      searchQuery = term;
      searchInput.value = term;

      applyFilters();

      searchInput.focus();

    });

  });

  // --- Klavye Kısayolları ---
  document.addEventListener("keydown", (e) => {

    if (
      e.key === "/" &&
      document.activeElement !== searchInput
    ) {

      e.preventDefault();

      searchInput.focus();
      searchInput.select();

    } else if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "k"
    ) {

      e.preventDefault();

      searchInput.focus();
      searchInput.select();

    } else if (e.key === "Escape") {

      if (guideModal.classList.contains("active")) {

        closeGuideModal();

      }
    }
  });

  // --- Modal Kapatma Olayları ---
  modalCloseBtn.addEventListener(
    "click",
    closeGuideModal
  );

  modalCloseBottomBtn.addEventListener(
    "click",
    closeGuideModal
  );

  guideModal.addEventListener("click", (e) => {

    if (e.target === guideModal) {

      closeGuideModal();

    }

  });

  // --- Yazdır / PDF ---
  modalPrintBtn.addEventListener("click", () => {

    window.print();

  });

  // --- Rehber Bağlantısını Paylaşma ---
  modalShareBtn.addEventListener("click", async () => {

    if (!currentOpenGuide) return;

    const shareUrl =
      `${window.location.origin}${window.location.pathname}#${currentOpenGuide.id}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {

      try {

        await navigator.clipboard.writeText(shareUrl);

        showToast("Rehber bağlantısı panoya kopyalandı!");

      } catch (err) {

        showToast("Bağlantı kopyalanamadı.");

      }

    } else {

      prompt(
        "Bu rehberin bağlantısını kopyalayın:",
        shareUrl
      );

    }

  });

  // --- Alt Bilgi Rehber Linkleri ---
  document.querySelectorAll(".footer-quick-link")
    .forEach((link) => {

      link.addEventListener("click", (e) => {

        e.preventDefault();

        const guideId =
          link.getAttribute("data-guide-id");

        openGuideModal(guideId);

      });

    });

  // --- Logo Tıklama ---
  document.getElementById("homeLogo")
    .addEventListener("click", (e) => {

      e.preventDefault();

      resetAllFilters();

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

    });

  // --- URL Hash Kontrolü ---
  function checkUrlHash() {

    const hash =
      window.location.hash.replace("#", "");

    if (hash) {

      const match = GUIDES_DATA.find(
        (g) => g.id === hash
      );

      if (match) {

        openGuideModal(match.id);

      }

    }

  }

  // --- İlk Başlatma ---
  renderCategories();

  applyFilters();

  checkUrlHash();

  window.addEventListener(
    "hashchange",
    checkUrlHash
  );

});
// --- Favorilere Ekleme Sistemi ---
document.addEventListener("DOMContentLoaded", () => {

  const favoritesBtn = document.getElementById("favoritesBtn");
  const favoritesCount = document.getElementById("favoritesCount");
  const guidesGrid = document.getElementById("guidesGrid");

  let favorites = [];
  let showOnlyFavorites = false;

  try {
    favorites = JSON.parse(
      localStorage.getItem("islem_rehberi_favorites") || "[]"
    );
  } catch (error) {
    favorites = [];
  }

  // Favorileri kaydet
  function saveFavorites() {
    localStorage.setItem(
      "islem_rehberi_favorites",
      JSON.stringify(favorites)
    );

    updateFavorites();
  }

  // Favori butonlarını güncelle
  function updateFavorites() {

    favoritesCount.textContent = favorites.length;

    favoritesBtn.style.color =
      showOnlyFavorites ? "#ef4444" : "";

    const cards = guidesGrid.querySelectorAll(".guide-card");

    cards.forEach(card => {

      const guideId = card.getAttribute("data-id");

      const isFavorite = favorites.includes(guideId);

      let button = card.querySelector(".favorite-button");

      if (!button) {

        button = document.createElement("button");

        button.type = "button";
        button.className = "favorite-button";

        button.style.cssText = `
          background: transparent;
          border: 1px solid #64748b;
          border-radius: 8px;
          padding: 10px;
          cursor: pointer;
          font-size: 16px;
          margin-left: 8px;
        `;

        button.addEventListener("click", event => {

          event.preventDefault();
          event.stopPropagation();

          if (favorites.includes(guideId)) {

            favorites = favorites.filter(
              id => id !== guideId
            );

          } else {

            favorites.push(guideId);

          }

          saveFavorites();

        });

        card.querySelector(".guide-card-footer")
          .appendChild(button);
      }

      button.innerHTML = isFavorite
        ? '<i class="fa-solid fa-heart"></i>'
        : '<i class="fa-regular fa-heart"></i>';

      button.style.color = isFavorite
        ? "#ef4444"
        : "#94a3b8";

      button.title = isFavorite
        ? "Favorilerden çıkar"
        : "Favorilere ekle";

      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", String(isFavorite));

      card.style.display =
        showOnlyFavorites && !isFavorite
          ? "none"
          : "";

    });

    const visibleCount = [...cards].filter(
      card => card.style.display !== "none"
    ).length;

    document.getElementById("resultsCount").textContent =
      showOnlyFavorites
        ? `${visibleCount} favori rehber listeleniyor`
        : `${cards.length} rehber listeleniyor`;

  }

  // Favorilerim butonu
  favoritesBtn.addEventListener("click", () => {

    showOnlyFavorites = !showOnlyFavorites;

    updateFavorites();

  });

    // Arama ve kategori değişikliklerini takip et
  const observer = new MutationObserver(() => {
    updateFavorites();
  });

  observer.observe(guidesGrid, {
    childList: true
  });

  updateFavorites();

});
// ==========================================
// İŞLEM ADIMLARI KONTROL LİSTESİ
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

  const timeline = document.getElementById("modalStepsTimeline");

  if (!timeline) return;

  const STORAGE_KEY = "islem_rehberi_checked_steps";

  let checkedSteps = {};

  try {
    checkedSteps = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    ) || {};
  } catch (error) {
    checkedSteps = {};
  }

  // İlerleme alanı
  const progressContainer = document.createElement("div");

  progressContainer.style.cssText = `
    margin-bottom: 24px;
    padding: 16px;
    border: 1px solid #64748b;
    border-radius: 12px;
  `;

  progressContainer.innerHTML = `
    <div style="
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      gap: 10px;
    ">
      <strong>İşlem İlerlemesi</strong>
      <strong id="stepProgressPercent">%0</strong>
    </div>

    <div style="
      height: 10px;
      background: rgba(148, 163, 184, 0.25);
      border-radius: 10px;
      overflow: hidden;
    ">
      <div id="stepProgressBar" style="
        width: 0%;
        height: 100%;
        background: #22c55e;
        border-radius: 10px;
        transition: width 0.3s ease;
      "></div>
    </div>

    <div id="stepProgressText" style="
      margin-top: 12px;
      font-size: 14px;
    ">
      Henüz hiçbir adım tamamlanmadı.
    </div>
  `;

  timeline.before(progressContainer);

  const progressBar = document.getElementById(
    "stepProgressBar"
  );

  const progressPercent = document.getElementById(
    "stepProgressPercent"
  );

  const progressText = document.getElementById(
    "stepProgressText"
  );

  // İşaretlemeleri kaydet
  function saveSteps() {

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(checkedSteps)
      );
    } catch (error) {
      console.error("İşlem adımları kaydedilemedi.");
    }

  }

  // İlerleme durumunu güncelle
  function updateStepProgress(guide) {

    const total = guide.steps.length;

    const completed = guide.steps.filter(
      (step, index) => {
        const key = `${guide.id}_${index}`;
        return checkedSteps[key] === true;
      }
    ).length;

    const remaining = total - completed;

    const percentage = total > 0
      ? Math.round((completed / total) * 100)
      : 0;

    progressBar.style.width = `${percentage}%`;

    progressPercent.textContent = `%${percentage}`;

    progressText.textContent =
      `${completed} / ${total} adım tamamlandı. ` +
      `${remaining} adım kaldı.`;

    if (total > 0 && completed === total) {

      progressText.textContent =
        "Tebrikler! Tüm işlem adımlarını tamamladınız.";

      progressText.style.color = "#22c55e";

    } else {

      progressText.style.color = "";

    }

  }

  // Tamamlanan adımın görünümünü değiştir
  function updateStepStyle(stepElement, checked) {

    const heading = stepElement.querySelector(
      ".step-heading"
    );

    const marker = stepElement.querySelector(
      ".step-marker"
    );

    if (heading) {

      heading.style.textDecoration =
        checked ? "line-through" : "";

      heading.style.color =
        checked ? "#22c55e" : "";

    }

    if (marker) {

      if (!marker.dataset.originalText) {
        marker.dataset.originalText =
          marker.textContent.trim();
      }

      marker.style.background =
        checked ? "#22c55e" : "";

      marker.style.color =
        checked ? "#ffffff" : "";

      marker.textContent =
        checked ? "✓" : marker.dataset.originalText;

    }

  }

  // İşlem adımlarına kontrol kutusu ekle
  function initializeStepChecklist() {

    const guideId = window.location.hash.substring(1);

    const guide = GUIDES_DATA.find(
      item => item.id === guideId
    );

    if (!guide) return;

    const stepElements = timeline.querySelectorAll(
      ".timeline-step"
    );

    stepElements.forEach((stepElement, index) => {

      if (stepElement.querySelector(".step-checkbox")) {
        return;
      }

      const content = stepElement.querySelector(
        ".step-content"
      );

      if (!content) return;

      const key = `${guide.id}_${index}`;

      const checked = checkedSteps[key] === true;

      const label = document.createElement("label");

      label.style.cssText = `
        display: flex;
        align-items: center;
        gap: 10px;
        margin-top: 12px;
        cursor: pointer;
        font-size: 14px;
      `;

      const checkbox = document.createElement("input");

      checkbox.type = "checkbox";
      checkbox.className = "step-checkbox";
      checkbox.checked = checked;

      checkbox.style.cssText = `
        width: 18px;
        height: 18px;
        cursor: pointer;
        accent-color: #22c55e;
      `;

      const labelText = document.createElement("span");

      labelText.textContent = checked
        ? "Adım tamamlandı"
        : "Bu adımı tamamladım";

      label.appendChild(checkbox);
      label.appendChild(labelText);

      content.appendChild(label);

      updateStepStyle(stepElement, checked);

      checkbox.addEventListener("change", () => {

        checkedSteps[key] = checkbox.checked;

        labelText.textContent = checkbox.checked
          ? "Adım tamamlandı"
          : "Bu adımı tamamladım";

        saveSteps();

        updateStepStyle(
          stepElement,
          checkbox.checked
        );

        updateStepProgress(guide);

      });

    });

    updateStepProgress(guide);

  }

  // Rehber değişikliklerini takip et
  const stepObserver = new MutationObserver(() => {

    initializeStepChecklist();

  });

  stepObserver.observe(timeline, {
    childList: true
  });

  window.addEventListener(
    "hashchange",
    initializeStepChecklist
  );

  initializeStepChecklist();

});