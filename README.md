# Personal Portfolio — Full-Stack

A production-ready personal portfolio with a striking editorial design, Node.js/Express API, and PostgreSQL database.

---

## Project Structure

```
portfolio/
├── index.html          # Frontend (single-page)
├── server.js           # Express API backend
├── schema.sql          # PostgreSQL schema + seed data
├── package.json
├── .env.example        # Environment variable template
└── README.md
```

---

## Quick Start (Local)

### 1. Prerequisites
- Node.js 18+
- PostgreSQL 14+

### 2. Database Setup
```bash
# Create database
createdb portfolio_db

# Run schema + seed
psql portfolio_db -f schema.sql
```

### 3. Backend Setup
```bash
cp .env.example .env
# Edit .env with your DATABASE_URL

npm install
npm run dev       # starts on http://localhost:3001
```

### 4. Frontend
Open `index.html` directly in a browser, or serve it:
```bash
npx serve .       # static file server
```

---

## API Endpoints

| Method | Path                  | Description              | Auth |
|--------|-----------------------|--------------------------|------|
| GET    | /api/health           | Health check             | —    |
| GET    | /api/projects         | List all projects        | —    |
| GET    | /api/projects?filter= | Filter by category       | —    |
| GET    | /api/projects/:id     | Get single project       | —    |
| POST   | /api/projects         | Create project           | ✓    |
| PUT    | /api/projects/:id     | Update project           | ✓    |
| DELETE | /api/projects/:id     | Delete project           | ✓    |
| GET    | /api/skills           | List all skills          | —    |
| POST   | /api/contact          | Submit contact message   | —    |

**Authenticated routes** require `Authorization: Bearer <ADMIN_TOKEN>` header.

---

## Deployment

### Option A — Vercel (Frontend) + Railway (Backend + DB)

**Frontend on Vercel:**
1. Push code to GitHub
2. Connect repo at vercel.com
3. Set build output to `/` — it auto-detects `index.html`
4. Update `ALLOWED_ORIGIN` in backend `.env` to your Vercel URL

**Backend on Railway:**
1. New project → Deploy from GitHub
2. Add PostgreSQL plugin (auto-sets `DATABASE_URL`)
3. Add env vars from `.env.example`
4. Run: `psql $DATABASE_URL -f schema.sql`

### Option B — Render (All-in-one)

1. New Web Service → connect GitHub repo
2. Build command: `npm install`
3. Start command: `node server.js`
4. Add a Render PostgreSQL database
5. Copy the internal database URL to `DATABASE_URL`
6. Add remaining env vars in the Render dashboard

### Option C — Heroku

```bash
heroku create your-portfolio
heroku addons:create heroku-postgresql:mini
heroku config:set NODE_ENV=production ADMIN_TOKEN=...
git push heroku main
heroku run psql $DATABASE_URL -f schema.sql
```

---

## Customization

### Change name/content
Edit `index.html` — find the placeholder text:
- Hero: "Alex Chen", "Crafting Digital Experiences"
- About: bio paragraph
- Experience: timeline items
- Contact: email, GitHub, LinkedIn links

### Add a project via API
```bash
curl -X POST http://localhost:3001/api/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "title": "My New Project",
    "description": "What it does",
    "category": "fullstack",
    "tech_stack": ["React", "Node.js"],
    "live_url": "https://...",
    "featured": false
  }'
```

### Color theme
Edit CSS variables at the top of `index.html`:
```css
--accent: #c84b2f;   /* primary accent color */
--paper: #f5f0e8;    /* background */
--ink: #0d0d0d;      /* text */
```

---

## Tech Stack

| Layer     | Technology               |
|-----------|--------------------------|
| Frontend  | HTML5, CSS3, Vanilla JS  |
| Backend   | Node.js, Express.js      |
| Database  | PostgreSQL               |
| Email     | Nodemailer               |
| Deploy    | Vercel / Railway / Render|

---

## License
MIT — use freely for your own portfolio.
