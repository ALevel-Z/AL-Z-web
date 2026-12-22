import { describe, expect, it } from "vitest";
import vectors from "../../../contracts/golden-vectors.json";
import {
  formatZ,
  overallZ,
  reverseInteger,
  scenarioEnvelope,
  subjectZ,
  targetMark,
} from "../zscore";

const TOL = vectors.tolerance;

describe("Z-score golden vectors (shared cross-platform contract)", () => {
  it("matches every subject_z golden vector within tolerance", () => {
    for (const item of vectors.subject_z) {
      const actual = subjectZ(item.mark, { mean: item.mean, sd: item.sd });
      expect(Math.abs(actual - item.expected)).toBeLessThanOrEqual(TOL);
    }
  });

  it("matches legacy single overall vector and all overall_cases", () => {
    const single = vectors.overall;
    const singleMoments = single.means.map((mean, i) => ({ mean, sd: single.sds[i]! }));
    expect(Math.abs(overallZ(single.marks, singleMoments) - single.expected)).toBeLessThanOrEqual(
      TOL,
    );

    for (const item of vectors.overall_cases) {
      const moments = item.means.map((mean, i) => ({ mean, sd: item.sds[i]! }));
      expect(Math.abs(overallZ(item.marks, moments) - item.expected)).toBeLessThanOrEqual(TOL);
    }
  });

  it("matches scenario_envelope golden vectors", () => {
    for (const item of vectors.scenario_envelope) {
      const [low, high] = scenarioEnvelope(item.marks, item.scenarios);
      expect(Math.abs(low - item.expected_min)).toBeLessThanOrEqual(TOL);
      expect(Math.abs(high - item.expected_max)).toBeLessThanOrEqual(TOL);
    }
  });

  it("matches target_mark golden vectors (feasible and infeasible)", () => {
    for (const item of vectors.target_mark) {
      const moments = item.parameters.map(([mean, sd]) => ({ mean: mean!, sd: sd! }));
      const result = targetMark(item.target, item.known_marks, moments);
      expect(Math.abs(result.requiredMark - item.expected_mark)).toBeLessThanOrEqual(TOL);
      expect(result.feasible).toBe(item.expected_feasible);
    }
  });

  it("rejects all invalid golden vectors and non-finite inputs", () => {
    for (const item of vectors.invalid) {
      expect(() => subjectZ(item.mark, { mean: item.mean, sd: item.sd })).toThrow(RangeError);
    }

    expect(() => subjectZ(Number.NaN, { mean: 40, sd: 15 })).toThrow(RangeError);
    expect(() => subjectZ(Number.POSITIVE_INFINITY, { mean: 40, sd: 15 })).toThrow(RangeError);
    expect(() => subjectZ(Number.NEGATIVE_INFINITY, { mean: 40, sd: 15 })).toThrow(RangeError);
    expect(() => subjectZ(70, { mean: Number.NaN, sd: 15 })).toThrow(RangeError);
    expect(() => subjectZ(70, { mean: 40, sd: Number.POSITIVE_INFINITY })).toThrow(RangeError);
  });
});

describe("Z-score domain edge cases", () => {
  it("rejects wrong lengths and empty scenario lists", () => {
    expect(() =>
      overallZ(
        [70, 80],
        [
          { mean: 40, sd: 15 },
          { mean: 40, sd: 15 },
        ],
      ),
    ).toThrow(RangeError);
    expect(() =>
      scenarioEnvelope([70, 75, 80], [[{ mean: 40, sd: 15 }], [], [{ mean: 40, sd: 15 }]]),
    ).toThrow(RangeError);
    expect(() =>
      targetMark(
        2,
        [70, 70],
        [
          { mean: 40, sd: 15 },
          { mean: 40, sd: 15 },
          { mean: 40, sd: 0 },
        ],
      ),
    ).toThrow(RangeError);
  });

  it("finds closest integer combinations via reverseInteger", () => {
    const matches = reverseInteger(
      2,
      [
        { mean: 40, sd: 15 },
        { mean: 40, sd: 15 },
        { mean: 40, sd: 15 },
      ],
      [
        [69, 71],
        [69, 71],
        [69, 71],
      ],
      5,
    );
    expect(matches.length).toBe(5);
    expect(matches[0]!.error).toBeLessThanOrEqual(TOL);
    // Multiple distinct combinations yield exact target Z=2.0 (e.g. [69,70,71] and [70,70,70])
    expect(matches.filter((m) => m.error <= TOL).length).toBeGreaterThan(1);
    expect(matches.some((m) => m.marks.join(",") === "70,70,70")).toBe(true);
  });

  it("formats Z-scores to 4 decimal places for UI display", () => {
    expect(formatZ(1.8287037)).toBe("1.8287");
    expect(formatZ(Number.NaN)).toBe("—");
  });
});
