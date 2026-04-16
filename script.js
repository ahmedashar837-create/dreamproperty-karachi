import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  set
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAJLU7ghxUF-bCSkL_Ym_OKSyFx_Q29kuA",
  authDomain: "real-state-75bc3.firebaseapp.com",
  databaseURL: "https://real-state-75bc3-default-rtdb.firebaseio.com",
  projectId: "real-state-75bc3",
  storageBucket: "real-state-75bc3.firebasestorage.app",
  messagingSenderId: "588197981777",
  appId: "1:588197981777:web:44d2abaed876bc842b5270",
  measurementId: "G-1N57NHWTFK"
};
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
const navbar = document.getElementById("navbar");
const leadForm = document.getElementById("leadForm");
const formSuccess = document.getElementById("formSuccess");
const formGeneralError = document.getElementById("formGeneralError");
const submitBtn = document.getElementById("submitBtn");
const counters = document.querySelectorAll(".counter");
const filterButtons = document.querySelectorAll(".filter-pill");
const areaCards = document.querySelectorAll(".area-card");

if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("show");
  });
}

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("show");
  });
});

window.addEventListener("scroll", () => {
  if (!navbar) return;

  if (window.scrollY > 30) {
    navbar.classList.add("scrolled");
  } else {
    navbar.classList.remove("scrolled");
  }
});

function animateCounter(counter) {
  const target = Number(counter.getAttribute("data-target")) || 0;
  const increment = Math.max(1, Math.ceil(target / 60));
  let current = 0;

  const updateCounter = () => {
    current += increment;

    if (current >= target) {
      current = target;
    }

    counter.textContent = target >= 10 ? current + "+" : current;

    if (current < target) {
      requestAnimationFrame(updateCounter);
    }
  };

  updateCounter();
}

if (counters.length) {
  const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach((counter) => {
    counterObserver.observe(counter);
  });
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedFilter = button.getAttribute("data-filter");

    filterButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");

    areaCards.forEach((card) => {
      const area = card.getAttribute("data-area");

      if (selectedFilter === "all" || area === selectedFilter) {
        card.classList.remove("hidden");
      } else {
        card.classList.add("hidden");
      }
    });
  });
});

function setError(id, message) {
  const el = document.getElementById(id);
  if (el) el.textContent = message;
}

function clearErrors() {
  setError("nameError", "");
  setError("phoneError", "");
  setError("interestError", "");
  setError("locationError", "");

  if (formSuccess) formSuccess.textContent = "";
  if (formGeneralError) formGeneralError.textContent = "";
}

function isValidPhone(phone) {
  const cleaned = phone.replace(/\s+/g, "");
  return /^(?:\+92|92|0)?3\d{9}$/.test(cleaned);
}

function setLoading(isLoading) {
  if (!submitBtn) return;

  if (isLoading) {
    submitBtn.classList.add("loading");
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";
  } else {
    submitBtn.classList.remove("loading");
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit Inquiry";
  }
}

if (leadForm) {
  leadForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    clearErrors();

    const name = document.getElementById("name")?.value.trim() || "";
    const phone = document.getElementById("phone")?.value.trim() || "";
    const interest = document.getElementById("interest")?.value.trim() || "";
    const location = document.getElementById("location")?.value.trim() || "";
    const budget = document.getElementById("budget")?.value.trim() || "";
    const message = document.getElementById("message")?.value.trim() || "";

    let hasError = false;

    if (name.length < 3) {
      setError("nameError", "Please enter a valid full name.");
      hasError = true;
    }

    if (!isValidPhone(phone)) {
      setError("phoneError", "Please enter a valid Pakistani mobile number.");
      hasError = true;
    }

    if (!interest) {
      setError("interestError", "Please select a property type.");
      hasError = true;
    }

    if (!location) {
      setError("locationError", "Please select a preferred area.");
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);

    const payload = {
      name,
      phone,
      interest,
      location,
      budget,
      message,
      source: "real-estate-landing-page",
      status: "new",
      createdAt: new Date().toISOString()
    };

    try {
      const leadsRef = ref(db, "propertyLeads");
      const newLeadRef = push(leadsRef);

      await set(newLeadRef, payload);

      if (formSuccess) {
        formSuccess.textContent = "Inquiry saved successfully. Opening WhatsApp...";
      }

      const whatsappNumber = "923001234567";
      const whatsappText =
        `Hello, I want property details.%0A` +
        `Name: ${encodeURIComponent(name)}%0A` +
        `Phone: ${encodeURIComponent(phone)}%0A` +
        `Interested In: ${encodeURIComponent(interest)}%0A` +
        `Preferred Area: ${encodeURIComponent(location)}%0A` +
        `Budget: ${encodeURIComponent(budget || "Not specified")}%0A` +
        `Message: ${encodeURIComponent(message || "No message")}`;

      leadForm.reset();

      setTimeout(() => {
        window.open(`https://wa.me/${whatsappNumber}?text=${whatsappText}`, "_blank");
      }, 500);
    } catch (error) {
      console.error("Realtime DB save error:", error);

      if (formGeneralError) {
        formGeneralError.textContent =
          "Firebase error: " + (error.message || "Unknown error");
      }
    } finally {
      setLoading(false);
    }
  });
}