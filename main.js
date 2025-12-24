let isScormConnected = false;

document.addEventListener("DOMContentLoaded", function () {

  // SCORM init
  if (!window.pipwerks || !pipwerks.SCORM) {
    console.warn('[SCORM] Wrapper not found.');
  } else {
    isScormConnected = pipwerks.SCORM.init();
    if (!isScormConnected) {
      console.error('[SCORM] init() failed.');
    } else {
      fetchLearnerData();
    }
  }

  // Search
  const searchInput = document.getElementById("searchInput");
  const searchButton = document.getElementById("searchButton");
  const serviceCards = document.querySelectorAll(".service-card");
  const noResults = document.getElementById("noResults");

  function showAllCards() {
    serviceCards.forEach(card => card.style.display = "");
    noResults.style.display = "none";
  }

  function performSearch() {
    const searchText = (searchInput?.value || "").trim();

    if (searchText === "") {
      showAllCards();
      return;
    }

    let hasVisibleCards = false;

    serviceCards.forEach(card => {
      const title = card.getAttribute("data-title") || "";
      if (title.includes(searchText)) {
        card.style.display = "";
        hasVisibleCards = true;
      } else {
        card.style.display = "none";
      }
    });

    noResults.style.display = hasVisibleCards ? "none" : "block";
  }

  if (searchButton) searchButton.addEventListener("click", performSearch);

  if (searchInput) {
    searchInput.addEventListener("keypress", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        performSearch();
      }
    });

    searchInput.addEventListener("input", function () {
      if (searchInput.value.trim() === "") showAllCards();
    });
  }

  // Floating Contact Form
  const contactBtn = document.getElementById("floatingContactBtn");
  const contactForm = document.getElementById("floatingContactForm");
  const closeBtn = document.getElementById("closeContactForm");
  const navContactLink = document.getElementById("navContactLink");

  function toggleContactForm() {
    if (contactForm) contactForm.classList.toggle("active");
  }

  function openContactForm() {
    if (contactForm) contactForm.classList.add("active");
  }

  if (contactBtn) contactBtn.addEventListener("click", toggleContactForm);
  if (closeBtn) closeBtn.addEventListener("click", toggleContactForm);

  if (navContactLink) {
    navContactLink.addEventListener("click", function (e) {
      e.preventDefault();
      openContactForm();
    });
  }

  // Form validation + submit + SCORM interaction
  const contactFormElement = document.getElementById("contactForm");
  const contactNameInput = document.getElementById("contactName");
  const contactEmailInput = document.getElementById("contactEmail");
  const contactMessageInput = document.getElementById("contactMessage");
  const submitBtn = document.getElementById("submitBtn");
  const submitBtnWrapper = document.getElementById("submitBtnWrapper");

  function getTooltipMessage() {
    const missing = [];

    if (!contactNameInput || !contactEmailInput || !contactMessageInput) return "";

    if (contactNameInput.value.trim() === "") missing.push("שם מלא");
    if (contactEmailInput.value.trim() === "") missing.push("אימייל");
    else if (!contactEmailInput.validity.valid) missing.push("אימייל תקין");
    if (contactMessageInput.value.trim() === "") missing.push("הודעה");

    return missing.length ? `אנא מלא את השדות הבאים: ${missing.join(", ")}` : "";
  }

  function updateTooltip() {
    if (!submitBtnWrapper || !submitBtn) return;

    const msg = getTooltipMessage();
    const existing = bootstrap.Tooltip.getInstance(submitBtnWrapper);
    if (existing) existing.dispose();

    if (submitBtn.disabled && msg) {
      submitBtnWrapper.setAttribute("data-bs-title", msg);
      submitBtnWrapper.setAttribute("title", msg);

      new bootstrap.Tooltip(submitBtnWrapper, {
        placement: "top",
        trigger: "hover",
        html: false
      });
    } else {
      submitBtnWrapper.removeAttribute("data-bs-title");
      submitBtnWrapper.removeAttribute("title");
    }
  }

  function checkFormValidity() {
    if (!contactNameInput || !contactEmailInput || !contactMessageInput || !submitBtn) return;

    const isNameValid = contactNameInput.value.trim() !== "";
    const isEmailValid = contactEmailInput.value.trim() !== "" && contactEmailInput.validity.valid;
    const isMsgValid = contactMessageInput.value.trim() !== "";

    submitBtn.disabled = !(isNameValid && isEmailValid && isMsgValid);
    updateTooltip();
  }

  if (contactFormElement) {
    if (contactNameInput) {
      contactNameInput.addEventListener("input", function () {
        const filtered = this.value.replace(/[^א-תa-zA-Z\s'-]/g, "");
        if (this.value !== filtered) this.value = filtered;
        checkFormValidity();
      });
    }

    if (contactEmailInput) {
      contactEmailInput.addEventListener("blur", function () {
        if (contactEmailInput.value.trim() !== "" && !contactEmailInput.validity.valid) {
          contactEmailInput.classList.add("is-invalid");
        } else {
          contactEmailInput.classList.remove("is-invalid");
        }
        checkFormValidity();
      });

      contactEmailInput.addEventListener("input", function () {
        if (contactEmailInput.classList.contains("is-invalid") && contactEmailInput.validity.valid) {
          contactEmailInput.classList.remove("is-invalid");
        }
        checkFormValidity();
      });
    }

    if (contactMessageInput) {
      contactMessageInput.addEventListener("input", checkFormValidity);
    }

    checkFormValidity();

    contactFormElement.addEventListener("submit", function (e) {
      e.preventDefault();

      if (!contactFormElement.checkValidity()) {
        e.stopPropagation();
        if (contactEmailInput && !contactEmailInput.validity.valid) {
          contactEmailInput.classList.add("is-invalid");
          contactFormElement.classList.add("was-validated");
        }
        return;
      }

      alert("תודה! פנייתך התקבלה.");

      const interaction = {
        id: "contact_form_submission",
        type: "fill-in",
        student_response: `Name: ${contactNameInput.value.trim()}, Email: ${contactEmailInput.value.trim()}, Message: ${contactMessageInput.value.trim()}`,
        result: "correct",
        correct_responses: ["submitted"]
      };

      sendInteractionsBatchToLMS([interaction]);

      if (contactForm) contactForm.classList.remove("active");
      contactFormElement.reset();
      contactFormElement.classList.remove("was-validated");

      const inputs = contactFormElement.querySelectorAll("input, textarea");
      inputs.forEach(i => i.classList.remove("is-invalid", "is-valid"));
      checkFormValidity();
    });
  }

  if (submitBtnWrapper) updateTooltip();

  // Hamburger aria sync
  const navbarToggler = document.querySelector(".navbar-toggler");
  const mainNavbar = document.getElementById("mainNavbar");
  const navbarTitleSubtitle = document.querySelector(".navbar-title-subtitle");

  if (navbarToggler && mainNavbar) {
    function syncAriaExpanded() {
      const isExpanded = mainNavbar.classList.contains("show");
      navbarToggler.setAttribute("aria-expanded", isExpanded.toString());
    }

    function toggleTitleSubtitle() {
      if (!navbarTitleSubtitle) return;
      navbarTitleSubtitle.style.display = mainNavbar.classList.contains("show") ? "none" : "";
    }

    ["show.bs.collapse","hide.bs.collapse","shown.bs.collapse","hidden.bs.collapse"].forEach(ev => {
      mainNavbar.addEventListener(ev, function () {
        syncAriaExpanded();
        toggleTitleSubtitle();
      });
    });

    navbarToggler.addEventListener("click", function () {
      setTimeout(syncAriaExpanded, 50);
    });
  }

  // SCORM helper functions
  function fetchLearnerData() {
    if (!isScormConnected) return;
    const learnerName = pipwerks.SCORM.get("cmi.core.student_name") || "";
    const nameEl = document.getElementById("learner-name");
    if (nameEl && learnerName) nameEl.textContent = learnerName;
  }

  function sendInteractionsBatchToLMS(interactions) {
    if (!Array.isArray(interactions) || interactions.length === 0) return;
    if (!isScormConnected) return;

    const scorm = pipwerks.SCORM;
    let i = parseInt(scorm.get("cmi.interactions._count") || "0", 10);
    if (!Number.isFinite(i)) i = 0;

    interactions.forEach((it) => {
      const base = `cmi.interactions.${i}`;
      scorm.set(`${base}.id`, it.id);
      scorm.set(`${base}.type`, it.type);
      scorm.set(`${base}.student_response`, it.student_response);
      scorm.set(`${base}.result`, it.result);
      scorm.set(`${base}.correct_responses.0.pattern`, it.correct_responses);
      i += 1;
    });

    scorm.save();
  }

});

window.addEventListener("beforeunload", saveAndCloseSession);

function saveAndCloseSession() {
  if (isScormConnected && window.pipwerks && pipwerks.SCORM) {
    pipwerks.SCORM.save();
    pipwerks.SCORM.quit();
  }
}
