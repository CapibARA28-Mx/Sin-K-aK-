import { countries } from './countries.ts';

/** Returns a dialable international number, or null when it cannot be inferred safely. */
export function normalizePhoneNumber(raw: string, countryCode: string): string | null {
  if (!/^\+[1-9]\d{0,2}$/.test(countryCode)) return null;

  const compact = raw.trim().replace(/[\s().-]/g, '');
  const number = compact.startsWith('00') ? `+${compact.slice(2)}` : compact;

  if (number.startsWith('+')) {
    if (!/^\+[1-9]\d{7,14}$/.test(number)) return null;
    // México eliminó el 1 que antes se colocaba entre +52 y los 10 dígitos.
    return /^\+521\d{10}$/.test(number) ? `+52${number.slice(4)}` : number;
  }

  if (!/^\d+$/.test(number)) return null;
  if (/^521\d{10}$/.test(number)) return `+52${number.slice(3)}`;
  if (/^52\d{10}$/.test(number)) return `+${number}`;
  if (countryCode === '+52' && number.length !== 10) return null;
  if (countryCode === '+1' && number.length !== 10) return null;
  if (number.length < 6 || countryCode.length - 1 + number.length > 15) return null;
  return `${countryCode}${number}`;
}

/** Separates an imported international prefix from the editable national number. */
export function splitPhoneNumber(raw: string): { code: string; national: string } {
  const compact = raw.trim().replace(/[\s().-]/g, '');
  const international = compact.startsWith('00') ? `+${compact.slice(2)}` : compact;
  const mexican = normalizePhoneNumber(international, '+52');
  if (mexican && /^\+52\d{10}$/.test(mexican)) {
    return { code: '+52', national: mexican.slice(3) };
  }
  if (international.startsWith('+')) {
    const codes = [...new Set(countries.map(country => country.code))].sort((a, b) => b.length - a.length);
    const code = codes.find(candidate => international.startsWith(candidate));
    if (code) return { code, national: international.slice(code.length) };
  }
  return { code: '+52', national: international };
}

/** WhatsApp's Mexican contact format differs from the current SMS dialing format. */
export function toWhatsAppNumber(internationalNumber: string): string | null {
  if (!/^\+[1-9]\d{7,14}$/.test(internationalNumber)) return null;
  if (/^\+52\d{10}$/.test(internationalNumber)) return `521${internationalNumber.slice(3)}`;
  return internationalNumber.slice(1);
}
