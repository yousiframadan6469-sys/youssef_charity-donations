// ============================================================
// index.js  -  السيرفر (Express): الـ middleware + كل الـ routes
// ============================================================
const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = 3000;

// ------------------------------------------------------------
// 1) Middleware
// ------------------------------------------------------------
// يقرأ الـ JSON اللي جاي في body الطلب (POST / PUT / PATCH)
app.use(express.json());

// Logger: يطبع نوع الطلب والرابط لكل request (middleware مطلوب في المشروع)
app.use((req, res, next) => {
  const time = new Date().toLocaleTimeString();
  console.log(`[${time}] ${req.method} ${req.url}`);
  next(); // مهم: عشان الطلب يكمل للـ route اللي بعده
});

// يخدم صفحات الفرونت إند (HTML/CSS/JS) من نفس السيرفر
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ------------------------------------------------------------
// 2) دوال مساعدة
// ------------------------------------------------------------
// Express 4 مش بيمسك أخطاء async لوحده، فنلفّ كل route بالدالة دي
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || ''));

// جملة SQL بتحسب المبلغ المتجمّع لكل حملة (التبرعات الملغية لا تُحسب)
const RAISED = `COALESCE((SELECT SUM(d.amount) FROM donations d
                           WHERE d.campaign_id = c.id AND d.status <> 'cancelled'), 0)`;

// يتأكد إن صف موجود في جدول (أسماء الجداول من عندنا فقط، مش من المستخدم)
async function exists(table, id) {
  const [rows] = await db.query(`SELECT id FROM ${table} WHERE id = ?`, [id]);
  return rows.length > 0;
}

// الميزة الإضافية: لما المبلغ المتجمّع يوصل للهدف الحملة تتقفل تلقائياً
async function closeIfGoalReached(campaignId) {
  const [[c]] = await db.query(
    `SELECT c.goal, ${RAISED} AS raised FROM campaigns c WHERE c.id = ?`, [campaignId]);
  if (c && c.raised >= c.goal) {
    await db.query("UPDATE campaigns SET status = 'closed' WHERE id = ?", [campaignId]);
  }
}

// يتحقق من بيانات الحملة (بنستخدمه في POST و PUT)
function validateCampaign(b) {
  if (!b.title || !b.title.trim()) return 'Title is required';
  if (!b.category || !b.category.trim()) return 'Category is required';
  if (!(Number(b.goal) > 0)) return 'Goal must be a number greater than 0';
  if (!b.end_date) return 'End date is required';
  if (b.status && !['active', 'closed'].includes(b.status)) return 'Status must be active or closed';
  return null;
}

// ------------------------------------------------------------
// 3) Campaigns  (CRUD كامل)
// ------------------------------------------------------------
// GET /campaigns  -> كل الحملات + المبلغ المتجمّع (raised)
app.get('/campaigns', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT c.*, ${RAISED} AS raised FROM campaigns c ORDER BY c.id DESC`);
  res.json(rows);
}));

// GET /campaigns/:id/total  -> إجمالي المتبرَّع به لحملة (Extra endpoint)
app.get('/campaigns/:id/total', wrap(async (req, res) => {
  const id = req.params.id;
  const [[c]] = await db.query(
    `SELECT c.id, c.goal, ${RAISED} AS total,
            (SELECT COUNT(*) FROM donations d WHERE d.campaign_id = c.id AND d.status <> 'cancelled') AS donations_count
     FROM campaigns c WHERE c.id = ?`, [id]);
  if (!c) return res.status(404).json({ message: 'Campaign not found' });
  res.json({
    campaign_id: c.id,
    total: c.total,
    goal: c.goal,
    donations_count: c.donations_count,
    percent: c.goal > 0 ? Math.min(100, Math.round((c.total / c.goal) * 100)) : 0
  });
}));

// GET /campaigns/:id  -> حملة واحدة
app.get('/campaigns/:id', wrap(async (req, res) => {
  const [[c]] = await db.query(
    `SELECT c.*, ${RAISED} AS raised FROM campaigns c WHERE c.id = ?`, [req.params.id]);
  if (!c) return res.status(404).json({ message: 'Campaign not found' });
  res.json(c);
}));

// POST /campaigns  -> إضافة حملة
app.post('/campaigns', wrap(async (req, res) => {
  const b = req.body;
  const error = validateCampaign(b);
  if (error) return res.status(400).json({ message: error });

  const [result] = await db.query(
    `INSERT INTO campaigns (title, category, description, goal, end_date, status, image_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [b.title.trim(), b.category.trim(), b.description || '', b.goal, b.end_date,
     b.status || 'active', b.image_url || 'images/default.svg']);
  res.status(201).json({ id: result.insertId, message: 'Campaign created' });
}));

