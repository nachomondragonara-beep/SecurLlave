/**
 * Precios cerrados al cliente, IVA del 21 % incluido.
 * Regla, mientras no haya tarifa por cerrajero: mediana de Madrid sin IVA,
 * más el mayor entre el 25 % y 20 €, y después el IVA.
 * Las cifras de abajo son ese resultado ya cerrado. No se recalculan en cada aviso.
 */
export const IVA_RATE = 0.21;
export const DAY_START_HOUR = 8;
export const DAY_END_HOUR = 20;

export const TARIFF = {
  portazo: { day: 105, other: 165 },
  llave_echada: { day: 199, other: 225 },
  acorazada: { day: 249, other: 325 },
};

export const CALLOUT_EUR = 45;

export function vatBase(gross) {
  return Math.round((gross / (1 + IVA_RATE)) * 100) / 100;
}

export function priceTokens() {
  const base = vatBase(TARIFF.portazo.day);
  const commission20 = Math.round(base * 0.2 * 100) / 100;
  const es = (amount) => amount.toFixed(2).replace(".", ",");
  return {
    __P_GOLPE_DIA__: String(TARIFF.portazo.day),
    __P_GOLPE_OTRA__: String(TARIFF.portazo.other),
    __P_LLAVE_DIA__: String(TARIFF.llave_echada.day),
    __P_LLAVE_OTRA__: String(TARIFF.llave_echada.other),
    __P_ACORAZADA_DIA__: String(TARIFF.acorazada.day),
    __P_ACORAZADA_OTRA__: String(TARIFF.acorazada.other),
    __P_SALIDA__: String(CALLOUT_EUR),
    __P_DESDE__: String(TARIFF.portazo.day),
    __P_HASTA__: String(TARIFF.acorazada.other),
    __P_GOLPE_BASE__: es(base),
    __P_GOLPE_COMISION20__: es(commission20),
    __P_DIA_DESDE__: `${DAY_START_HOUR}:00`,
    __P_DIA_HASTA__: `${DAY_END_HOUR}:00`,
  };
}

export function applyPricePlaceholders(text) {
  const tokens = priceTokens();
  const keys = Object.keys(tokens).sort((a, b) => b.length - a.length);
  let out = String(text);
  for (const key of keys) out = out.replaceAll(key, tokens[key]);
  return out;
}
