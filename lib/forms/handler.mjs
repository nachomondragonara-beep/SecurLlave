/**
 * Receptor serverless de formularios web en Cloudflare Workers (/api/forms):
 * - Acepta application/x-www-form-urlencoded, multipart/form-data y application/json.
 * - Filtra spam por campo señuelo `bot-field`.
 * - Valida y guarda adjuntos opcionales (PDF, JPG, PNG, WEBP; máx. 2 MB/archivo y 6 MB total) en R2 (`UPLOADS`, UE).
 * - Registra cada envío en Cloudflare D1 (`DB`, tabla `form_submissions`, UE).
 * - Si el envío llega por navegación HTML sin JS (o pide respaldo de Sheets), reenvía también al webhook de Google Sheets (`tipo: "lead"`) y redirige 303 a `/gracias`.
 */

import { insertFormSubmission } from "../storage/d1.mjs";
import { DEFAULT_SHEETS_WEBHOOK } from "../whatsapp/webhook.mjs";

export const FILE_MAX_BYTES = 2 * 1024 * 1024;
export const FILES_TOTAL_MAX_BYTES = 6 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png", "webp"]);
const ALLOWED_FORMS = new Set(["custodia", "contacto", "alta-cerrajero"]);

function classifyPlan(raw) {
  const lower = String(raw || "").toLowerCase();
  if (lower.includes("intermedio")) return "Intermedio";
  if (lower.includes("empresa")) return "Empresa";
  if (lower.includes("básico") || lower.includes("basico")) return "Básico";
  return raw ? "Consulta" : "Particular";
}

function firstValue(fields, key) {
  const val = fields[key];
  if (Array.isArray(val)) return String(val[0] || "").trim();
  return String(val ?? "").trim();
}

function sanitizeFileName(name) {
  return String(name || "adjunto")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 100) || "adjunto";
}

function inferContentType(ext, provided) {
  if (provided && provided !== "application/octet-stream") return provided;
  if (ext === "pdf") return "application/pdf";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "image/jpeg";
}

function validateUploadedFiles(files) {
  let total = 0;
  for (const item of files) {
    const ext = String(item.name || "").toLowerCase().split(".").pop();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return `${item.name} tiene que ser PDF, JPG, PNG o WEBP.`;
    }
    if (item.size > FILE_MAX_BYTES) {
      return `${item.name} pasa de 2 MB (máximo 2 MB por archivo).`;
    }
    total += item.size;
  }
  if (total > FILES_TOTAL_MAX_BYTES) {
    return "Entre los archivos adjuntos hay más de 6 MB.";
  }
  return "";
}