// PUT /campaigns/:id  -> تعديل حملة
app.put('/campaigns/:id', wrap(async (req, res) => {
  const b = req.body;
  const error = validateCampaign(b);
  if (error) return res.status(400).json({ message: error });
  if (!(await exists('campaigns', req.params.id)))
    return res.status(404).json({ message: 'Campaign not found' });

  await db.query(
    `UPDATE campaigns SET title=?, category=?, description=?, goal=?, end_date=?, status=?, image_url=?
     WHERE id=?`,
    [b.title.trim(), b.category.trim(), b.description || '', b.goal, b.end_date,
     b.status || 'active', b.image_url || 'images/default.svg', req.params.id]);
  res.json({ message: 'Campaign updated' });
}));

// DELETE /campaigns/:id  -> حذف حملة (تبرعاتها بتتحذف تلقائياً بسبب ON DELETE CASCADE)
app.delete('/campaigns/:id', wrap(async (req, res) => {
  if (!(await exists('campaigns', req.params.id)))
    return res.status(404).json({ message: 'Campaign not found' });
  await db.query('DELETE FROM campaigns WHERE id = ?', [req.params.id]);
  res.json({ message: 'Campaign deleted' });
}));

// ------------------------------------------------------------
// 4) Donations  (CRUD + بحث + فلتر + تغيير الحالة)
// ------------------------------------------------------------
const DONATION_SELECT = `
  SELECT d.id, d.campaign_id, d.donor_id, d.amount, d.message, d.\`date\`, d.status,
         c.title AS campaign_title, dn.name AS donor_name, dn.email AS donor_email
  FROM donations d
  JOIN campaigns c ON c.id = d.campaign_id
  JOIN donors dn ON dn.id = d.donor_id`;

