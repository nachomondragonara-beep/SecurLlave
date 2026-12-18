import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeForm, hasStripeConfig, verifyStripeWebhookSignature } from '../lib/stripe.mjs';

test('encodeForm serializa arrays y objetos anidados para Stripe', () => {
  const out = encodeForm({
    mode: 'subscription',
    line_items: [{ price: 'price_1UnwUYFTl1myZYiKEWd0zCAx', quantity: 1 }],
    metadata: { plan: 'basico', order_code: 'SL-2026-001' },
  });
  assert.match(out, /line_items%5B0%5D%5Bprice%5D=price_1UnwUYFTl1myZYiKEWd0zCAx/);
  assert.match(out, /line_items%5B0%5D%5Bquantity%5D=1/);
  assert.match(out, /metadata%5Bplan%5D=basico/);
});

test('hasStripeConfig devuelve false sin secretos o precios', () => {
  assert.equal(hasStripeConfig({}), false);
  assert.equal(
    hasStripeConfig({
      STRIPE_SECRET_KEY: 'sk_test_123',
      STRIPE_PRICE_BASICO: 'price_1',
      STRIPE_PRICE_INTERMEDIO: 'price_2',
    }),
    true
  );
});

test('verifyStripeWebhookSignature valida HMAC-SHA256 y rechaza firma inválida', async () => {
  const secret = 'whsec_test_secret';
  const payload = JSON.stringify({ id: 'evt_test_1', type: 'checkout.session.completed' });
  const nowSec = Math.floor(Date.now() / 1000);

  const bad = await verifyStripeWebhookSignature(payload, 't=1,v1=deadbeef', secret, 300, nowSec);
  assert.equal(bad.valid, false);

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${nowSec}.${payload}`));
  const hex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');

  const ok = await verifyStripeWebhookSignature(payload, `t=${nowSec},v1=${hex}`, secret, 300, nowSec);
  assert.equal(ok.valid, true);
});
