# Project 18 — Charity Donations (MMD 302)

A charity website where visitors donate to campaigns and follow their progress, and the admin manages campaigns, donations, donors and messages.

**Stack:** HTML, CSS, JavaScript (front end) · Node.js + Express (back end) · MySQL / XAMPP (database)

## Team members and roles
| Member | What he/she built |
|---|---|
| Saif | User pages (HTML + CSS) |
| Yousef Mohamed | User JavaScript + form validation |
| Yousef | Admin pages (HTML + JavaScript) |
| Omar Ahmed | Express API: campaigns + donations |
| Yousef Faid | Express API: donors, messages, stats + Postman |
| All members | MySQL schema + GitHub + README |

## How to run
1. Open **XAMPP** and start **MySQL** (Apache is not needed).
2. Open phpMyAdmin → **Import** → choose `database/schema.sql` → Go. (This creates `charity_db` with sample data.)
3. Open a terminal in the `backend` folder:
   ```
   npm install
   npm run dev      # development with nodemon
   # or: npm start
   ```
4. Open the website: **http://localhost:3000**
5. Admin side: **http://localhost:3000/admin/dashboard.html** (no login, its link is not in the user navigation bar)

If your MySQL root user has a password, change it in `backend/db.js`.

### On macOS (Homebrew instead of XAMPP)
```
brew install mysql node git
brew services start mysql
mysql -uroot < database/schema.sql
cd backend && npm install && npm run dev
```
(If you use MAMP instead: password is `root` and port is `8889`, set both in `backend/db.js`.)

## Folder structure
```
team_XX_charity-donations/
├── frontend/   user pages, admin/ (admin pages), css/, js/, images/
├── backend/    package.json, index.js (server + routes + middleware), db.js
├── database/   schema.sql (tables + sample data)
├── postman/    collection.json
└── README.md
```

## API endpoints
- Campaigns: `GET /campaigns`, `GET /campaigns/:id`, `POST /campaigns`, `PUT /campaigns/:id`, `DELETE /campaigns/:id`
- Donations: `GET /donations` (`?search=` `?status=` `?limit=`), `GET /donations/:id`, `POST /donations`, `PATCH /donations/:id/status`, `DELETE /donations/:id`
- Donors: `GET /donors`, `POST /donors`, `PUT /donors/:id`, `DELETE /donors/:id`
- Messages: `GET /messages`, `POST /messages`, `PATCH /messages/:id`, `DELETE /messages/:id`
- Statistics: `GET /stats`
- Extra: `GET /campaigns/:id/total`
- Any other route → `404 { "message": "Route not found" }`

## Extra features
- User: progress bar on every campaign (raised / goal) and quick amount buttons (50, 100, 200, 500).
- Admin: a campaign is closed automatically when it reaches its goal.
- Note: one extra column `description` was added to `campaigns` for the details page.
