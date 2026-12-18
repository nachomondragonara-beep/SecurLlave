const STRIPE_API_BASE = 'https://api.stripe.com/v1';

export function hasStripeConfig(env) {
  return Boolean(
    env?.STRIPE_SECRET_KEY &&
    env?.STRIPE_PRICE_BASICO &&
    env?.STRIPE_PRICE_INTERMEDIO
  );
}

export function encodeForm(params, prefix = '') {
  const parts = [];
  if (Array.isArray(params)) {
    params.forEach((item, index) => {
      if (item === undefined || item === null) return;
      const fullKey = prefix ? `${prefix}[${index}]` : String(index);
      if (typeof item === 'object') {
        parts.push(encodeForm(item, fullKey));
      } else {
        parts.push(`${encodeURIComponent(fullKey)}=${encodeURIComponent(String(item))}`);
      }
    });
    return parts.filter(Boolean).join('&');
  }
  for (const [key, value] of Object.entries(params || {})) {
    if (value === undefined || value === null) continue;
    const fullKey = prefix ? `${prefix}[${key}]` : key;
    if (typeof value === 'object') {
      parts.push(encodeForm(value, fullKey));
    } else {
      parts.push(`${encodeURIComponent(fullKey)}=${encodeURIComponent(String(value))}`);
    }
  }
  return parts.filter(Boolean).join('&');
}

export async function stripeRequest(secretKey, path, bodyObj) {
  const res = await fetch(`${STRIPE_API_BASE}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: encodeForm(bodyObj),
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Stripe HTTP ${res.status}`);
    err.status = res.status;
    err.stripeError = data?.error;
    throw err;
  }
  return data;
}

export function parseStripeSignatureHeader(header) {
  if (!header || typeof header !== 'string') return null;
  let timestamp = null;
  const v1Signatures = [];
  for (const part of header.split(',')) {
    const [k, v] = part.trim().split('=');
    if (k === 't') timestamp = Number(v);
    if (k === 'v1' && v) v1Signatures.push(v);
  }
  if (!Number.isFinite(timestamp) || v1Signatures.length === 0) return null;
  return { timestamp, v1Signatures };
}

function timingSafeEqualHex(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyStripeWebhookSignature(
  rawBody,
  signatureHeader,
  secret,
  toleranceSec = 300,
  nowSec = Math.floor(Date.now() / 1000)
) {
  if (!secret) return { valid: false, reason: 'missing_secret' };
  const parsed = parseStripeSignatureHeader(signatureHeader);
  if (!parsed) return { valid: false, reason: 'malformed_header' };
  if (Math.abs(nowSec - parsed.timestamp) > toleranceSec) {
    return { valid: false, reason: 'timestamp_out_of_tolerance' };
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${parsed.timestamp}.${rawBody}`)
  );
  const expectedHex = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const matched = parsed.v1Signatures.some((sig) =>
    timingSafeEqualHex(sig.toLowerCase(), expectedHex)
  );
  return matched ? { valid: true } : { valid: false, reason: 'signature_mismatch' };
}
