// campaigns.js - صفحة كل الحملات: فلتر بالتصنيف والتقدم + بحث أثناء الكتابة
let allCampaigns = [];   // نخزن الحملات هنا ونفلترها من غير ما نكلم السيرفر تاني

const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const progressSelect = document.getElementById('progress');

async function loadCampaigns() {
  try {
    allCampaigns = await api('/campaigns');
    fillCategories();
    render();
  } catch (err) {
    showMessage('list-message', err.message, 'error');
  }
}

// نملأ قائمة التصنيفات من البيانات نفسها (من غير تكرار)
function fillCategories() {
  const categories = [...new Set(allCampaigns.map(c => c.category))];
  categories.forEach(cat => {
    const option = el('option', '', cat);
    option.value = cat;
    categorySelect.appendChild(option);
  });
}

// نفلتر المصفوفة ونرسم الكروت من جديد
function render() {
  const text = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;
  const progress = progressSelect.value;

  const filtered = allCampaigns.filter(c => {
    const p = c.goal > 0 ? (c.raised / c.goal) * 100 : 0;
    if (text && !c.title.toLowerCase().includes(text)) return false;
    if (category && c.category !== category) return false;
    if (progress === 'low' && p >= 50) return false;
    if (progress === 'mid' && (p < 50 || p >= 100)) return false;
    if (progress === 'done' && p < 100) return false;
    return true;
  });

  const list = document.getElementById('list');
  list.innerHTML = '';
  filtered.forEach(c => list.appendChild(createCampaignCard(c)));
  document.getElementById('count').textContent = filtered.length + ' campaign(s) found';
}

// input = أثناء الكتابة / change = عند تغيير القائمة
searchInput.addEventListener('input', render);
categorySelect.addEventListener('change', render);
progressSelect.addEventListener('change', render);

loadCampaigns();
