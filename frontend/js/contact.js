// contact.js - فورم الاتصال -> POST /messages
const form = document.getElementById('contact-form');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors(form);
  hideMessage('contact-message');

  const data = {
    name: document.getElementById('name').value.trim(),
    email: document.getElementById('email').value.trim(),
    message: document.getElementById('message').value.trim()
  };

  let ok = true;
  if (data.name === '') { setError('name', 'Name is required'); ok = false; }
  if (!isValidEmail(data.email)) { setError('email', 'Enter a valid email'); ok = false; }
  if (data.message === '') { setError('message', 'Message is required'); ok = false; }
  if (!ok) return;

  try {
    await api('/messages', { method: 'POST', body: data });
    showMessage('contact-message', 'Your message was sent. Thank you!');
    form.reset();
  } catch (err) {
    showMessage('contact-message', err.message, 'error');
  }
});