// GET /donations?search=&status=&limit=
app.get('/donations', wrap(async (req, res) => {
  const { search, status, limit } = req.query;
  const where = [];
  const params = [];

  if (status) { where.push('d.status = ?'); params.push(status); }
  if (search) {
    where.push('(dn.email LIKE ? OR dn.name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  let sql = DONATION_SELECT;
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY d.id DESC';
  if (limit && Number(limit) > 0) { sql += ' LIMIT ?'; params.push(Number(limit)); }

  const [rows] = await db.query(sql, params);
  res.json(rows);
}));

// GET /donations/:id
app.get('/donations/:id', wrap(async (req, res) => {
  const [[d]] = await db.query(DONATION_SELECT + ' WHERE d.id = ?', [req.params.id]);
  if (!d) return res.status(404).json({ message: 'Donation not found' });
  res.json(d);
}));

// POST /donations  -> تبرع جديد
app.post('/donations', wrap(async (req, res) => {
  const { name, email, campaign_id, amount, message } = req.body;

  // --- التحقق من البيانات ---
  if (!name || !name.trim()) return res.status(400).json({ message: 'Name is required' });
  if (!isEmail(email)) return res.status(400).json({ message: 'Email is not valid' });
  if (!campaign_id) return res.status(400).json({ message: 'Campaign is required' });
  if (!(Number(amount) >= 10)) return res.status(400).json({ message: 'Amount must be at least 10 EGP' });
  if (message && message.length > 200) return res.status(400).json({ message: 'Message must be 200 characters or less' });

  // --- الحملة لازم تكون موجودة ومفتوحة ---
  const [[campaign]] = await db.query('SELECT id, status FROM campaigns WHERE id = ?', [campaign_id]);
  if (!campaign) return res.status(404).json({ message: 'Campaign not found' });
  if (campaign.status === 'closed') return res.status(400).json({ message: 'This campaign is closed' });

  // --- المتبرع: لو الإيميل موجود نستخدمه، لو لأ نضيفه ---
  let donorId;
  const [[donor]] = await db.query('SELECT id FROM donors WHERE email = ?', [email]);
  if (donor) {
    donorId = donor.id;
  } else {
    const [r] = await db.query('INSERT INTO donors (name, email) VALUES (?, ?)', [name.trim(), email]);
    donorId = r.insertId;
  }

  // --- حفظ التبرع ---
  const [result] = await db.query(
    'INSERT INTO donations (campaign_id, donor_id, amount, message) VALUES (?, ?, ?, ?)',
    [campaign_id, donorId, amount, message || '']);

  await closeIfGoalReached(campaign_id);
  res.status(201).json({ id: result.insertId, message: 'Donation saved' });
}));

// PATCH /donations/:id/status  -> تغيير الحالة (received / confirmed / cancelled)
app.patch('/donations/:id/status', wrap(async (req, res) => {
  const { status } = req.body;
  if (!['received', 'confirmed', 'cancelled'].includes(status))
    return res.status(400).json({ message: 'Status must be received, confirmed or cancelled' });

  const [[donation]] = await db.query('SELECT id, campaign_id, status FROM donations WHERE id = ?', [req.params.id]);
  if (!donation) return res.status(404).json({ message: 'Donation not found' });

  // التبرع المؤكَّد لا يمكن إلغاؤه
  if (status === 'cancelled' && donation.status === 'confirmed')
    return res.status(400).json({ message: 'A confirmed donation cannot be cancelled' });

  await db.query('UPDATE donations SET status = ? WHERE id = ?', [status, req.params.id]);
  if (status === 'confirmed') await closeIfGoalReached(donation.campaign_id);
  res.json({ message: 'Status updated' });
}));

// DELETE /donations/:id
app.delete('/donations/:id', wrap(async (req, res) => {
  if (!(await exists('donations', req.params.id)))
    return res.status(404).json({ message: 'Donation not found' });
  await db.query('DELETE FROM donations WHERE id = ?', [req.params.id]);
  res.json({ message: 'Donation deleted' });
}));

// ------------------------------------------------------------
// 5) Donors
// ------------------------------------------------------------
// GET /donors  -> مع عدد تبرعات كل متبرع وإجمالي مبالغه
app.get('/donors', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT dn.*,
            (SELECT COUNT(*) FROM donations d WHERE d.donor_id = dn.id) AS donations_count,
            COALESCE((SELECT SUM(d.amount) FROM donations d
                      WHERE d.donor_id = dn.id AND d.status <> 'cancelled'), 0) AS total_donated
     FROM donors dn ORDER BY dn.id DESC`);
  res.json(rows);
}));

// POST /donors
app.post('/donors', wrap(async (req, res) => {
  const { name, email } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: 'Name is required' });
  if (!isEmail(email)) return res.status(400).json({ message: 'Email is not valid' });
  try {
    const [r] = await db.query('INSERT INTO donors (name, email) VALUES (?, ?)', [name.trim(), email]);
    res.status(201).json({ id: r.insertId, message: 'Donor created' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'This email already exists' });
    throw err;
  }
}));

// PUT /donors/:id
app.put('/donors/:id', wrap(async (req, res) => {
  const { name, email } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: 'Name is required' });
  if (!isEmail(email)) return res.status(400).json({ message: 'Email is not valid' });
  if (!(await exists('donors', req.params.id)))
    return res.status(404).json({ message: 'Donor not found' });
  try {
    await db.query('UPDATE donors SET name = ?, email = ? WHERE id = ?', [name.trim(), email, req.params.id]);
    res.json({ message: 'Donor updated' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'This email already exists' });
    throw err;
  }
}));

// DELETE /donors/:id
app.delete('/donors/:id', wrap(async (req, res) => {
  if (!(await exists('donors', req.params.id)))
    return res.status(404).json({ message: 'Donor not found' });
  await db.query('DELETE FROM donors WHERE id = ?', [req.params.id]);
  res.json({ message: 'Donor deleted' });
}));

// ------------------------------------------------------------
// 6) Messages (فورم الاتصال)
// ------------------------------------------------------------
app.get('/messages', wrap(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM messages ORDER BY id DESC');
  res.json(rows);
}));

app.post('/messages', wrap(async (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: 'Name is required' });
  if (!isEmail(email)) return res.status(400).json({ message: 'Email is not valid' });
  if (!message || !message.trim()) return res.status(400).json({ message: 'Message is required' });
  const [r] = await db.query('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)',
    [name.trim(), email, message.trim()]);
  res.status(201).json({ id: r.insertId, message: 'Message sent' });
}));

// PATCH /messages/:id  -> علّم الرسالة كمقروءة
app.patch('/messages/:id', wrap(async (req, res) => {
  if (!(await exists('messages', req.params.id)))
    return res.status(404).json({ message: 'Message not found' });
  await db.query('UPDATE messages SET is_read = 1 WHERE id = ?', [req.params.id]);
  res.json({ message: 'Message marked as read' });
}));

app.delete('/messages/:id', wrap(async (req, res) => {
  if (!(await exists('messages', req.params.id)))
    return res.status(404).json({ message: 'Message not found' });
  await db.query('DELETE FROM messages WHERE id = ?', [req.params.id]);
  res.json({ message: 'Message deleted' });
}));

// ------------------------------------------------------------
// 7) Statistics  (COUNT و SUM من SQL)
// ------------------------------------------------------------
app.get('/stats', wrap(async (req, res) => {
  const [[a]] = await db.query("SELECT COUNT(*) AS n FROM campaigns WHERE status = 'active'");
  const [[b]] = await db.query("SELECT COALESCE(SUM(amount), 0) AS n FROM donations WHERE status <> 'cancelled'");
  const [[c]] = await db.query('SELECT COUNT(*) AS n FROM donors');
  const [[d]] = await db.query(
    `SELECT COUNT(*) AS n FROM donations
     WHERE status <> 'cancelled'
       AND MONTH(\`date\`) = MONTH(CURDATE()) AND YEAR(\`date\`) = YEAR(CURDATE())`);
  res.json({
    activeCampaigns: a.n,
    totalRaised: b.n,
    donors: c.n,
    donationsThisMonth: d.n
  });
}));

// ------------------------------------------------------------
// 8) أي route غير موجود -> 404
// ------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// معالج الأخطاء العام (أي خطأ في قاعدة البيانات مثلاً)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error: ' + err.message });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
