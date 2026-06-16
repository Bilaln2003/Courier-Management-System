// ============================================
// Courier Management System - Frontend App
// ============================================

const API = '/api';
let currentUser = null;

// ============================================
// HELPERS
// ============================================
async function apiCall(endpoint, method = 'GET', body = null) {
  const token = localStorage.getItem('token');
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (token) options.headers['Authorization'] = `Bearer ${token}`;
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${API}${endpoint}`, options);
  const data = await res.json();

  if (res.status === 401 || res.status === 403) {
    if (res.status === 401) {
      localStorage.clear();
      window.location.href = '/';
    }
    throw new Error(data.message || 'Access denied');
  }
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `${message} <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString();
}

function formatDateTime(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

function badge(text, prefix = '') {
  const cls = prefix ? `${prefix}-${text}` : text;
  return `<span class="badge badge-${cls}">${text.replace(/_/g, ' ')}</span>`;
}

// ============================================
// AUTH
// ============================================
function checkAuth() {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  if (!token || !user) {
    window.location.href = '/';
    return;
  }
  currentUser = JSON.parse(user);
}

function loadUserInfo() {
  document.getElementById('userName').textContent = currentUser.username;
  const roleBadge = document.getElementById('userRoleBadge');
  roleBadge.className = `role-badge role-${currentUser.role}`;
  roleBadge.textContent = currentUser.role;

  // Hide admin-only elements for non-admins
  if (currentUser.role !== 'admin') {
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
  }
}

function logout() {
  localStorage.clear();
  window.location.href = '/';
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ============================================
// NAVIGATION
// ============================================
function showSection(name) {
  // Hide all sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));

  // Show selected
  const sec = document.getElementById(`sec-${name}`);
  if (sec) sec.classList.add('active');

  const navLink = document.querySelector(`.sidebar-nav a[data-section="${name}"]`);
  if (navLink) navLink.classList.add('active');

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');

  // Load data
  switch (name) {
    case 'dashboard': loadDashboard(); break;
    case 'parcels': loadParcels(); break;
    case 'couriers': loadCouriers(); break;
    case 'assignments': loadAssignments(); break;
    case 'branches': loadBranches(); break;
    case 'pricing': loadPricing(); break;
    case 'payments': loadPayments(); break;
    case 'reports': loadReports(); break;
  }
}

// ============================================
// DASHBOARD
// ============================================
async function loadDashboard() {
  try {
    if (currentUser.role === 'admin') {
      const data = await apiCall('/reports/dashboard');
      document.getElementById('statParcels').textContent = data.total_parcels;
      document.getElementById('statDelivered').textContent = data.total_delivered;
      document.getElementById('statInTransit').textContent = data.total_in_transit;
      document.getElementById('statRevenue').textContent = `$${parseFloat(data.total_revenue).toFixed(2)}`;

      const tbody = document.getElementById('recentParcelsTable');
      tbody.innerHTML = data.recent_parcels.map(p => `
        <tr>
          <td><strong>${p.tracking_number}</strong></td>
          <td>${p.receiver_name}</td>
          <td>${p.receiver_city || 'N/A'}</td>
          <td>${badge(p.status)}</td>
          <td>${badge(p.priority)}</td>
          <td>${formatDate(p.created_at)}</td>
        </tr>
      `).join('');
    } else {
      // Customer dashboard - show their parcels
      const parcels = await apiCall('/parcels');
      document.getElementById('statParcels').textContent = parcels.length;
      document.getElementById('statDelivered').textContent = parcels.filter(p => p.status === 'delivered').length;
      document.getElementById('statInTransit').textContent = parcels.filter(p => p.status === 'in_transit').length;
      document.getElementById('statRevenue').textContent = '-';

      const tbody = document.getElementById('recentParcelsTable');
      tbody.innerHTML = parcels.slice(0, 5).map(p => `
        <tr>
          <td><strong>${p.tracking_number}</strong></td>
          <td>${p.receiver_name}</td>
          <td>${p.receiver_city || 'N/A'}</td>
          <td>${badge(p.status)}</td>
          <td>${badge(p.priority)}</td>
          <td>${formatDate(p.created_at)}</td>
        </tr>
      `).join('');
    }
  } catch (err) {
    console.error('Dashboard error:', err);
  }
}

// ============================================
// PARCELS
// ============================================
async function loadParcels() {
  try {
    const status = document.getElementById('filterStatus')?.value || '';
    const priority = document.getElementById('filterPriority')?.value || '';
    let url = '/parcels';
    const params = [];
    if (status) params.push(`status=${status}`);
    if (priority) params.push(`priority=${priority}`);
    if (params.length) url += '?' + params.join('&');

    const parcels = await apiCall(url);
    const tbody = document.getElementById('parcelsTable');
    tbody.innerHTML = parcels.map(p => `
      <tr>
        <td><strong>${p.tracking_number}</strong></td>
        <td>${p.receiver_name}</td>
        <td>${p.receiver_city || 'N/A'}</td>
        <td>${p.weight ? p.weight + ' kg' : 'N/A'}</td>
        <td>${badge(p.status)}</td>
        <td>${badge(p.priority)}</td>
        <td>${formatDate(p.created_at)}</td>
        <td>
          <button class="btn btn-sm btn-outline" onclick="viewParcel(${p.id})">View</button>
          ${currentUser.role === 'admin' ? `<button class="btn btn-sm btn-secondary" onclick="openStatusModal(${p.id})">Status</button>` : ''}
        </td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openNewParcelModal() {
  document.getElementById('modalTitle').textContent = 'Create New Parcel';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group"><label>Receiver Name *</label><input type="text" id="npReceiverName" required></div>
    <div class="form-group"><label>Receiver Phone *</label><input type="text" id="npReceiverPhone" required></div>
    <div class="form-group"><label>Receiver Address *</label><input type="text" id="npReceiverAddress" required></div>
    <div class="form-group"><label>City</label><input type="text" id="npCity"></div>
    <div class="form-group"><label>ZIP Code</label><input type="text" id="npZip"></div>
    <div class="form-group"><label>Weight (kg)</label><input type="number" id="npWeight" step="0.1" min="0"></div>
    <div class="form-group"><label>Dimensions (LxWxH cm)</label><input type="text" id="npDimensions" placeholder="30x20x15"></div>
    <div class="form-group"><label>Description</label><textarea id="npDescription" rows="2"></textarea></div>
    <div class="form-group"><label>Priority</label>
      <select id="npPriority"><option value="standard">Standard</option><option value="express">Express</option><option value="overnight">Overnight</option></select>
    </div>
    <div class="form-group"><label>Estimated Delivery</label><input type="date" id="npEstimated"></div>
  `;
  document.getElementById('modalFooter').innerHTML = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="createParcel()">Create Parcel</button>
  `;
  openModal();
}

async function createParcel() {
  try {
    const data = await apiCall('/parcels', 'POST', {
      receiver_name: document.getElementById('npReceiverName').value,
      receiver_phone: document.getElementById('npReceiverPhone').value,
      receiver_address: document.getElementById('npReceiverAddress').value,
      receiver_city: document.getElementById('npCity').value,
      receiver_zip: document.getElementById('npZip').value,
      weight: document.getElementById('npWeight').value || null,
      dimensions: document.getElementById('npDimensions').value,
      description: document.getElementById('npDescription').value,
      priority: document.getElementById('npPriority').value,
      estimated_delivery: document.getElementById('npEstimated').value || null
    });
    showToast(`Parcel created! Tracking: ${data.parcel.tracking_number}`, 'success');
    closeModal();
    loadParcels();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function viewParcel(id) {
  try {
    const p = await apiCall(`/parcels/${id}`);
    document.getElementById('modalTitle').textContent = `Parcel ${p.tracking_number}`;
    document.getElementById('modalBody').innerHTML = `
      <div class="parcel-info">
        <div class="parcel-info-grid">
          <div class="parcel-info-item"><label>Tracking</label><p>${p.tracking_number}</p></div>
          <div class="parcel-info-item"><label>Status</label><p>${badge(p.status)}</p></div>
          <div class="parcel-info-item"><label>Sender</label><p>${p.sender_name}</p></div>
          <div class="parcel-info-item"><label>Priority</label><p>${badge(p.priority)}</p></div>
          <div class="parcel-info-item"><label>Receiver</label><p>${p.receiver_name}</p></div>
          <div class="parcel-info-item"><label>Phone</label><p>${p.receiver_phone}</p></div>
          <div class="parcel-info-item"><label>Address</label><p>${p.receiver_address}</p></div>
          <div class="parcel-info-item"><label>City</label><p>${p.receiver_city || 'N/A'}</p></div>
          <div class="parcel-info-item"><label>Weight</label><p>${p.weight ? p.weight + ' kg' : 'N/A'}</p></div>
          <div class="parcel-info-item"><label>Dimensions</label><p>${p.dimensions || 'N/A'}</p></div>
        </div>
      </div>
      <h4 style="margin:16px 0 12px;">Tracking History</h4>
      <div class="tracking-timeline">
        ${(p.tracking_history || []).map((h, i, arr) => `
          <div class="timeline-item ${i === arr.length - 1 ? 'current' : 'active'}">
            <div class="timeline-dot"></div>
            <div class="timeline-content">
              <h4>${h.status.replace(/_/g, ' ')}</h4>
              <p>${h.description || ''}</p>
              <p class="time">${h.location || ''} &bull; ${formatDateTime(h.timestamp)}</p>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    document.getElementById('modalFooter').innerHTML = `<button class="btn btn-secondary" onclick="closeModal()">Close</button>`;
    openModal();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openStatusModal(parcelId) {
  document.getElementById('modalTitle').textContent = 'Update Parcel Status';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group"><label>New Status</label>
      <select id="newStatus">
        <option value="pending">Pending</option>
        <option value="picked_up">Picked Up</option>
        <option value="in_transit">In Transit</option>
        <option value="out_for_delivery">Out for Delivery</option>
        <option value="delivered">Delivered</option>
        <option value="returned">Returned</option>
        <option value="cancelled">Cancelled</option>
      </select>
    </div>
    <div class="form-group"><label>Location</label><input type="text" id="statusLocation" placeholder="Current location"></div>
    <div class="form-group"><label>Description</label><input type="text" id="statusDesc" placeholder="Status description"></div>
  `;
  document.getElementById('modalFooter').innerHTML = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="updateParcelStatus(${parcelId})">Update</button>
  `;
  openModal();
}

async function updateParcelStatus(id) {
  try {
    await apiCall(`/parcels/${id}/status`, 'PUT', {
      status: document.getElementById('newStatus').value,
      location: document.getElementById('statusLocation').value,
      description: document.getElementById('statusDesc').value
    });
    showToast('Status updated successfully', 'success');
    closeModal();
    loadParcels();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================
// COURIERS
// ============================================
async function loadCouriers() {
  try {
    const couriers = await apiCall('/couriers');
    const tbody = document.getElementById('couriersTable');
    tbody.innerHTML = couriers.map(c => `
      <tr>
        <td>${c.username}</td>
        <td>${c.email}</td>
        <td>${c.vehicle_type || 'N/A'}</td>
        <td>${c.license_plate || 'N/A'}</td>
        <td>${c.current_location || 'N/A'}</td>
        <td>${c.rating ? parseFloat(c.rating).toFixed(1) + ' &#9733;' : 'N/A'}</td>
        <td>${c.total_deliveries}</td>
        <td>${c.is_available ? '<span class="badge badge-delivered">Available</span>' : '<span class="badge badge-cancelled">Unavailable</span>'}</td>
        <td>
          <button class="btn btn-sm ${c.is_available ? 'btn-danger' : 'btn-success'}" onclick="toggleAvailability(${c.id}, ${!c.is_available})">
            ${c.is_available ? 'Set Unavailable' : 'Set Available'}
          </button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function toggleAvailability(id, available) {
  try {
    await apiCall(`/couriers/${id}/availability`, 'PUT', { is_available: available });
    showToast('Availability updated', 'success');
    loadCouriers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================
// ASSIGNMENTS
// ============================================
async function loadAssignments() {
  try {
    const assignments = await apiCall('/assignments');
    const tbody = document.getElementById('assignmentsTable');
    tbody.innerHTML = assignments.map(a => `
      <tr>
        <td><strong>${a.tracking_number}</strong></td>
        <td>${a.receiver_name}</td>
        <td>${a.courier_name}</td>
        <td>${badge(a.status)}</td>
        <td>${formatDateTime(a.assigned_at)}</td>
        <td>${a.delivered_at ? formatDateTime(a.delivered_at) : 'Pending'}</td>
        <td>
          ${a.status !== 'completed' && a.status !== 'failed' ? `
            <button class="btn btn-sm btn-success" onclick="updateAssignmentStatus(${a.id}, 'completed')">Complete</button>
            <button class="btn btn-sm btn-danger" onclick="updateAssignmentStatus(${a.id}, 'failed')">Failed</button>
          ` : ''}
        </td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function openNewAssignmentModal() {
  try {
    const [parcels, couriers] = await Promise.all([
      apiCall('/parcels?status=pending'),
      apiCall('/couriers')
    ]);

    document.getElementById('modalTitle').textContent = 'Create Assignment';
    document.getElementById('modalBody').innerHTML = `
      <div class="form-group"><label>Select Parcel</label>
        <select id="assignParcel">
          <option value="">Choose a parcel...</option>
          ${parcels.map(p => `<option value="${p.id}">${p.tracking_number} - ${p.receiver_name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Select Courier</label>
        <select id="assignCourier">
          <option value="">Choose a courier...</option>
          ${couriers.filter(c => c.is_available).map(c => `<option value="${c.id}">${c.username} (${c.vehicle_type || 'N/A'})</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Notes</label><textarea id="assignNotes" rows="2"></textarea></div>
    `;
    document.getElementById('modalFooter').innerHTML = `
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="createAssignment()">Assign</button>
    `;
    openModal();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function createAssignment() {
  try {
    const parcel_id = document.getElementById('assignParcel').value;
    const courier_id = document.getElementById('assignCourier').value;
    if (!parcel_id || !courier_id) {
      showToast('Please select both parcel and courier', 'error');
      return;
    }
    await apiCall('/assignments', 'POST', {
      parcel_id: parseInt(parcel_id),
      courier_id: parseInt(courier_id),
      notes: document.getElementById('assignNotes').value
    });
    showToast('Assignment created successfully', 'success');
    closeModal();
    loadAssignments();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function updateAssignmentStatus(id, status) {
  try {
    await apiCall(`/assignments/${id}/status`, 'PUT', { status });
    showToast(`Assignment marked as ${status}`, 'success');
    loadAssignments();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================
// BRANCHES
// ============================================
async function loadBranches() {
  try {
    const branches = await apiCall('/branches');
    const tbody = document.getElementById('branchesTable');
    tbody.innerHTML = branches.map(b => `
      <tr>
        <td><strong>${b.name}</strong></td>
        <td>${b.address}</td>
        <td>${b.city}</td>
        <td>${b.phone || 'N/A'}</td>
        <td>${b.manager_name || 'Unassigned'}</td>
        <td>${b.is_active ? '<span class="badge badge-delivered">Active</span>' : '<span class="badge badge-cancelled">Inactive</span>'}</td>
        <td class="admin-only">
          ${b.is_active ? `<button class="btn btn-sm btn-danger" onclick="deactivateBranch(${b.id})">Deactivate</button>` : ''}
        </td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openNewBranchModal() {
  document.getElementById('modalTitle').textContent = 'Create New Branch';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group"><label>Branch Name *</label><input type="text" id="brName" required></div>
    <div class="form-group"><label>Address *</label><input type="text" id="brAddress" required></div>
    <div class="form-group"><label>City *</label><input type="text" id="brCity" required></div>
    <div class="form-group"><label>Phone</label><input type="text" id="brPhone"></div>
  `;
  document.getElementById('modalFooter').innerHTML = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="createBranch()">Create Branch</button>
  `;
  openModal();
}

async function createBranch() {
  try {
    await apiCall('/branches', 'POST', {
      name: document.getElementById('brName').value,
      address: document.getElementById('brAddress').value,
      city: document.getElementById('brCity').value,
      phone: document.getElementById('brPhone').value
    });
    showToast('Branch created successfully', 'success');
    closeModal();
    loadBranches();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deactivateBranch(id) {
  try {
    await apiCall(`/branches/${id}`, 'DELETE');
    showToast('Branch deactivated', 'success');
    loadBranches();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================
// PRICING
// ============================================
async function loadPricing() {
  try {
    const pricing = await apiCall('/pricing');
    const tbody = document.getElementById('pricingTable');
    tbody.innerHTML = pricing.map(p => `
      <tr>
        <td>${p.weight_min} - ${p.weight_max} kg</td>
        <td>$${parseFloat(p.base_price).toFixed(2)}</td>
        <td>$${parseFloat(p.per_km_rate).toFixed(2)}</td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function calculatePrice() {
  try {
    const weight = document.getElementById('calcWeight').value;
    if (!weight) {
      showToast('Please enter weight', 'error');
      return;
    }

    const data = await apiCall('/pricing/calculate', 'POST', {
      weight: parseFloat(weight),
      priority: document.getElementById('calcPriority').value,
      distance_km: document.getElementById('calcDistance').value ? parseFloat(document.getElementById('calcDistance').value) : null
    });

    document.getElementById('calcPrice').textContent = `$${data.total_price.toFixed(2)}`;
    document.getElementById('calcResult').style.display = 'block';
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================
// PAYMENTS
// ============================================
async function loadPayments() {
  try {
    const payments = await apiCall('/payments');
    const tbody = document.getElementById('paymentsTable');
    tbody.innerHTML = payments.map(p => `
      <tr>
        <td><strong>${p.tracking_number}</strong></td>
        <td>${p.receiver_name}</td>
        <td>$${parseFloat(p.amount).toFixed(2)}</td>
        <td>${badge(p.payment_method)}</td>
        <td>${badge(p.payment_status)}</td>
        <td>${p.transaction_id || 'N/A'}</td>
        <td>${p.paid_at ? formatDateTime(p.paid_at) : 'Pending'}</td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================
// REPORTS
// ============================================
async function loadReports() {
  try {
    const startDate = document.getElementById('reportStart')?.value || '';
    const endDate = document.getElementById('reportEnd')?.value || '';
    let params = '';
    if (startDate || endDate) {
      const p = [];
      if (startDate) p.push(`start_date=${startDate}`);
      if (endDate) p.push(`end_date=${endDate}`);
      params = '?' + p.join('&');
    }

    const [deliveries, revenue] = await Promise.all([
      apiCall(`/reports/deliveries${params}`),
      apiCall(`/reports/revenue${params}`)
    ]);

    document.getElementById('deliveryStatsTable').innerHTML = deliveries.map(d => `
      <tr><td>${badge(d.status)}</td><td>${d.count}</td></tr>
    `).join('');

    document.getElementById('revenueMethodTable').innerHTML = (revenue.by_method || []).map(r => `
      <tr><td>${badge(r.payment_method)}</td><td>${r.count}</td><td>$${parseFloat(r.total).toFixed(2)}</td></tr>
    `).join('');

    document.getElementById('revenueMonthTable').innerHTML = (revenue.by_month || []).map(r => `
      <tr><td>${r.month}</td><td>${r.count}</td><td>$${parseFloat(r.total).toFixed(2)}</td></tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================
// TRACKING (Dashboard)
// ============================================
async function dashTrackParcel() {
  const tracking = document.getElementById('dashTrackInput').value.trim();
  if (!tracking) return;

  const errorEl = document.getElementById('dashTrackError');
  const resultEl = document.getElementById('dashTrackResult');
  errorEl.style.display = 'none';
  resultEl.style.display = 'none';

  try {
    const data = await apiCall(`/parcels/track/${encodeURIComponent(tracking)}`);
    const p = data.parcel;

    document.getElementById('dashTrackInfo').innerHTML = `
      <div class="parcel-info-item"><label>Tracking</label><p>${p.tracking_number}</p></div>
      <div class="parcel-info-item"><label>Status</label><p>${badge(p.status)}</p></div>
      <div class="parcel-info-item"><label>Receiver</label><p>${p.receiver_name}</p></div>
      <div class="parcel-info-item"><label>City</label><p>${p.receiver_city || 'N/A'}</p></div>
      <div class="parcel-info-item"><label>Weight</label><p>${p.weight ? p.weight + ' kg' : 'N/A'}</p></div>
      <div class="parcel-info-item"><label>Priority</label><p>${badge(p.priority)}</p></div>
    `;

    const timeline = document.getElementById('dashTrackTimeline');
    timeline.innerHTML = data.tracking_history.map((h, i, arr) => `
      <div class="timeline-item ${i === arr.length - 1 ? 'current' : 'active'}">
        <div class="timeline-dot"></div>
        <div class="timeline-content">
          <h4>${h.status.replace(/_/g, ' ')}</h4>
          <p>${h.description}</p>
          <p class="time">${h.location} &bull; ${formatDateTime(h.timestamp)}</p>
        </div>
      </div>
    `).join('');

    resultEl.style.display = 'block';
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
}

// ============================================
// MODAL
// ============================================
function openModal() {
  document.getElementById('modalOverlay').classList.add('active');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

// Close modal on overlay click
document.getElementById('modalOverlay').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  loadUserInfo();
  loadDashboard();

  // Track input enter key
  const dashTrackInput = document.getElementById('dashTrackInput');
  if (dashTrackInput) {
    dashTrackInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') dashTrackParcel();
    });
  }
});
