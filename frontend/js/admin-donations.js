// admin-donations.js - جدول التبرعات + فلتر بالحالة + تغيير الحالة (PATCH) + حذف
const tbody = document.getElementById('donations-body');
const filter = document.getElementById('status-filter');

async function loadTable() {
  try {
    const url = filter.value ? '/donations?status=' + filter.value : '/donations';
    const donations = await api(url);
    tbody.innerHTML = '';
    if (donations.length === 0) showMessage('page-message', 'No donations found.', 'error');

    donations.forEach(d => {
      // قائمة اختيار الحالة داخل الصف
      const select = el('select');
      ['received', 'confirmed', 'cancelled'].forEach(s => {
        const o = el('option', '', s);
        o.value = s;
        if (s === d.status) o.selected = true;
        select.appendChild(o);
      });
      select.addEventListener('change', () => changeStatus(d.id, select.value));

      const delBtn = el('button', 'btn btn-danger btn-small', 'Delete');
      delBtn.addEventListener('click', () => deleteDonation(d.id));

      tbody.appendChild(createRow([
        '#' + d.id, d.donor_name, d.campaign_title, formatMoney(d.amount),
        d.date.slice(0, 10), select, delBtn
      ]));
    });
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

async function changeStatus(id, status) {
  hideMessage('page-message');
  try {
    await api('/donations/' + id + '/status', { method: 'PATCH', body: { status } });
    showMessage('page-message', 'Donation #' + id + ' is now ' + status + '.');
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
  loadTable();     // نعيد التحميل (عشان لو الطلب فشل الحالة ترجع زي ما كانت)
}

async function deleteDonation(id) {
  if (!confirm('Delete donation #' + id + '?')) return;
  try {
    await api('/donations/' + id, { method: 'DELETE' });
    showMessage('page-message', 'Donation deleted.');
    loadTable();
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

filter.addEventListener('change', () => { hideMessage('page-message'); loadTable(); });
loadTable();
