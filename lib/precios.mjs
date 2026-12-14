/**
 * Fuente única de precios y planes de SecurLlave (IVA del 21 % incluido).
 * Modelo Guarda Llaves Puro (custodia física de llaves en Madrid) +
 * tokens heredados mantenidos temporalmente por compatibilidad.
 */
export const IVA_RATE = 0.21;
export const DAY_START_HOUR = 8;
export const DAY_END_HOUR = 20;

export const PLAN_BASICO_EUR = 7;
export const PLAN_INTERMEDIO_EUR = 23;
export const PLAN_EMPRESA_LABEL = "A medida";
export const CUSTODY_MONTHS = 12;
export const CUSTODY_DELIVERY_EUR = 24.9;

export const CUSTODY_PLANS = {
  basico: {
    id: "basico",
    name: "Plan Básico",
    priceEur: PLAN_BASICO_EUR,
    period: "año",
    months: CUSTODY_MONTHS,
    keysLabel: "1 llave",
    minKeys: 1,
    maxKeys: 1,
    description:
      "Custodia segura de 1 llave durante 12 meses + recogida inicial en Punto Neutral. Envío urgente aparte por uso.",
  },
  intermedio: {
    id: "intermedio",
    name: "Plan Intermedio",
    popular: true,
    priceEur: PLAN_INTERMEDIO_EUR,
    period: "año",
    months: CUSTODY_MONTHS,
    keysLabel: "2 a 5 llaves",
    minKeys: 2,
    maxKeys: 5,
    description:
      "Custodia segura de 2 a 5 llaves durante 12 meses + recogida inicial en Punto Neutral. Envío urgente aparte por uso.",
  },
  empresa: {
    id: "empresa",
    name: "Plan Empresa",
    priceEur: null,
    priceLabel: PLAN_EMPRESA_LABEL,
    keysLabel: "Flotas y carteras",
    description:
      "Para aseguradoras de hogar, alquileres temporales, flotas de renting de coches y grandes tenedores.",
  },
};

/** Tarifas heredadas mantenidas por compatibilidad con el bot y textos pendientes de migrar. */
export const TARIFF = {
  portazo: { day: 105, other: 165 },
  llave_echada: { day: 199, other: 225 },
  acorazada: { day: 249, other: 325 },
};

export const CALLOUT_EUR = 45;

export function vatBase(gross) {
  return Math.round((gross / (1 + IVA_RATE)) * 100) / 100;
}

export function formatEsAmount(amount) {
  return amount.toFixed(2).replace(".", ",");
}

export function priceTokens() {
  const baseGolpe = vatBase(TARIFF.portazo.day);
  const baseBasico = vatBase(PLAN_BASICO_EUR);
  const baseIntermedio = vatBase(PLAN_INTERMEDIO_EUR);
  const baseEnvio = vatBase(CUSTODY_DELIVERY_EUR);

  const custodyCore = {
    PLAN_BASICO: String(PLAN_BASICO_EUR),
    PLAN_BASICO_BASE: formatEsAmount(baseBasico),
    PLAN_BASICO_LLAVES: CUSTODY_PLANS.basico.keysLabel,
    PLAN_BASICO_DESC: CUSTODY_PLANS.basico.description,
    PLAN_INTERMEDIO: String(PLAN_INTERMEDIO_EUR),
    PLAN_INTERMEDIO_BASE: formatEsAmount(baseIntermedio),
    PLAN_INTERMEDIO_LLAVES: CUSTODY_PLANS.intermedio.keysLabel,
    PLAN_INTERMEDIO_DESC: CUSTODY_PLANS.intermedio.description,
    PLAN_EMPRESA: PLAN_EMPRESA_LABEL,
    PLAN_EMPRESA_LLAVES: CUSTODY_PLANS.empresa.keysLabel,
    PLAN_EMPRESA_DESC: CUSTODY_PLANS.empresa.description,
    CUSTODIA_DESDE: String(PLAN_BASICO_EUR),
    CUSTODIA_HASTA: String(PLAN_INTERMEDIO_EUR),
    CUSTODIA_MESES: String(CUSTODY_MONTHS),
    ENVIO_URGENTE: formatEsAmount(CUSTODY_DELIVERY_EUR),
    ENVIO_URGENTE_BASE: formatEsAmount(baseEnvio),
    IVA: String(Math.round(IVA_RATE * 100)),
  };

  const out = {
    __P_GOLPE_DIA__: String(TARIFF.portazo.day),
    __P_GOLPE_OTRA__: String(TARIFF.portazo.other),
    __P_LLAVE_DIA__: String(TARIFF.llave_echada.day),
    __P_LLAVE_OTRA__: String(TARIFF.llave_echada.other),
    __P_ACORAZADA_DIA__: String(TARIFF.acorazada.day),
    __P_ACORAZADA_OTRA__: String(TARIFF.acorazada.other),
    __P_SALIDA__: String(CALLOUT_EUR),
    __P_DESDE__: String(TARIFF.portazo.day),
    __P_HASTA__: String(TARIFF.acorazada.other),
    __P_GOLPE_BASE__: formatEsAmount(baseGolpe),
    __P_DIA_DESDE__: `${DAY_START_HOUR}:00`,
    __P_DIA_HASTA__: `${DAY_END_HOUR}:00`,
  };

  for (const [name, value] of Object.entries(custodyCore)) {
    out[`__P_${name}`] = value;
    out[`__P_${name}__`] = value;
  }

  return out;
}

export function applyPricePlaceholders(text) {
  const tokens = priceTokens();
  return String(text).replace(/__P_[A-Z0-9_]+/g, (match) =>
    Object.hasOwn(tokens, match) ? tokens[match] : match,
  );
}
