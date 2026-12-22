/**
 * Normalize localized numeric digits (fullwidth, Sinhala lith digits, Tamil digits,
 * Arabic-Indic, and Eastern Arabic-Indic) to canonical ASCII 0-9.
 * Empty or whitespace-only input remains empty and is never coerced to "0".
 */

const DIGIT_RANGES: readonly (readonly [number, number])[] = [
  [0xff10, 0xff19], // Fullwidth digits
  [0x0de6, 0x0def], // Sinhala Lith digits
  [0x0be6, 0x0bef], // Tamil digits
  [0x0660, 0x0669], // Arabic-Indic digits
  [0x06f0, 0x06f9], // Extended Arabic-Indic digits
];

export function normalizeLocalizedDigits(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return "";
  }

  let normalized = "";
  for (const ch of trimmed) {
    const code = ch.codePointAt(0);
    if (code === undefined) continue;

    let replaced = false;
    for (const [start, end] of DIGIT_RANGES) {
      if (code >= start && code <= end) {
        normalized += String(code - start);
        replaced = true;
        break;
      }
    }

    if (!replaced) {
      normalized += ch === "\u2212" ? "-" : ch;
    }
  }

  return normalized;
}
