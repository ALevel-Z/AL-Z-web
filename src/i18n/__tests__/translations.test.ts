import { describe, expect, it } from "vitest";
import { normalizeLocalizedDigits } from "../digits";
import { TRANSLATIONS } from "../translations";
import type { Locale, TranslationKey } from "../types";

describe("i18n dictionaries and digit normalization", () => {
  it("contains every English translation key as a non-empty string in Sinhala and Tamil", () => {
    const enKeys = Object.keys(TRANSLATIONS.en) as TranslationKey[];
    const locales: Locale[] = ["si", "ta"];

    for (const locale of locales) {
      const dict = TRANSLATIONS[locale];
      expect(Object.keys(dict).sort()).toEqual([...enKeys].sort());
      for (const key of enKeys) {
        expect(dict[key].trim().length, `Missing ${locale}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("normalizes localized digits to ASCII without coercing empty strings to zero", () => {
    expect(normalizeLocalizedDigits("")).toBe("");
    expect(normalizeLocalizedDigits("   ")).toBe("");
    expect(normalizeLocalizedDigits("75.5")).toBe("75.5");
    expect(normalizeLocalizedDigits("７５.５")).toBe("75.5"); // Fullwidth
    expect(normalizeLocalizedDigits("௭௫.௫")).toBe("75.5"); // Tamil digits
    expect(normalizeLocalizedDigits("෭෫")).toBe("75"); // Sinhala lith digits
    expect(normalizeLocalizedDigits("−1.25")).toBe("-1.25"); // Unicode minus
  });
});
