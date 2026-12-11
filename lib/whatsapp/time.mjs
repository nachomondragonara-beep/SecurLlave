/** Hora de Madrid y tarifa publicada en la web. Las cifras viven en lib/precios.mjs. */

import { CALLOUT_EUR, DAY_END_HOUR, DAY_START_HOUR, TARIFF } from "../precios.mjs";

export { CALLOUT_EUR, TARIFF };

const NATIONAL_MD = [
  [1, 1],
  [1, 6],
  [5, 1],
  [8, 15],
  [10, 12],
  [11, 1],
  [12, 6],
  [12, 8],
  [12, 25],
];

/** Día de la Comunidad de Madrid. El Jueves Santo se añade aparte. */
const CAM_MD = [[5, 2]];

/** Locales del municipio de Madrid. No aplican a Alcobendas ni a San Sebastián de los Reyes. */
const MADRID_CITY_MD = [
  [5, 15],
  [11, 9],
];

const MADRID_CITY_ZONES = new Set(["sanchinarro", "hortaleza", "las_tablas", "pilar"]);

export function madridParts(date) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  let hour = Number(parts.hour);
  if (hour === 24) hour = 0;
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour,
    minute: Number(parts.minute),
    weekday: parts.weekday,
  };
}

/** Fecha civil de Madrid como instante UTC. Corrige el desfase de invierno y de verano. */
export function madridDate(year, month, day, hour, minute) {
  let utc = Date.UTC(year, month - 1, day, hour - 1, minute);
  for (let i = 0; i < 4; i += 1) {
    const p = madridParts(new Date(utc));
    const got = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    const want = Date.UTC(year, month - 1, day, hour, minute);
    if (got === want) return new Date(utc);
    utc += want - got;
  }
  return new Date(utc);
}

export function addMadridDays(parts, days) {
  const noon = madridDate(parts.year, parts.month, parts.day, 12, 0);
  return madridParts(new Date(noon.getTime() + days * 24 * 60 * 60 * 1000));
}

/** Domingo de Pascua, algoritmo gregoriano. */
export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { year, month, day };
}

function key(month, day) {
  return `${month}-${day}`;
}

function shiftDay(year, month, day, delta) {
  const p = addMadridDays({ year, month, day, hour: 12, minute: 0 }, delta);
  return { month: p.month, day: p.day };
}

/**
 * Festivos que cambian el precio: nacionales, Comunidad de Madrid
 * (2 de mayo y Jueves Santo) y, en los distritos de Madrid, San Isidro
 * y la Almudena. Si un festivo nacional cae en domingo, el lunes siguiente
 * también cuenta: es el traslado habitual del calendario laboral.
 * Los festivos propios de Alcobendas y de San Sebastián de los Reyes
 * cambian cada año en el BOCM; no están inventados aquí.
 */
export function isHoliday(parts, zoneId) {
  const set = new Set(NATIONAL_MD.map(([m, d]) => key(m, d)));
  for (const [m, d] of CAM_MD) set.add(key(m, d));
  if (MADRID_CITY_ZONES.has(zoneId)) {
    for (const [m, d] of MADRID_CITY_MD) set.add(key(m, d));
  }
  const easter = easterSunday(parts.year);
  const thursday = shiftDay(easter.year, easter.month, easter.day, -3);
  const friday = shiftDay(easter.year, easter.month, easter.day, -2);
  set.add(key(thursday.month, thursday.day));
  set.add(key(friday.month, friday.day));

  for (const [m, d] of NATIONAL_MD) {
    const atNoon = madridDate(parts.year, m, d, 12, 0);
    if (madridParts(atNoon).weekday === "Sun") {
      const monday = shiftDay(parts.year, m, d, 1);
      set.add(key(monday.month, monday.day));
    }
  }

  return set.has(key(parts.month, parts.day));
}

export function priceBand(date, zoneId) {
  const parts = madridParts(date);
  const holiday = isHoliday(parts, zoneId);
  const weekend = parts.weekday === "Sat" || parts.weekday === "Sun";
  let kind = "day";
  if (weekend || holiday || parts.hour < DAY_START_HOUR || parts.hour >= DAY_END_HOUR) kind = "other";
  return { ...parts, holiday, weekend, kind, zoneId: zoneId || null };
}

export function bandPhrase(band) {
  if (band.holiday) return "Festivo en la zona. La tarifa es la de noche, fin de semana y festivo.";
  if (band.weekend) return "Fin de semana. La tarifa es la de noche, fin de semana y festivo.";
  if (band.kind === "day") return `Día laborable, de ${DAY_START_HOUR}:00 a ${DAY_END_HOUR}:00, hora de Madrid.`;
  return `Noche, de ${DAY_END_HOUR}:00 a ${DAY_START_HOUR}:00, hora de Madrid. Misma tarifa que fin de semana y festivo.`;
}

/**
 * Precio cerrado de la tarifa de la web.
 * «No lo sé» en la puerta, o llave rota o perdida, no llevan cifra:
 * una persona la confirma con las fotos.
 */
export function quoteCase({ incidentId, doorId, at, zoneId }) {
  const band = priceBand(at, zoneId);
  if (doorId === "nose" || incidentId === "rota") {
    return {
      needsHuman: true,
      amount: null,
      band,
      service: null,
      vatIncluded: true,
      reason: doorId === "nose" ? "puerta_desconocida" : "llave_rota",
    };
  }
  let service = "portazo";
  if (doorId === "blindada" || doorId === "acorazada") service = "acorazada";
  else if (incidentId === "llave") service = "llave_echada";
  return {
    needsHuman: false,
    amount: TARIFF[service][band.kind],
    band,
    service,
    vatIncluded: true,
    reason: null,
  };
}

export function parseWhen(text, now) {
  const raw = String(text || "").trim();
  const t = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  if (!t) return { whenAt: null, whenText: raw, parsed: false };

  let dayOffset = 0;
  if (/\bpasado manana\b/.test(t)) dayOffset = 2;
  else if (/\bmanana\b/.test(t)) dayOffset = 1;

  let hour = null;
  let minute = 0;
  const hm = t.match(/\b(\d{1,2})[:.](\d{2})\b/);
  const hOnly = t.match(/\b(?:a las|las)\s+(\d{1,2})\b/);
  if (hm) {
    hour = Number(hm[1]);
    minute = Number(hm[2]);
  } else if (hOnly) {
    hour = Number(hOnly[1]);
  } else if (/\b(esta noche|por la noche)\b/.test(t)) {
    hour = DAY_END_HOUR;
  } else if (dayOffset > 0 || /\bpor la manana\b/.test(t)) {
    hour = 9;
  }

  if (hour == null || hour > 23 || minute > 59) {
    return { whenAt: null, whenText: raw, parsed: false };
  }

  let base = addMadridDays(madridParts(now), dayOffset);
  if (dayOffset === 0) {
    const candidate = madridDate(base.year, base.month, base.day, hour, minute);
    if (candidate.getTime() <= now.getTime()) base = addMadridDays(base, 1);
  }
  const whenAt = madridDate(base.year, base.month, base.day, hour, minute);
  return { whenAt: whenAt.toISOString(), whenText: raw, parsed: true };
}
