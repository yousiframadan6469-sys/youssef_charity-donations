// ============================================================
// db.js  -  الاتصال بقاعدة بيانات MySQL (XAMPP)
// ============================================================
const mysql = require('mysql2/promise');

// Pool = مجموعة اتصالات جاهزة، أحسن من فتح اتصال جديد مع كل request
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',          // الافتراضي في XAMPP
  password: '',          // الافتراضي في XAMPP بدون باسورد
  database: 'charity_db',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,  // يرجّع DECIMAL كأرقام مش نصوص (goal, amount)
  dateStrings: true      // يرجّع التواريخ كنص "2026-12-31" بدل Date object
});

module.exports = pool;
