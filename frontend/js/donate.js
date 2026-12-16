// donate.js - فورم التبرع + التحقق + إرسال POST /donations
const form = document.getElementById('donate-form');
const amountInput = document.getElementById('amount');
const messageInput = document.getElementById('message');

// نملأ قائمة الحملات المفتوحة، ولو جاي من زرار Donate نختار الحملة تلقائياً
async function loadCampaignOptions() {
  try {
    const campaigns = await api('/campaigns');
    const select = document.getElementById('campaign');
    campaigns.filter(c => c.status === 'active').forEach(c => {
      const option = el('option', '', c.title);
      option.value = c.id;
      select.appendChild(option);
    });
    const id = getParam('id');
    if (id) select.value = id;
  } catch (err) {
    showMessage('form-message', err.message, 'error');
  }
}

// أزرار المبالغ السريعة
document.querySelectorAll('.quick button').forEach(btn => {
  btn.addEventListener('click', () => { amountInput.value = btn.dataset.amount; });
});

// عداد حروف الرسالة (الحد 200)
messageInput.addEventListener('input', () => {
  document.getElementById('counter').textContent = messageInput.value.length + ' / 200';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();                 // نمنع إعادة تحميل الصفحة
  clearErrors(form);
  hideMessage('form-message');

  const data = {
    name: document.getElementById('name').value.trim(),
    email: document.getElementById('email').value.trim(),
    campaign_id: document.getElementById('campaign').value,
    amount: amountInput.value,
    message: messageInput.value.trim()
  };

  // ----- التحقق (validation) -----
  let ok = true;
  if (data.name === '') { setError('name', 'Name is required'); ok = false; }
  if (!isValidEmail(data.email)) { setError('email', 'Enter a valid email'); ok = false; }
  if (data.campaign_id === '') { setError('campaign', 'Choose a campaign'); ok = false; }
  if (data.amount === '' || isNaN(data.amount) || Number(data.amount) < 10) {
    setError('amount', 'Amount must be at least 10 EGP'); ok = false;
  }
  if (data.message.length > 200) { setError('message', 'Message must be 200 characters or less'); ok = false; }
  if (!ok) return;

  // ----- الإرسال -----
  try {
    const result = await api('/donations', { method: 'POST', body: data });
    showMessage('form-message', 'Thank you! Your donation number is #' + result.id);
    form.reset();
    document.getElementById('counter').textContent = '0 / 200';
  } catch (err) {
    showMessage('form-message', err.message, 'error');
  }
});

loadCampaignOptions();
