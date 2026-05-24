-- ============================================================
--  Portfolio Database Schema — PostgreSQL
--  Run: psql -U youruser -d portfolio_db -f schema.sql
-- ============================================================

-- Create database (run separately as superuser if needed)
-- CREATE DATABASE portfolio_db;

-- ── PROJECTS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id           SERIAL PRIMARY KEY,
  title        VARCHAR(200)  NOT NULL,
  description  TEXT          NOT NULL,
  category     VARCHAR(50)   CHECK (category IN ('fullstack', 'frontend', 'api', 'mobile', 'other')),
  tech_stack   TEXT[]        DEFAULT '{}',     -- e.g. '{React,Node.js,PostgreSQL}'
  live_url     VARCHAR(500),
  github_url   VARCHAR(500),
  image_url    VARCHAR(500),
  featured     BOOLEAN       DEFAULT false,
  view_count   INTEGER       DEFAULT 0,
  created_at   TIMESTAMPTZ   DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   DEFAULT NOW()
);

-- ── SKILLS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS skills (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(100)  NOT NULL UNIQUE,
  category     VARCHAR(50),                    -- 'frontend', 'backend', 'devops', 'database'
  proficiency  SMALLINT      CHECK (proficiency BETWEEN 0 AND 100),
  icon_slug    VARCHAR(100)                    -- for devicon or similar
);

-- ── CONTACT MESSAGES ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contact_messages (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(150)  NOT NULL,
  email        VARCHAR(254)  NOT NULL,
  subject      VARCHAR(300),
  message      TEXT          NOT NULL,
  is_read      BOOLEAN       DEFAULT false,
  created_at   TIMESTAMPTZ   DEFAULT NOW()
);

-- ── INDEXES ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_projects_category  ON projects (category);
CREATE INDEX IF NOT EXISTS idx_projects_featured  ON projects (featured);
CREATE INDEX IF NOT EXISTS idx_messages_is_read   ON contact_messages (is_read);

-- ── AUTO-UPDATE updated_at ────────────────────────────────────
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at ON projects;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ── SEED DATA ─────────────────────────────────────────────────
INSERT INTO projects (title, description, category, tech_stack, live_url, github_url, featured) VALUES
  ('Realtime Collaboration Platform',
   'A Figma-like collaborative whiteboard built from scratch. WebSocket syncing, CRDT conflict resolution, and high-performance canvas. Handles 500+ concurrent users.',
   'fullstack',
   '{"React","Node.js","WebSockets","PostgreSQL","Redis","Docker"}',
   'https://collab.example.com', 'https://github.com/alexchen/collab', true),

  ('Commerce API Engine',
   'RESTful + GraphQL API powering a D2C brand with Stripe integration, inventory management, and order fulfillment webhooks.',
   'api',
   '{"Express.js","GraphQL","MongoDB","Stripe"}',
   NULL, 'https://github.com/alexchen/commerce-api', false),

  ('Design System Library',
   'Component library with 60+ accessible primitives for a fintech company multi-product suite.',
   'frontend',
   '{"React","TypeScript","Storybook","Tailwind"}',
   'https://design.example.com', 'https://github.com/alexchen/design-system', false),

  ('ML Analytics Dashboard',
   'Real-time data viz with anomaly detection. Python backend ingesting 10k events/sec with live D3.js charts.',
   'fullstack',
   '{"Python","Flask","D3.js","PostgreSQL"}',
   NULL, 'https://github.com/alexchen/ml-dashboard', false),

  ('AI Writing Assistant',
   'Chrome extension + web app integrating Claude API for contextual writing suggestions and tone analysis.',
   'frontend',
   '{"React","Claude API","Chrome Extensions","Supabase"}',
   'https://writeai.example.com', 'https://github.com/alexchen/write-ai', false)
ON CONFLICT DO NOTHING;

INSERT INTO skills (name, category, proficiency) VALUES
  ('React / Next.js', 'frontend',  92),
  ('TypeScript',      'frontend',  85),
  ('Node.js',         'backend',   88),
  ('Python / Django', 'backend',   78),
  ('PostgreSQL',      'database',  80),
  ('MongoDB',         'database',  75),
  ('GraphQL',         'backend',   68),
  ('Docker / K8s',    'devops',    70),
  ('AWS / GCP',       'devops',    72)
ON CONFLICT (name) DO NOTHING;
