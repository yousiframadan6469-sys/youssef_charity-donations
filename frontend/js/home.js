// home.js - الصفحة الرئيسية: آخر 3 حملات من GET /campaigns
async function loadLatest() {
  try {
    const campaigns = await api('/campaigns');      // مرتبة من الأحدث للأقدم
    const box = document.getElementById('latest');
    box.innerHTML = '';
    campaigns.slice(0, 3).forEach(c => box.appendChild(createCampaignCard(c)));
    if (campaigns.length === 0) showMessage('home-message', 'No campaigns yet.', 'error');
  } catch (err) {
    showMessage('home-message', err.message, 'error');
  }
}
loadLatest();
