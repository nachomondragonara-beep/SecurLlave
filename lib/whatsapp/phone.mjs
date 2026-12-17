/** Número público de WhatsApp. Cámbialo aquí, o con WHATSAPP_PUBLIC_NUMBER al publicar. */
export const WHATSAPP_PUBLIC_NUMBER = "34747010921";

export function whatsappIdentity(override) {
  const fromEnv = String(override ?? "").replace(/\D/g, "");
  const digits = fromEnv || WHATSAPP_PUBLIC_NUMBER;
  if (!/^\d{8,15}$/.test(digits)) {
    throw new Error("El número público de WhatsApp tiene que ser de 8 a 15 dígitos, con el 34.");
  }
  const national = digits.startsWith("34") && digits.length === 11 ? digits.slice(2) : digits;
  const display = national.length === 9
    ? `${national.slice(0, 3)} ${national.slice(3, 5)} ${national.slice(5, 7)} ${national.slice(7)}`
    : national;
  return { digits, display, tel: `+${digits}` };
}

export function applyWhatsappPlaceholders(text, phone) {
  return String(text)
    .replaceAll("__WA_DIGITS__", phone.digits)
    .replaceAll("__WA_DISPLAY__", phone.display);
}