function buildLeadFromFields(formName, fields, uploadedFiles) {
  const nombre = firstValue(fields, "name") || firstValue(fields, "nombre");
  const email = firstValue(fields, "email");
  const telefono = firstValue(fields, "phone") || firstValue(fields, "telefono");
  const zona = firstValue(fields, "zona") || firstValue(fields, "barrio_cp");
  const marca = firstValue(fields, "marca");

  if (formName === "alta-cerrajero") {
    const situacion = firstValue(fields, "situacion") || "Cerrajero";
    const summaryLines = [];
    for (const [k, v] of Object.entries(fields)) {
      if (k === "form-name" || k === "bot-field") continue;
      const rendered = Array.isArray(v) ? v.join(", ") : String(v ?? "").trim();
      if (rendered) summaryLines.push(`${k}: ${rendered}`);
    }
    for (const f of uploadedFiles) {
      summaryLines.push(`${f.field}: ${f.name} (R2: ${f.key})`);
    }
    const text = firstValue(fields, "notas") || firstValue(fields, "mensaje") || summaryLines.join("\n");
    return {
      canal: "Web Alta cerrajero",
      segmento: "Cerrajero (alta)",
      nombre,
      empresa: situacion,
      email,
      telefono,
      zona,
      plan: "",
      planNivel: "",
      mensaje: text,
      notas: text,
      marca,
      sheetsPayload: {
        tipo: "lead",
        pestana: "Cerrajeros",
        nombre,
        empresa: situacion,
        email,
        telefono,
        segmento: "Cerrajero (alta)",
        canal: "Web Alta cerrajero",
        responsable: "info@securllave.com",
        mensaje: text,
        notas: text,
        marca,
      },
    };
  }

  const rawPlan = firstValue(fields, "plan") || firstValue(fields, "profile");
  const planNivel = classifyPlan(rawPlan);
  const planDetalle = rawPlan || "Particular";
  const mensajeUsuario = firstValue(fields, "message") || firstValue(fields, "mensaje");

  const skip = new Set(["form-name", "bot-field", "name", "email", "phone", "plan", "profile", "zona"]);
  const noteLines = [];
  if (rawPlan) noteLines.push(`plan: ${rawPlan}`);
  if (zona) noteLines.push(`barrio_cp: ${zona}`);
  for (const [key, val] of Object.entries(fields)) {
    if (skip.has(key)) continue;
    const text = (Array.isArray(val) ? val.join(", ") : String(val ?? "")).trim();
    if (text) noteLines.push(`${key}: ${text}`);
  }
  for (const f of uploadedFiles) {
    noteLines.push(`${f.field}: ${f.name}`);
  }
  const notas = noteLines.join("\n");

  const canal = formName === "custodia" ? "Web Custodia" : "Web Contacto";
  const segmento = formName === "custodia"
    ? `Custodia · ${planNivel !== "Particular" ? planNivel : planDetalle}`
    : planDetalle;
  const empresa = formName === "custodia"
    ? `Custodia (${planNivel})`
    : (planNivel === "Empresa" ? "Empresa" : planNivel);

  const headerParts = [];
  if (rawPlan) headerParts.push(`Plan: ${rawPlan}`);
  if (zona) headerParts.push(`Barrio/CP: ${zona}`);
  const mensajeFinal = mensajeUsuario
    ? (headerParts.length ? `[${headerParts.join(" · ")}] ${mensajeUsuario}` : mensajeUsuario)
    : notas;

  return {
    canal,
    segmento,
    nombre,
    empresa,
    email,
    telefono,
    zona,
    plan: planDetalle,
    planNivel,
    mensaje: mensajeFinal,
    notas: notas || mensajeUsuario,
    marca,
    sheetsPayload: {
      tipo: "lead",
      nombre,
      empresa,
      email,
      telefono,
      plan: planDetalle,
      plan_nivel: planNivel,
      zona,
      barrio_cp: zona,
      segmento,
      canal,
      responsable: "info@securllave.com",
      mensaje: mensajeFinal,
      notas: notas || mensajeUsuario,
    },
  };
}

async function parseFormBody(req) {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  const fields = {};
  const files = [];

  function addField(key, value) {
    const str = String(value ?? "");
    if (Object.hasOwn(fields, key)) {
      if (Array.isArray(fields[key])) fields[key].push(str);
      else fields[key] = [fields[key], str];
    } else {
      fields[key] = str;
    }
  }

  if (contentType.includes("multipart/form-data")) {
    const fd = await req.formData();
    for (const [key, value] of fd.entries()) {
      if (typeof value === "object" && value !== null && typeof value.arrayBuffer === "function" && "name" in value) {
        if (value.name && value.size > 0) {
          files.push({
            field: key,
            name: String(value.name),
            size: Number(value.size) || 0,
            type: String(value.type || ""),
            blob: value,
          });
        }
      } else {
        addField(key, value);
      }
    }
    return { fields, files };
  }

  if (contentType.includes("application/json")) {
    const json = await req.json();
    if (json && typeof json === "object") {
      for (const [key, value] of Object.entries(json)) {
        if (value != null) addField(key, typeof value === "object" ? JSON.stringify(value) : value);
      }
    }
    return { fields, files };
  }

  // Por defecto: application/x-www-form-urlencoded
  const raw = await req.text();
  const params = new URLSearchParams(raw);
  for (const [key, value] of params.entries()) {
    addField(key, value);
  }
  return { fields, files };
}

function wantsHtmlRedirect(req) {
  if (req.headers.get("x-securllave-client") === "js") return false;
  const mode = (req.headers.get("sec-fetch-mode") || "").toLowerCase();
  if (mode === "navigate") return true;
  const accept = (req.headers.get("accept") || "").toLowerCase();
  return accept.includes("text/html") && !accept.includes("application/json");
}

