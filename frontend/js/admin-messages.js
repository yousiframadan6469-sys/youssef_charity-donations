// admin-messages.js - رسائل فورم الاتصال: قراءة + علّم كمقروءة (PATCH) + حذف
const list = document.getElementById('messages');

async function loadMessages() {
  try {
    const messages = await api('/messages');
    list.innerHTML = '';
    if (messages.length === 0) showMessage('page-message', 'No messages.', 'error');

    messages.forEach(m => {
      const card = el('div', 'msg-card' + (m.is_read ? '' : ' unread'));
      card.appendChild(el('strong', '', m.name));
      card.appendChild(el('small', '', '  ' + m.email + '  -  ' + m.created_at));
      card.appendChild(el('p', '', m.message));

      if (!m.is_read) {
        const readBtn = el('button', 'btn btn-outline btn-small', 'Mark as read');
        readBtn.addEventListener('click', () => markRead(m.id));
        card.appendChild(readBtn);
      }
      const delBtn = el('button', 'btn btn-danger btn-small', 'Delete');
      delBtn.addEventListener('click', () => deleteMessage(m.id));
      card.appendChild(delBtn);

      list.appendChild(card);
    });
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

async function markRead(id) {
  hideMessage('page-message');
  try {
    await api('/messages/' + id, { method: 'PATCH' });
    loadMessages();
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

async function deleteMessage(id) {
  if (!confirm('Delete this message?')) return;
  try {
    await api('/messages/' + id, { method: 'DELETE' });
    loadMessages();
    showMessage('page-message', 'Message deleted.');
  } catch (err) {
    showMessage('page-message', err.message, 'error');
  }
}

loadMessages();
