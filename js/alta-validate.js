/** Validación del alta de cerrajero. La usa la página y los tests. */

const DNI_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";
const CIF_CONTROL_LETTERS = "JABCDEFGHI";

export const FILE_MAX_BYTES = 2 * 1024 * 1024;
export const FILES_TOTAL_MAX_BYTES = 6 * 1024 * 1024;

export function normalizeTaxId(value) {
  return String(value || "").toUpperCase().replace(/[\s-]/g, "");
}

function dniLetterOk(digits, letter) {
  if (!/^\d{8}$/.test(digits)) return false;
  return DNI_LETTERS[Number(digits) % 23] === letter;
}

function cifOk(value) {
  if (!/^[ABCDEFGHJKNPQRSUVW]\d{7}[0-9A-J]$/.test(value)) return false;
  const letter = value[0];
  const digits = value.slice(1, 8);
  let sum = 0;
  for (let i = 0; i < 7; i += 1) {
    const n = Number(digits[i]);
    if (i % 2 === 0) {
      const doubled = n * 2;
      sum += Math.floor(doubled / 10) + (doubled % 10);
    } else {
      sum += n;
    }
  }
  const control = (10 - (sum % 10)) % 10;
  const expectedDigit = String(control);
  const expectedLetter = CIF_CONTROL_LETTERS[control];
  const last = value[8];
  if ("KPQS".includes(letter)) return last === expectedLetter;
  if ("ABEH".includes(letter)) return last === expectedDigit;
  return last === expectedDigit || last === expectedLetter;
}

export function validSpanishTaxId(value) {
  const id = normalizeTaxId(value);
  if (/^\d{8}[A-Z]$/.test(id)) return dniLetterOk(id.slice(0, 8), id[8]);
  if (/^[XYZ]\d{7}[A-Z]$/.test(id)) {
    const prefix = { X: "0", Y: "1", Z: "2" }[id[0]];
    return dniLetterOk(prefix + id.slice(1, 8), id[8]);
  }
  return cifOk(id);
}

/** Móvil español con WhatsApp: 6 o 7, con o sin +34. Devuelve +34… o null. */
export function spanishMobile(value) {
  let digits = String(value || "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("0034")) digits = digits.slice(4);
  else if (digits.startsWith("34") && digits.length === 11) digits = digits.slice(2);
  if (!/^[67]\d{8}$/.test(digits)) return null;
  return "+34" + digits;
}

export function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || "").trim());
}

/** Años de experiencia: entero de 0 a 70. */
export function parseYears(value) {
  const text = String(value || "").trim();
  if (!/^\d{1,2}$/.test(text)) return null;
  const n = Number(text);
  if (n < 0 || n > 70) return null;
  return n;
}

/** Importe sin IVA: número >= 0, hasta 9999, con dos decimales como máximo. */
export function parseEuro(value) {
  const text = String(value || "").trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0 || n > 9999) return null;
  return n;
}

export function fileProblem(file) {
  if (!file || !file.size) return "";
  const name = String(file.name || "archivo");
  const ext = name.toLowerCase().split(".").pop();
  if (!["pdf", "jpg", "jpeg", "png", "webp"].includes(ext)) {
    return name + " tiene que ser PDF, JPG, PNG o WEBP.";
  }
  if (file.size > FILE_MAX_BYTES) {
    return name + " pasa de 2 MB. Netlify rechaza el envío si la petición supera 8 MB.";
  }
  return "";
}

export function filesProblem(files) {
  const problems = [];
  let total = 0;
  for (const file of files || []) {
    if (!file || !file.size) continue;
    const one = fileProblem(file);
    if (one) problems.push(one);
    total += file.size;
  }
  if (total > FILES_TOTAL_MAX_BYTES) {
    problems.push("Entre los archivos hay más de 6 MB. Netlify rechaza la petición si pasa de 8 MB.");
  }
  return problems;
}
