-- Esquema inicial de SecurLlave en Cloudflare D1 (jurisdicción UE: eu)
-- Tablas: form_submissions (formularios web) y whatsapp_sessions (sesiones del bot).

CREATE TABLE IF NOT EXISTS form_submissions (
  id TEXT PRIMARY KEY,
  form_name TEXT NOT NULL,
  canal TEXT NOT NULL,
  segmento TEXT NOT NULL DEFAULT '',
  nombre TEXT NOT NULL DEFAULT '',
  empresa TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  telefono TEXT NOT NULL DEFAULT '',
  zona TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT '',
  plan_nivel TEXT NOT NULL DEFAULT '',
  mensaje TEXT NOT NULL DEFAULT '',
  notas TEXT NOT NULL DEFAULT '',
  marca TEXT NOT NULL DEFAULT '',
  fields_json TEXT NOT NULL DEFAULT '{}',
  files_json TEXT NOT NULL DEFAULT '[]',
  sheets_forwarded INTEGER NOT NULL DEFAULT 0,
  is_spam INTEGER NOT NULL DEFAULT 0,
  user_agent TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_form_submissions_form_created
  ON form_submissions (form_name, created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_sessions (
  session_key TEXT PRIMARY KEY,
  store_name TEXT NOT NULL DEFAULT 'whatsapp-triage',
  wa_id TEXT NOT NULL DEFAULT '',
  step TEXT NOT NULL DEFAULT '',
  paused INTEGER NOT NULL DEFAULT 0,
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_sessions_updated
  ON whatsapp_sessions (updated_at DESC);
