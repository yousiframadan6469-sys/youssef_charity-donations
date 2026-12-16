// admin-dashboard.js - كروت الإحصائيات (GET /stats) + آخر 5 تبرعات
async function loadDashboard() {
  try {
    const s = await api('/stats');
    document.getElementById('stat-campaigns').textContent = s.activeCampaigns;
    document.getElementById('stat-raised').textContent = formatMoney(s.totalRaised);
    document.getElementById('stat-donors').textContent = s.donors;
    document.getElementById('stat-month').textContent = s.donationsThisMonth;

    const latest = await api('/donations?limit=5');
    const tbody = document.getElementById('latest-body');
    tbody.innerHTML = '';
    latest.forEach(d => tbody.appendChild(createRow([
      '#' + d.id, d.donor_name, d.campaign_title, formatMoney(d.amount),
      d.date.slice(0, 10), statusBadge(d.status)
    ])));
  } catch (err) {
    showMessage('dash-message', err.message, 'error');
  }
}
loadDashboard();
