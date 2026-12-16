// campaign-details.js - بتقرأ id من الرابط (?id=3) وتحمّل الحملة دي بس
async function loadDetails() {
  const id = getParam('id');
  if (!id) {
    showMessage('details-message', 'No campaign selected.', 'error');
    return;
  }
  try {
    const c = await api('/campaigns/' + id);
    const t = await api('/campaigns/' + id + '/total');   // الـ extra endpoint
    document.title = c.title + ' - Hope Charity';

    const box = document.getElementById('details');
    box.innerHTML = '';

    const img = el('img');
    img.src = imageSrc(c.image_url);
    img.alt = c.title;
    img.onerror = () => { img.onerror = null; img.src = '/images/default.svg'; };
    box.appendChild(img);

    const info = el('div');
    info.appendChild(el('span', 'tag', c.category));
    info.appendChild(el('h1', '', c.title));
    info.appendChild(statusBadge(c.status));
    info.appendChild(el('p', '', c.description || 'No description.'));
    info.appendChild(createProgressBar(t.total, t.goal));

    const stats = el('div', 'stats-mini');
    [['Goal', formatMoney(t.goal)], ['Raised', formatMoney(t.total)],
     ['Donations', t.donations_count], ['Ends on', c.end_date]].forEach(([label, value]) => {
      const d = el('div');
      d.appendChild(el('strong', '', String(value)));
      d.appendChild(el('span', '', label));
      stats.appendChild(d);
    });
    info.appendChild(stats);

    const btn = el('a', 'btn btn-big', c.status === 'closed' ? 'Campaign closed' : 'Donate');
    if (c.status === 'closed') btn.classList.add('disabled'); else btn.href = '/donate.html?id=' + c.id;
    info.appendChild(btn);

    box.appendChild(info);
  } catch (err) {
    showMessage('details-message', err.message, 'error');
  }
}
loadDetails();
