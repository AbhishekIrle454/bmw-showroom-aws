let allCars = [];
let isAdminUnlocked = false;

const carsGrid = document.getElementById('carsGrid');
const filterBar = document.getElementById('filterBar');
const carModelSelect = document.getElementById('carModel');
const enquiryForm = document.getElementById('enquiryForm');
const confirmationBanner = document.getElementById('confirmationBanner');
const dbStatusBadge = document.getElementById('dbStatusBadge');

// Admin Modal Elements
const adminModal = document.getElementById('adminModal');
const openAdminBtn = document.getElementById('openAdminBtn');
const closeAdminBtn = document.getElementById('closeAdminBtn');
const passcodeGate = document.getElementById('passcodeGate');
const adminPasscodeInput = document.getElementById('adminPasscode');
const unlockAdminBtn = document.getElementById('unlockAdminBtn');
const passcodeError = document.getElementById('passcodeError');
const adminDashboardContent = document.getElementById('adminDashboardContent');
const leadsTableBody = document.getElementById('leadsTableBody');
const leadCount = document.getElementById('leadCount');
const refreshLeadsBtn = document.getElementById('refreshLeadsBtn');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  checkHealth();
  loadCars();
});

// Check Server & PostgreSQL Health
async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (data.database === 'Connected') {
      dbStatusBadge.textContent = '● AWS RDS / PostgreSQL Online';
      dbStatusBadge.style.color = '#10B981';
    } else {
      dbStatusBadge.textContent = '● DB Disconnected';
      dbStatusBadge.style.color = '#EF4444';
    }
  } catch {
    dbStatusBadge.textContent = '● Server Offline';
  }
}

// Fetch Cars from API
async function loadCars() {
  try {
    const res = await fetch('/api/cars');
    allCars = await res.json();
    renderCars(allCars);
    populateModelDropdown(allCars);
  } catch (err) {
    carsGrid.innerHTML = '<p>Failed to load BMW lineup. Please refresh.</p>';
  }
}

// Render Car Cards
function renderCars(cars) {
  carsGrid.innerHTML = cars
    .map(
      (car) => `
      <article class="car-card">
        <div class="car-image-wrap">
          <span class="car-badge">${car.badge}</span>
          <img
            src="${car.image}"
            alt="${car.name}"
            loading="lazy"
            onerror="this.parentElement.innerHTML='<div class=\\'image-fallback\\'><span>${car.name}</span><small style=\\'color:#94A3B8;margin-top:6px;\\'>BMW M-Sport Showroom</small></div>'"
          />
        </div>
        <div class="car-body">
          <div class="car-title-row">
            <h3>${car.name}</h3>
            <span class="car-price">${car.price}</span>
          </div>
          <p class="car-powertrain">${car.powertrain}</p>

          <div class="specs-grid">
            <div class="spec-item spec-full">
              <small>Engine / Motor</small>
              <strong>${car.engine}</strong>
            </div>
            <div class="spec-item">
              <small>Output</small>
              <strong>${car.horsepower}</strong>
            </div>
            <div class="spec-item">
              <small>0–100 km/h</small>
              <strong>${car.zeroToHundred}</strong>
            </div>
          </div>

          <button class="btn-primary btn-enquire" onclick="selectCarForEnquiry('${car.name}')">
            Enquire Now
          </button>
        </div>
      </article>
    `
    )
    .join('');
}

// Populate Enquiry Dropdown
function populateModelDropdown(cars) {
  cars.forEach((car) => {
    const option = document.createElement('option');
    option.value = car.name;
    option.textContent = `${car.name} (${car.price})`;
    carModelSelect.appendChild(option);
  });
}

// Filter Buttons
filterBar.addEventListener('click', (e) => {
  if (!e.target.classList.contains('filter-btn')) return;

  document.querySelectorAll('.filter-btn').forEach((btn) => btn.classList.remove('active'));
  e.target.classList.add('active');

  const filter = e.target.dataset.filter;
  if (filter === 'All') {
    renderCars(allCars);
  } else {
    const filtered = allCars.filter((car) => car.tags.includes(filter));
    renderCars(filtered);
  }
});

// Scroll to Enquiry Form & Pre-select Model
window.selectCarForEnquiry = function (modelName) {
  carModelSelect.value = modelName;
  document.getElementById('enquiry-section').scrollIntoView({ behavior: 'smooth' });
  document.getElementById('fullName').focus();
};

