// admin-donors.js - إدارة المتبرعين: إضافة / تعديل / حذف
const form = document.getElementById('donor-form');
const tbody = document.getElementById('donors-body');
let editingId = null;

async function loadTable() {
  try {
    const donors = await api('/donors');
    tbody.innerHTML = '';
    donors.forEach(d => {
      const editBtn = el('button', 'btn btn-outline btn-small', 'Edit');
      editBtn.addEventListener('click', () => startEdit(d));
      const delBtn = el('button', 'btn btn-danger btn-small', 'Delete');
      delBtn.addEventListener('click', () => deleteDonor(d));
      const actions = el('div');
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      tbody.appendChild(createRow([
        d.id, d.name, d.email, d.donations_count, formatMoney(d.total_donated), actions
      ]));
    });
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

function startEdit(d) {
  editingId = d.id;
  document.getElementById('name').value = d.name;
  document.getElementById('email').value = d.email;
  document.getElementById('form-title').textContent = 'Edit donor #' + d.id;
  document.getElementById('cancel-edit').classList.remove('hidden');
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  editingId = null;
  form.reset();
  clearErrors(form);
  document.getElementById('form-title').textContent = 'Add a new donor';
  document.getElementById('cancel-edit').classList.add('hidden');
}
document.getElementById('cancel-edit').addEventListener('click', resetForm);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors(form);
  hideMessage('page-message');

  const data = {
    name: document.getElementById('name').value.trim(),
    email: document.getElementById('email').value.trim()
  };
  let ok = true;
  if (data.name === '') { setError('name', 'Name is required'); ok = false; }
  if (!isValidEmail(data.email)) { setError('email', 'Enter a valid email'); ok = false; }
  if (!ok) return;

  try {
    if (editingId) {
      await api('/donors/' + editingId, { method: 'PUT', body: data });
      showMessage('page-message', 'Donor updated successfully.');
    } else {
      await api('/donors', { method: 'POST', body: data });
      showMessage('page-message', 'Donor added successfully.');
    }
    resetForm();
    loadTable();
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
});

async function deleteDonor(d) {
  if (!confirm('Delete donor "' + d.name + '" and all their donations?')) return;
  try {
    await api('/donors/' + d.id, { method: 'DELETE' });
    showMessage('page-message', 'Donor deleted.');
    loadTable();
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

loadTable();
