import { describe, expect, it } from "vitest";
import {
  SUBJECT_CATALOG,
  filterSubjects,
  getSubjectByCode,
  validateSubjectSelection,
} from "../catalog";

describe("Subject catalog and selection validation", () => {
  it("contains all 62 unique Sri Lankan A/L subject codes", () => {
    expect(SUBJECT_CATALOG).toHaveLength(62);
    const uniqueCodes = new Set(SUBJECT_CATALOG.map((s) => s.code));
    expect(uniqueCodes.size).toBe(62);
  });

  it("marks code 13 (General English) as supplementary and rejects it for Z-score", () => {
    const ge = getSubjectByCode("13");
    expect(ge?.role).toBe("supplementary");

    const validation = validateSubjectSelection(["01", "02", "13"]);
    expect(validation.valid).toBe(false);
    expect(validation.eligibilityChecked).toBe(false);
  });

  it("rejects duplicate history family variants (25A, 25B, 25C)", () => {
    const validation = validateSubjectSelection(["25A", "25B", "71"]);
    expect(validation.valid).toBe(false);
    if (!validation.valid) {
      expect(validation.errors.some((e) => e.includes("History variants"))).toBe(true);
    }
  });

  it("accepts three distinct main subjects and reports eligibilityChecked=false", () => {
    const validation = validateSubjectSelection(["10", "01", "02"]);
    expect(validation.valid).toBe(true);
    expect(validation.eligibilityChecked).toBe(false);
    if (validation.valid) {
      expect(validation.subjects.map((s) => s.code)).toEqual(["10", "01", "02"]);
    }
  });

  it("filters by stream and search query while hiding supplementary by default", () => {
    const allMain = filterSubjects({ stream: "all" });
    expect(allMain).toHaveLength(61);

    const historySearch = filterSubjects({ query: "25" });
    expect(historySearch.map((s) => s.code)).toEqual(["25A", "25B", "25C"]);

    const withSupplementary = filterSubjects({
      query: "General English",
      includeSupplementary: true,
    });
    expect(withSupplementary.map((s) => s.code)).toEqual(["13"]);
  });
});
