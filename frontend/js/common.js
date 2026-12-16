// ============================================================
// common.js - دوال مشتركة بتتحمل في كل الصفحات (يوزر + أدمن)
// ============================================================

// ---------- 1) الاتصال بالـ API ----------
// بتبعت fetch وبترجّع الـ JSON. لو الرد مش OK بترمي Error برسالة السيرفر
async function api(url, options = {}) {
  const config = { headers: { 'Content-Type': 'application/json' }, ...options };
  if (config.body && typeof config.body !== 'string') {
    config.body = JSON.stringify(config.body);   // نحول الـ object لـ JSON
  }
  const res = await fetch(url, config);
  let data = null;
  try { data = await res.json(); } catch (e) { /* الرد مفيهوش JSON */ }
  if (!res.ok) {
    throw new Error((data && data.message) || 'Something went wrong');
  }
  return data;
}

// ---------- 2) رسائل النجاح والخطأ على الصفحة ----------
function showMessage(boxId, text, type = 'success') {
  const box = document.getElementById(boxId);
  box.textContent = text;
  box.className = 'message ' + type;      // type = success أو error
}
function hideMessage(boxId) {
  const box = document.getElementById(boxId);
  box.textContent = '';
  box.className = 'message';
}

// ---------- 3) أخطاء الحقول تحت كل input ----------
// بتكتب الخطأ في <small id="الحقل-error"> وتلوّن الحقل بالأحمر
function setError(fieldId, text) {
  const small = document.getElementById(fieldId + '-error');
  if (small) small.textContent = text;
  const input = document.getElementById(fieldId);
  if (input) input.classList.toggle('invalid', text !== '');
}
function clearErrors(form) {
  form.querySelectorAll('.error').forEach(s => s.textContent = '');
  form.querySelectorAll('.invalid').forEach(i => i.classList.remove('invalid'));
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ---------- 4) إنشاء عناصر DOM ----------
function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

// بتعمل صف جدول <tr> من مصفوفة قيم (نص أو عنصر DOM)
function createRow(values) {
  const tr = document.createElement('tr');
  values.forEach(v => {
    const td = document.createElement('td');
    if (v instanceof Node) td.appendChild(v); else td.textContent = v;
    tr.appendChild(td);
  });
  return tr;
}

// ---------- 5) دوال تنسيق ----------
function formatMoney(n) { return Number(n).toLocaleString('en-US') + ' EGP'; }
function percentOf(raised, goal) {
  return goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
}
function getParam(name) { return new URLSearchParams(location.search).get(name); }
function imageSrc(url) {
  if (!url) return '/images/default.svg';
  if (url.startsWith('http') || url.startsWith('/')) return url;
  return '/' + url;
}
function statusBadge(status) { return el('span', 'badge badge-' + status, status); }

// ---------- 6) شريط التقدم (raised / goal) ----------
function createProgressBar(raised, goal) {
  const wrap = el('div', 'progress-wrap');
  const bar = el('div', 'progress');
  const fill = el('div', 'progress-fill');
  fill.style.width = percentOf(raised, goal) + '%';
  bar.appendChild(fill);
  wrap.appendChild(bar);
  wrap.appendChild(el('p', 'progress-text',
    formatMoney(raised) + ' raised of ' + formatMoney(goal) + ' (' + percentOf(raised, goal) + '%)'));
  return wrap;
}

// ---------- 7) كارت الحملة (بنستخدمه في الرئيسية وصفحة الحملات) ----------
function createCampaignCard(c) {
  const card = el('div', 'card');

  const img = el('img');
  img.src = imageSrc(c.image_url);
  img.alt = c.title;
  img.onerror = () => { img.onerror = null; img.src = '/images/default.svg'; };
  card.appendChild(img);

  const body = el('div', 'card-body');
  body.appendChild(el('span', 'tag', c.category));
  body.appendChild(el('h3', '', c.title));
  body.appendChild(createProgressBar(c.raised, c.goal));

  const actions = el('div', 'card-actions');
  const details = el('a', 'btn btn-outline', 'Details');
  details.href = '/campaign-details.html?id=' + c.id;
  const donate = el('a', 'btn', 'Donate');
  if (c.status === 'closed') {
    donate.textContent = 'Closed';
    donate.classList.add('disabled');
  } else {
    donate.href = '/donate.html?id=' + c.id;
  }
  actions.appendChild(details);
  actions.appendChild(donate);
  body.appendChild(actions);

  card.appendChild(body);
  return card;
}
