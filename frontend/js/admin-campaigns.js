// admin-campaigns.js - جدول الحملات + إضافة (POST) + تعديل (PUT) + حذف (DELETE)
const form = document.getElementById('campaign-form');
const tbody = document.getElementById('campaigns-body');
let editingId = null;      // null = وضع الإضافة، رقم = وضع التعديل

async function loadTable() {
  try {
    const campaigns = await api('/campaigns');
    tbody.innerHTML = '';
    campaigns.forEach(c => {
      const editBtn = el('button', 'btn btn-outline btn-small', 'Edit');
      editBtn.addEventListener('click', () => startEdit(c.id));
      const delBtn = el('button', 'btn btn-danger btn-small', 'Delete');
      delBtn.addEventListener('click', () => deleteCampaign(c));
      const actions = el('div');
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      tbody.appendChild(createRow([
        c.id, c.title, c.category, formatMoney(c.goal), formatMoney(c.raised),
        c.end_date, statusBadge(c.status), actions
      ]));
    });
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

// تعبئة الفورم من GET /campaigns/:id
async function startEdit(id) {
  try {
    const c = await api('/campaigns/' + id);
    editingId = id;
    document.getElementById('title').value = c.title;
    document.getElementById('category').value = c.category;
    document.getElementById('goal').value = c.goal;
    document.getElementById('end_date').value = c.end_date;
    document.getElementById('status').value = c.status;
    document.getElementById('image_url').value = c.image_url || '';
    document.getElementById('description').value = c.description || '';
    document.getElementById('form-title').textContent = 'Edit campaign #' + id;
    document.getElementById('cancel-edit').classList.remove('hidden');
    form.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

function resetForm() {
  editingId = null;
  form.reset();
  clearErrors(form);
  document.getElementById('form-title').textContent = 'Add a new campaign';
  document.getElementById('cancel-edit').classList.add('hidden');
}
document.getElementById('cancel-edit').addEventListener('click', resetForm);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors(form);
  hideMessage('page-message');

  const data = {
    title: document.getElementById('title').value.trim(),
    category: document.getElementById('category').value.trim(),
    goal: document.getElementById('goal').value,
    end_date: document.getElementById('end_date').value,
    status: document.getElementById('status').value,
    image_url: document.getElementById('image_url').value.trim(),
    description: document.getElementById('description').value.trim()
  };

  let ok = true;
  if (data.title === '') { setError('title', 'Title is required'); ok = false; }
  if (data.category === '') { setError('category', 'Category is required'); ok = false; }
  if (data.goal === '' || isNaN(data.goal) || Number(data.goal) <= 0) { setError('goal', 'Goal must be greater than 0'); ok = false; }
  if (data.end_date === '') { setError('end_date', 'End date is required'); ok = false; }
  if (!ok) return;

  try {
    if (editingId) {
      await api('/campaigns/' + editingId, { method: 'PUT', body: data });
      showMessage('page-message', 'Campaign updated successfully.');
    } else {
      await api('/campaigns', { method: 'POST', body: data });
      showMessage('page-message', 'Campaign added successfully.');
    }
    resetForm();
    loadTable();       // نحدّث الجدول من غير reload
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
});

async function deleteCampaign(c) {
  if (!confirm('Delete "' + c.title + '" and all its donations?')) return;
  try {
    await api('/campaigns/' + c.id, { method: 'DELETE' });
    showMessage('page-message', 'Campaign deleted.');
    loadTable();
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

loadTable();