export async function handleFormRequest(req, deps = {}) {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: "POST, OPTIONS",
      },
    });
  }

  if (req.method !== "POST") {
    return Response.json({ ok: false, error: "method_not_allowed" }, { status: 405, headers: { Allow: "POST, OPTIONS" } });
  }

  let parsed;
  try {
    parsed = await parseFormBody(req);
  } catch (error) {
    console.error(JSON.stringify({
      message: "form_parse_error",
      error: error instanceof Error ? error.message : String(error),
    }));
    return Response.json({ ok: false, error: "invalid_form_body" }, { status: 400 });
  }

  const { fields, files } = parsed;
  const rawFormName = firstValue(fields, "form-name") || "contacto";
  const formName = ALLOWED_FORMS.has(rawFormName) ? rawFormName : "contacto";
  const botField = firstValue(fields, "bot-field");
  const isHtmlNav = wantsHtmlRedirect(req);

  // Honeypot anti-spam: responde éxito silencioso sin ensuciar Sheets ni subir archivos
  if (botField) {
    console.log(JSON.stringify({ message: "form_honeypot_blocked", formName }));
    if (isHtmlNav) {
      return Response.redirect(new URL("/gracias", req.url).toString(), 303);
    }
    return Response.json({ ok: true, spam: true }, { status: 200 });
  }

  const fileError = validateUploadedFiles(files);
  if (fileError) {
    return Response.json({ ok: false, error: "invalid_files", message: fileError }, { status: 400 });
  }

  const now = deps.now ? new Date(deps.now) : new Date();
  const createdAt = now.toISOString();
  const datePrefix = createdAt.slice(0, 10);
  const id = deps.id || crypto.randomUUID();
  const uploadedFiles = [];

  if (files.length > 0) {
    if (!deps.uploads) {
      return Response.json(
        { ok: false, error: "uploads_not_configured", message: "Almacenamiento de adjuntos no disponible." },
        { status: 503 },
      );
    }
    for (const file of files) {
      const safeName = sanitizeFileName(file.name);
      const ext = safeName.toLowerCase().split(".").pop() || "bin";
      const contentType = inferContentType(ext, file.type);
      const objectKey = `forms/${formName}/${datePrefix}/${id}/${sanitizeFileName(file.field)}-${safeName}`;
      await deps.uploads.put(objectKey, file.blob.stream(), {
        httpMetadata: { contentType },
        customMetadata: {
          submissionId: id,
          formName,
          fieldName: file.field,
          originalName: file.name,
          uploadedAt: createdAt,
        },
      });
      uploadedFiles.push({
        field: file.field,
        name: file.name,
        size: file.size,
        contentType,
        key: objectKey,
      });
    }
  }

  const lead = buildLeadFromFields(formName, fields, uploadedFiles);
  const envGet = deps.env || (() => "");
  const sheetsUrl = String(envGet("APPS_SCRIPT_WEBHOOK") || "").trim() || DEFAULT_SHEETS_WEBHOOK;
  const fetchImpl = deps.fetch || fetch;
  const shouldForwardToSheets = isHtmlNav || req.headers.get("x-sheets-fallback") === "1";

  let sheetsForwarded = false;
  const forwardPromise = shouldForwardToSheets && sheetsUrl
    ? fetchImpl(sheetsUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(lead.sheetsPayload),
    })
      .then((res) => {
        sheetsForwarded = Boolean(res && res.ok);
      })
      .catch((error) => {
        console.error(JSON.stringify({
          message: "form_sheets_forward_failed",
          formName,
          id,
          error: error instanceof Error ? error.message : String(error),
        }));
      })
    : Promise.resolve();

  if (shouldForwardToSheets) {
    await forwardPromise;
  }

  if (deps.db) {
    const safeFields = { ...fields };
    delete safeFields["bot-field"];
    await insertFormSubmission(deps.db, {
      id,
      formName,
      canal: lead.canal,
      segmento: lead.segmento,
      nombre: lead.nombre,
      empresa: lead.empresa,
      email: lead.email,
      telefono: lead.telefono,
      zona: lead.zona,
      plan: lead.plan,
      planNivel: lead.planNivel,
      mensaje: lead.mensaje,
      notas: lead.notas,
      marca: lead.marca,
      fields: safeFields,
      files: uploadedFiles,
      sheetsForwarded,
      isSpam: false,
      userAgent: (req.headers.get("user-agent") || "").slice(0, 250),
      createdAt,
    });
  } else {
    console.error(JSON.stringify({ message: "form_db_binding_missing", formName, id }));
    if (!sheetsForwarded) {
      return Response.json({ ok: false, error: "storage_not_configured" }, { status: 503 });
    }
  }

  console.log(JSON.stringify({
    message: "form_submission_saved",
    id,
    formName,
    canal: lead.canal,
    filesCount: uploadedFiles.length,
    sheetsForwarded,
  }));

  if (isHtmlNav) {
    return Response.redirect(new URL("/gracias", req.url).toString(), 303);
  }

  return Response.json({ ok: true, id, form: formName, files: uploadedFiles.length }, { status: 200 });
}
