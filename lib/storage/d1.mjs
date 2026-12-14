/**
 * Adaptador de almacenamiento en Cloudflare D1 (jurisdicción UE `eu`)
 * para sesiones de WhatsApp con consistencia fuerte y envíos de formularios web.
 */

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS form_submissions (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_form_submissions_form_created
    ON form_submissions (form_name, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS whatsapp_sessions (
    session_key TEXT PRIMARY KEY,
    store_name TEXT NOT NULL DEFAULT 'whatsapp-triage',
    wa_id TEXT NOT NULL DEFAULT '',
    step TEXT NOT NULL DEFAULT '',
    paused INTEGER NOT NULL DEFAULT 0,
    state_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_whatsapp_sessions_updated
    ON whatsapp_sessions (updated_at DESC)`,
];

const initializedDbs = new WeakSet();

export async function ensureD1Schema(db) {
  if (!db || initializedDbs.has(db)) return;
  await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
  initializedDbs.add(db);
}

/**
 * Store de sesiones del asistente de WhatsApp sobre Cloudflare D1 (consistencia fuerte).
 */
export function openD1SessionStore(db, storeName = "whatsapp-triage") {
  if (!db) {
    throw new Error("Binding D1 (DB) no disponible para whatsapp_sessions");
  }
  const prefix = storeName === "whatsapp-triage" ? "" : `${storeName}:`;
  return {
    async get(key) {
      await ensureD1Schema(db);
      const fullKey = `${prefix}${key}`;
      const row = await db
        .prepare("SELECT state_json FROM whatsapp_sessions WHERE session_key = ?1")
        .bind(fullKey)
        .first();
      if (!row || typeof row.state_json !== "string") return null;
      return JSON.parse(row.state_json);
    },
    async setJSON(key, value) {
      await ensureD1Schema(db);
      const fullKey = `${prefix}${key}`;
      const waId = String(value?.waId || key.replace(/^chat:/, ""));
      const step = String(value?.step || "");
      const paused = value?.paused ? 1 : 0;
      const updatedAt = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO whatsapp_sessions (session_key, store_name, wa_id, step, paused, state_json, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
           ON CONFLICT(session_key) DO UPDATE SET
             store_name = excluded.store_name,
             wa_id = excluded.wa_id,
             step = excluded.step,
             paused = excluded.paused,
             state_json = excluded.state_json,
             updated_at = excluded.updated_at`,
        )
        .bind(fullKey, storeName, waId, step, paused, JSON.stringify(value), updatedAt)
        .run();
    },
  };
}

/**
 * Guarda un envío de formulario web en la tabla `form_submissions` de Cloudflare D1.
 */
export async function insertFormSubmission(db, record) {
  await ensureD1Schema(db);
  await db
    .prepare(
      `INSERT INTO form_submissions (
        id, form_name, canal, segmento, nombre, empresa, email, telefono,
        zona, plan, plan_nivel, mensaje, notas, marca,
        fields_json, files_json, sheets_forwarded, is_spam, user_agent, created_at
      ) VALUES (
        ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
        ?9, ?10, ?11, ?12, ?13, ?14,
        ?15, ?16, ?17, ?18, ?19, ?20
      )`,
    )
    .bind(
      record.id,
      record.formName,
      record.canal,
      record.segmento || "",
      record.nombre || "",
      record.empresa || "",
      record.email || "",
      record.telefono || "",
      record.zona || "",
      record.plan || "",
      record.planNivel || "",
      record.mensaje || "",
      record.notas || "",
      record.marca || "",
      JSON.stringify(record.fields || {}),
      JSON.stringify(record.files || []),
      record.sheetsForwarded ? 1 : 0,
      record.isSpam ? 1 : 0,
      record.userAgent || "",
      record.createdAt,
    )
    .run();
}
