// my-donations.js - المستخدم يكتب إيميله ويشوف تبرعاته ويلغي اللي لسه received
const form = document.getElementById('search-form');
const tbody = document.getElementById('donations-body');
let currentEmail = '';

form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearErrors(form);
  const email = document.getElementById('email').value.trim();
  if (!isValidEmail(email)) { setError('email', 'Enter the email you used when donating'); return; }
  currentEmail = email;
  loadDonations();
});

async function loadDonations() {
  hideMessage('my-message');
  try {
    const donations = await api('/donations?search=' + encodeURIComponent(currentEmail));
    tbody.innerHTML = '';
    document.getElementById('table-box').classList.toggle('hidden', donations.length === 0);
    if (donations.length === 0) {
      showMessage('my-message', 'No donations found for this email.', 'error');
      return;
    }
    donations.forEach(d => {
      // زرار الإلغاء يظهر فقط لو التبرع لسه received
      let action = '';
      if (d.status === 'received') {
        action = el('button', 'btn btn-danger btn-small', 'Cancel');
        action.addEventListener('click', () => cancelDonation(d.id));
      }
      tbody.appendChild(createRow([
        '#' + d.id, d.campaign_title, formatMoney(d.amount),
        d.date.slice(0, 10), statusBadge(d.status), action
      ]));
    });
  } catch (err) {
    showMessage('my-message', err.message, 'error');
  }
}

async function cancelDonation(id) {
  if (!confirm('Cancel donation #' + id + '?')) return;
  try {
    await api('/donations/' + id + '/status', { method: 'PATCH', body: { status: 'cancelled' } });
    await loadDonations();
    showMessage('my-message', 'Donation #' + id + ' was cancelled.');
  } catch (err) {
    showMessage('my-message', err.message, 'error');
  }
}
