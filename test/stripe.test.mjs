import test from 'node:test';
import assert from 'node:assert/strict';
import { hasStripeConfig, verifyStripeWebhookSignature } from '../lib/stripe.mjs';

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

test('verifyStripeWebhookSignature rechaza firma inválida y acepta HMAC-SHA256 válido', async () => {
  const secret = 'whsec_test_secret';
  const payload = JSON.stringify({ id: 'evt_test_1', type: 'checkout.session.completed' });
  const nowSec = Math.floor(Date.now() / 1000);

  const invalid = await verifyStripeWebhookSignature(payload, 't=1,v1=deadbeef', secret, 300, nowSec);
  assert.equal(invalid.valid, false);

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${nowSec}.${payload}`));
  const hex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');

  const valid = await verifyStripeWebhookSignature(payload, `t=${nowSec},v1=${hex}`, secret, 300, nowSec);
  assert.equal(valid.valid, true);
});
