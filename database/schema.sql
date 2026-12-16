-- ============================================================
-- schema.sql  -  قاعدة بيانات مشروع Charity Donations
-- استورده من phpMyAdmin (Import) أو شغّله في تبويب SQL
-- ============================================================
CREATE DATABASE IF NOT EXISTS charity_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE charity_db;

-- نحذف الجداول القديمة بالترتيب الصحيح (الأبناء قبل الآباء)
DROP TABLE IF EXISTS donations;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS donors;
DROP TABLE IF EXISTS campaigns;

-- ---------- جدول الحملات ----------
CREATE TABLE campaigns (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(150) NOT NULL,
  category    VARCHAR(50)  NOT NULL,
  description TEXT,                                   -- عمود إضافي لصفحة التفاصيل
  goal        DECIMAL(10,2) NOT NULL,                 -- المبلغ المطلوب
  end_date    DATE NOT NULL,
  status      ENUM('active','closed') NOT NULL DEFAULT 'active',
  image_url   VARCHAR(255) DEFAULT 'images/default.svg'
);

-- ---------- جدول المتبرعين ----------
CREATE TABLE donors (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE
);

-- ---------- جدول التبرعات ----------
-- الحملة الواحدة لها تبرعات كثيرة، والمتبرع الواحد له تبرعات كثيرة
CREATE TABLE donations (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  campaign_id INT NOT NULL,
  donor_id    INT NOT NULL,
  amount      DECIMAL(10,2) NOT NULL,
  message     VARCHAR(200) DEFAULT '',
  `date`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status      ENUM('received','confirmed','cancelled') NOT NULL DEFAULT 'received',
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
  FOREIGN KEY (donor_id)    REFERENCES donors(id)    ON DELETE CASCADE
);

-- ---------- جدول الرسائل ----------
CREATE TABLE messages (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(120) NOT NULL,
  message    TEXT NOT NULL,
  is_read    TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- بيانات تجريبية (5 صفوف على الأقل في كل جدول)
-- ============================================================
INSERT INTO campaigns (title, category, description, goal, end_date, status, image_url) VALUES
('Clean Water for Villages', 'Water',     'Build clean water wells and filters for villages that have no safe drinking water.', 50000, DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'active', 'images/campaign1.svg'),
('School Bags for Children', 'Education', 'Give school bags, notebooks and stationery to children before the new school year.',  20000, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'active', 'images/campaign2.svg'),
('Winter Blankets Drive',    'Relief',    'Collect warm blankets and clothes for families who need them during winter.',         15000, DATE_ADD(CURDATE(), INTERVAL 45 DAY), 'active', 'images/campaign3.svg'),
('Free Medical Convoy',      'Health',    'A medical convoy that gives free checkups and medicine in remote areas.',             80000, DATE_ADD(CURDATE(), INTERVAL 90 DAY), 'active', 'images/campaign4.svg'),
('Ramadan Food Boxes',       'Food',      'Prepare and deliver food boxes to families in need.',                                 10000, DATE_ADD(CURDATE(), INTERVAL 20 DAY), 'active', 'images/campaign5.svg');

INSERT INTO donors (name, email) VALUES
('Ahmed Hassan',  'ahmed@example.com'),
('Sara Mahmoud',  'sara@example.com'),
('Omar Khaled',   'omar@example.com'),
('Mona Ali',      'mona@example.com'),
('Youssef Adel',  'youssef@example.com');

INSERT INTO donations (campaign_id, donor_id, amount, message, `date`, status) VALUES
(1, 1, 500,  'May God accept it',        DATE_SUB(NOW(), INTERVAL 1 DAY),  'confirmed'),
(1, 2, 1000, 'Keep up the good work',    DATE_SUB(NOW(), INTERVAL 2 DAY),  'confirmed'),
(2, 3, 200,  '',                         DATE_SUB(NOW(), INTERVAL 3 DAY),  'received'),
(3, 4, 300,  'For the children',         DATE_SUB(NOW(), INTERVAL 4 DAY),  'confirmed'),
(4, 5, 2500, 'Get well soon to everyone',DATE_SUB(NOW(), INTERVAL 5 DAY),  'received'),
(5, 1, 150,  '',                         DATE_SUB(NOW(), INTERVAL 6 DAY),  'cancelled'),
(2, 2, 750,  'Good luck',                DATE_SUB(NOW(), INTERVAL 7 DAY),  'confirmed'),
(5, 3, 400,  '',                         DATE_SUB(NOW(), INTERVAL 8 DAY),  'received');

INSERT INTO messages (name, email, message, is_read) VALUES
('Laila Samy',   'laila@example.com',  'How can I volunteer with you?',               0),
('Hany Fathy',   'hany@example.com',   'Can I donate by bank transfer?',              0),
('Nour Ibrahim', 'nour@example.com',   'Thank you for the great work.',               1),
('Karim Said',   'karim@example.com',  'I want to start a new campaign in my city.',  0),
('Dina Tarek',   'dina@example.com',   'Where can I see the receipts?',               1);
