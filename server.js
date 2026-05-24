// ============================================================
//  Portfolio Backend — Node.js / Express + PostgreSQL
//  Run: npm install && node server.js
// ============================================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { Pool } = require('pg');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }));
app.use(helmet());
app.use(express.json());
app.use(express.static('public')); // serves index.html

// ── Database ──────────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function query(text, params) {
  const client = await pool.connect();
  try {
    return await client.query(text, params);
  } finally {
    client.release();
  }
}

// ── Health check ──────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── PROJECTS ──────────────────────────────────────────────────

// GET all projects (with optional filter)
app.get('/api/projects', async (req, res) => {
  try {
    const { filter, featured } = req.query;
    let sql = 'SELECT * FROM projects WHERE 1=1';
    const params = [];

    if (filter && filter !== 'all') {
      params.push(filter);
      sql += ` AND category = $${params.length}`;
    }
    if (featured === 'true') {
      sql += ' AND featured = true';
    }
    sql += ' ORDER BY created_at DESC';

    const result = await query(sql, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// GET single project
app.get('/api/projects/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// POST create project (protected — admin only)
app.post('/api/projects', requireAuth, async (req, res) => {
  try {
    const { title, description, category, tech_stack, live_url, github_url, featured, image_url } = req.body;
    if (!title || !description) return res.status(400).json({ error: 'Title and description required' });

    const result = await query(
      `INSERT INTO projects (title, description, category, tech_stack, live_url, github_url, featured, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [title, description, category, tech_stack, live_url, github_url, featured || false, image_url]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// PUT update project
app.put('/api/projects/:id', requireAuth, async (req, res) => {
  try {
    const { title, description, category, tech_stack, live_url, github_url, featured, image_url } = req.body;
    const result = await query(
      `UPDATE projects SET title=$1, description=$2, category=$3, tech_stack=$4,
       live_url=$5, github_url=$6, featured=$7, image_url=$8, updated_at=NOW()
       WHERE id=$9 RETURNING *`,
      [title, description, category, tech_stack, live_url, github_url, featured, image_url, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// DELETE project
app.delete('/api/projects/:id', requireAuth, async (req, res) => {
  try {
    await query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// ── CONTACT ───────────────────────────────────────────────────
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required' });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return res.status(400).json({ error: 'Invalid email address' });

    // Save to database
    await query(
      'INSERT INTO contact_messages (name, email, subject, message) VALUES ($1, $2, $3, $4)',
      [name, email, subject, message]
    );

    // Send notification email (configure SMTP in .env)
    if (process.env.SMTP_HOST) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: `"Portfolio Contact" <${process.env.SMTP_USER}>`,
        to: process.env.CONTACT_EMAIL,
        subject: `Portfolio Contact: ${subject || 'New message'}`,
        html: `<p><strong>From:</strong> ${name} (${email})</p><p>${message}</p>`,
      });
    }

    res.json({ success: true, message: 'Message received!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to send message' });
  }
});

// ── SKILLS ────────────────────────────────────────────────────
app.get('/api/skills', async (req, res) => {
  try {
    const result = await query('SELECT * FROM skills ORDER BY proficiency DESC');
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// ── AUTH MIDDLEWARE ───────────────────────────────────────────
function requireAuth(req, res, next) {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token || token !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// ── START ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✓ Portfolio API running on http://localhost:${PORT}`);
  console.log(`  Health check: http://localhost:${PORT}/api/health`);
});

module.exports = app; // for testing