// Handle Enquiry Form Submit
enquiryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  confirmationBanner.classList.add('hidden');
  confirmationBanner.classList.remove('error');

  const formData = Object.fromEntries(new FormData(enquiryForm).entries());
  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Registering Enquiry...';

  try {
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Submission failed');
    }

    confirmationBanner.innerHTML = `
      <strong>Enquiry Confirmed!</strong> Reference ID: <strong>${data.enquiry.enquiry_ref}</strong><br/>
      Our BMW Concierge desk for <strong>${data.enquiry.city}</strong> will reach out regarding your <strong>${data.enquiry.model}</strong> shortly.
    `;
    confirmationBanner.classList.remove('hidden');
    enquiryForm.reset();
  } catch (err) {
    confirmationBanner.textContent = err.message;
    confirmationBanner.classList.add('error');
    confirmationBanner.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Showroom Enquiry';
  }
});

// Admin Modal Controls
openAdminBtn.addEventListener('click', () => {
  adminModal.classList.remove('hidden');
  if (isAdminUnlocked) {
    fetchEnquiries();
  }
});

closeAdminBtn.addEventListener('click', () => {
  adminModal.classList.add('hidden');
});

unlockAdminBtn.addEventListener('click', () => {
  if (adminPasscodeInput.value.trim() === 'abcd@123') {
    isAdminUnlocked = true;
    passcodeError.textContent = '';
    passcodeGate.classList.add('hidden');
    adminDashboardContent.classList.remove('hidden');
    fetchEnquiries();
  } else {
    passcodeError.textContent = 'Invalid passcode';
  }
});

refreshLeadsBtn.addEventListener('click', fetchEnquiries);

// Fetch & Render Live Enquiries from DB
async function fetchEnquiries() {
  leadsTableBody.innerHTML = '<tr><td colspan="7">Loading live leads from PostgreSQL...</td></tr>';
  try {
    const res = await fetch('/api/enquiries');
    const enquiries = await res.json();
    leadCount.textContent = `${enquiries.length} Total Leads`;

    if (enquiries.length === 0) {
      leadsTableBody.innerHTML = '<tr><td colspan="7">No enquiries submitted yet.</td></tr>';
      return;
    }

    leadsTableBody.innerHTML = enquiries
      .map(
        (lead) => `
        <tr>
          <td><strong>${lead.enquiry_ref}</strong></td>
          <td>
            <strong>${escapeHtml(lead.full_name)}</strong><br/>
            <small style="color:#94A3B8;">${escapeHtml(lead.message || 'No notes')}</small>
          </td>
          <td>
            ${escapeHtml(lead.phone)}<br/>
            <small style="color:#94A3B8;">${escapeHtml(lead.email)} • ${escapeHtml(lead.city)}</small>
          </td>
          <td>
            <strong>${escapeHtml(lead.model)}</strong><br/>
            <small style="color:#00A0E3;">${escapeHtml(lead.enquiry_type)}</small>
          </td>
          <td>${escapeHtml(lead.timeline)}</td>
          <td>
            <select class="status-select" onchange="updateLeadStatus(${lead.id}, this.value)">
              <option value="New" ${lead.status === 'New' ? 'selected' : ''}>New</option>
              <option value="Contacted" ${lead.status === 'Contacted' ? 'selected' : ''}>Contacted</option>
              <option value="Test Drive Scheduled" ${lead.status === 'Test Drive Scheduled' ? 'selected' : ''}>Test Drive Scheduled</option>
            </select>
          </td>
          <td>
            <button class="btn-delete" onclick="deleteLead(${lead.id})">Delete</button>
          </td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    leadsTableBody.innerHTML = '<tr><td colspan="7">Error loading database records.</td></tr>';
  }
}

window.updateLeadStatus = async function (id, status) {
  try {
    await fetch(`/api/enquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  } catch {
    alert('Failed to update status.');
  }
};

window.deleteLead = async function (id) {
  if (!confirm('Delete this enquiry record?')) return;
  try {
    await fetch(`/api/enquiries/${id}`, { method: 'DELETE' });
    fetchEnquiries();
  } catch {
    alert('Failed to delete enquiry.');
  }
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}