import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  update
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

const leadsList = document.getElementById("leadsList");
const loadingBox = document.getElementById("loadingBox");
const errorBox = document.getElementById("errorBox");
const emptyBox = document.getElementById("emptyBox");
const totalLeads = document.getElementById("totalLeads");
const newLeads = document.getElementById("newLeads");
const searchInput = document.getElementById("searchInput");
const refreshBtn = document.getElementById("refreshBtn");

let allLeads = [];

function formatDate(dateString) {
  if (!dateString) return "No date";

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  return date.toLocaleString();
}

function escapeHtml(text) {
  if (!text) return "";
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizePhoneForWhatsApp(phone) {
  const digits = (phone || "").replace(/\D/g, "");

  if (!digits) return "";
  if (digits.startsWith("92")) return digits;
  if (digits.startsWith("0")) return "92" + digits.slice(1);

  return digits;
}

function updateSummary(leads) {
  totalLeads.textContent = leads.length;

  const newCount = leads.filter((lead) => {
    return (lead.status || "").toLowerCase() === "new";
  }).length;

  newLeads.textContent = newCount;
}

async function updateLeadStatus(id, newStatus) {
  try {
    await update(ref(db, "propertyLeads/" + id), {
      status: newStatus
    });
  } catch (error) {
    alert("Error updating status");
    console.error("Status update error:", error);
  }
}

function attachStatusEvents() {
  document.querySelectorAll(".status-select").forEach((select) => {
    select.addEventListener("change", async (e) => {
      const id = e.target.getAttribute("data-id");
      const newStatus = e.target.value;
      await updateLeadStatus(id, newStatus);
    });
  });
}

function renderLeads(leads) {
  leadsList.innerHTML = "";

  if (!leads.length) {
    emptyBox.style.display = "block";
    return;
  }

  emptyBox.style.display = "none";

  leads.forEach((lead) => {
    const name = escapeHtml(lead.name || "No Name");
    const phone = escapeHtml(lead.phone || "");
    const interest = escapeHtml(lead.interest || "Not specified");
    const location = escapeHtml(lead.location || "Not specified");
    const budget = escapeHtml(lead.budget || "Not specified");
    const message = escapeHtml(lead.message || "No message");
    const status = escapeHtml(lead.status || "new");
    const createdAt = formatDate(lead.createdAt);
    const whatsappPhone = normalizePhoneForWhatsApp(lead.phone || "");

    const whatsappText = encodeURIComponent(
      `Hello ${lead.name || ""}, thank you for your interest in property options.`
    );

    const card = document.createElement("article");
    card.className = "lead-card";
    card.innerHTML = `
      <div class="lead-top">
        <div>
          <div class="lead-name">${name}</div>
          <div class="lead-date">${createdAt}</div>
        </div>
        <div class="status-badge">${status}</div>
      </div>

      <div class="lead-details">
        <div class="detail-box">
          <h4>Phone</h4>
          <p>${phone}</p>
        </div>

        <div class="detail-box">
          <h4>Interested In</h4>
          <p>${interest}</p>
        </div>

        <div class="detail-box">
          <h4>Preferred Area</h4>
          <p>${location}</p>
        </div>

        <div class="detail-box">
          <h4>Budget</h4>
          <p>${budget}</p>
        </div>

        <div class="detail-box full">
          <h4>Message</h4>
          <p>${message}</p>
        </div>
      </div>

      <div class="lead-actions">
        <a class="action-btn call-btn" href="tel:${phone}">Call</a>

        <a
          class="action-btn whatsapp-btn"
          href="https://wa.me/${whatsappPhone}?text=${whatsappText}"
          target="_blank"
        >
          WhatsApp
        </a>

        <select class="status-select" data-id="${lead.id}">
          <option value="new" ${status.toLowerCase() === "new" ? "selected" : ""}>New</option>
          <option value="contacted" ${status.toLowerCase() === "contacted" ? "selected" : ""}>Contacted</option>
          <option value="closed" ${status.toLowerCase() === "closed" ? "selected" : ""}>Closed</option>
          <option value="not interested" ${status.toLowerCase() === "not interested" ? "selected" : ""}>Not Interested</option>
        </select>
      </div>
    `;

    leadsList.appendChild(card);
  });

  attachStatusEvents();
}

function applySearch() {
  const q = searchInput.value.trim().toLowerCase();

  if (!q) {
    renderLeads(allLeads);
    updateSummary(allLeads);
    return;
  }

  const filtered = allLeads.filter((lead) => {
    return (
      (lead.name || "").toLowerCase().includes(q) ||
      (lead.phone || "").toLowerCase().includes(q) ||
      (lead.location || "").toLowerCase().includes(q) ||
      (lead.interest || "").toLowerCase().includes(q) ||
      (lead.message || "").toLowerCase().includes(q) ||
      (lead.status || "").toLowerCase().includes(q)
    );
  });

  renderLeads(filtered);
  updateSummary(filtered);
}

function loadLeads() {
  loadingBox.style.display = "block";
  errorBox.style.display = "none";
  errorBox.textContent = "";

  const leadsRef = ref(db, "propertyLeads");

  onValue(
    leadsRef,
    (snapshot) => {
      loadingBox.style.display = "none";

      const data = snapshot.val();

      if (!data) {
        allLeads = [];
        renderLeads([]);
        updateSummary([]);
        return;
      }

      const leadsArray = Object.keys(data).map((key) => ({
        id: key,
        ...data[key]
      }));

      leadsArray.sort((a, b) => {
        const aTime = new Date(a.createdAt || 0).getTime();
        const bTime = new Date(b.createdAt || 0).getTime();
        return bTime - aTime;
      });

      allLeads = leadsArray;
      applySearch();
    },
    (error) => {
      loadingBox.style.display = "none";
      errorBox.style.display = "block";
      errorBox.textContent =
        "Error loading leads: " + (error.message || "Unknown error");
    }
  );
}

searchInput.addEventListener("input", applySearch);

refreshBtn.addEventListener("click", () => {
  loadLeads();
});

loadLeads();