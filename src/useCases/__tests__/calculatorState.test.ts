import { describe, expect, it } from "vitest";
import { SYNTHETIC_SCENARIO_PRESETS } from "../../domain";
import {
  evaluateManualCalculation,
  evaluateSyntheticPreset,
  evaluateTargetMark,
  parseStrictNumber,
} from "../calculatorState";

describe("calculatorState use cases", () => {
  it("never coerces empty or whitespace strings to zero", () => {
    expect(parseStrictNumber("")).toBeNull();
    expect(parseStrictNumber("   ")).toBeNull();
    expect(parseStrictNumber("abc")).toBeNull();
    expect(parseStrictNumber("0")).toBe(0);
    expect(parseStrictNumber(" 75.5 ")).toBe(75.5);
  });

  it("evaluates a valid manual calculation and propagates provenance flags", () => {
    const result = evaluateManualCalculation([
      { code: "10", mark: "70", mean: "40", sd: "15" },
      { code: "01", mark: "75", mean: "45", sd: "15" },
      { code: "02", mark: "80", mean: "50", sd: "15" },
    ]);
    expect(result.status).toBe("ready");
    if (result.status === "ready") {
      expect(result.dataProvenance).toBe("user_supplied");
      expect(result.eligibilityChecked).toBe(false);
      expect(result.overallZ).toBeCloseTo(2, 10);
    }
  });

  it("returns incomplete when any input is blank instead of substituting zero", () => {
    const result = evaluateManualCalculation([
      { code: "10", mark: "70", mean: "40", sd: "15" },
      { code: "01", mark: "", mean: "45", sd: "15" },
      { code: "02", mark: "80", mean: "50", sd: "15" },
    ]);
    expect(result.status).toBe("incomplete");
  });

  it("rejects duplicate history family and out-of-range SD", () => {
    const dupHistory = evaluateManualCalculation([
      { code: "25A", mark: "70", mean: "40", sd: "15" },
      { code: "25B", mark: "70", mean: "40", sd: "15" },
      { code: "71", mark: "70", mean: "40", sd: "15" },
    ]);
    expect(dupHistory.status).toBe("invalid");

    const badSd = evaluateManualCalculation([
      { code: "10", mark: "70", mean: "40", sd: "0" },
      { code: "01", mark: "75", mean: "45", sd: "15" },
      { code: "02", mark: "80", mean: "50", sd: "15" },
    ]);
    expect(badSd.status).toBe("invalid");
  });

  it("solves target mark and distinguishes infeasible parameters", () => {
    const feasible = evaluateTargetMark("2.0", [
      { code: "10", mark: "70", mean: "40", sd: "15" },
      { code: "01", mark: "70", mean: "40", sd: "15" },
      { code: "02", mark: "", mean: "40", sd: "15" },
    ]);
    expect(feasible.status).toBe("ready");
    if (feasible.status === "ready") {
      expect(feasible.requiredMark).toBeCloseTo(70, 10);
      expect(feasible.feasible).toBe(true);
    }

    const infeasible = evaluateTargetMark("2.5", [
      { code: "10", mark: "50", mean: "40", sd: "20" },
      { code: "01", mark: "50", mean: "40", sd: "20" },
      { code: "02", mark: "", mean: "40", sd: "20" },
    ]);
    expect(infeasible.status).toBe("ready");
    if (infeasible.status === "ready") {
      expect(infeasible.requiredMark).toBeCloseTo(170, 10);
      expect(infeasible.feasible).toBe(false);
    }
  });

  it("evaluates synthetic fixture scenario envelope without leaking non-ready state", () => {
    const preset = SYNTHETIC_SCENARIO_PRESETS[0]!;
    const ready = evaluateSyntheticPreset(preset, ["75", "80", "85"]);
    expect(ready.status).toBe("ready");
    if (ready.status === "ready") {
      expect(ready.minZ).toBeLessThanOrEqual(ready.defaultZ);
      expect(ready.maxZ).toBeGreaterThanOrEqual(ready.defaultZ);
    }
  });
});
