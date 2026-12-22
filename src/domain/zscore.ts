/**
 * Pure Z-score calculation functions.
 * No UI, network, storage, or backend dependencies.
 * Matches AL-Z-docs/implementation/python/engine.py within 1e-9 tolerance.
 */

export type Moment = {
  readonly mean: number;
  readonly sd: number;
};

export type TargetMarkResult = {
  readonly requiredMark: number;
  readonly feasible: boolean;
};

export type ReverseMatch = {
  readonly error: number;
  readonly marks: readonly [number, number, number];
  readonly z: number;
};

function assertValidMoment(moment: Moment): void {
  const { mean, sd } = moment;
  if (
    !Number.isFinite(mean) ||
    !Number.isFinite(sd) ||
    mean < 0 ||
    mean > 100 ||
    sd <= 0 ||
    sd > 50
  ) {
    throw new RangeError("Invalid moment: mean must be in [0, 100] and sd in (0, 50]");
  }
}

function assertValidMark(mark: number): void {
  if (!Number.isFinite(mark) || mark < 0 || mark > 100) {
    throw new RangeError("Invalid mark: mark must be finite and in [0, 100]");
  }
}

/**
 * Compute a single subject Z-score: (mark - mean) / sd.
 */
export function subjectZ(mark: number, moment: Moment): number {
  assertValidMark(mark);
  assertValidMoment(moment);
  return (mark - moment.mean) / moment.sd;
}

/**
 * Compute the overall three-subject Z-score as the arithmetic mean of three subject Z-scores.
 */
export function overallZ(marks: readonly number[], moments: readonly Moment[]): number {
  if (marks.length !== 3 || moments.length !== 3) {
    throw new RangeError("Exactly three subjects are required");
  }
  let sum = 0;
  for (let i = 0; i < 3; i += 1) {
    const mark = marks[i];
    const moment = moments[i];
    if (mark === undefined || moment === undefined) {
      throw new RangeError("Exactly three subjects are required");
    }
    sum += subjectZ(mark, moment);
  }
  return sum / 3;
}

/**
 * Compute the conservative [min, max] overall Z-score envelope across per-subject scenarios.
 * Note: This scenario envelope is NOT a statistical confidence interval or probability bound.
 */
export function scenarioEnvelope(
  marks: readonly number[],
  scenarios: readonly (readonly Moment[])[],
): readonly [number, number] {
  if (marks.length !== 3 || scenarios.length !== 3 || scenarios.some((list) => list.length === 0)) {
    throw new RangeError("Three subjects with non-empty scenario lists are required");
  }
  let minSum = 0;
  let maxSum = 0;
  for (let i = 0; i < 3; i += 1) {
    const mark = marks[i];
    const subjectScenarios = scenarios[i];
    if (mark === undefined || subjectScenarios === undefined || subjectScenarios.length === 0) {
      throw new RangeError("Missing subject mark or scenarios");
    }
    let subjectMin = Infinity;
    let subjectMax = -Infinity;
    for (const moment of subjectScenarios) {
      const score = subjectZ(mark, moment);
      if (score < subjectMin) subjectMin = score;
      if (score > subjectMax) subjectMax = score;
    }
    minSum += subjectMin;
    maxSum += subjectMax;
  }
  return [minSum / 3, maxSum / 3];
}

/**
 * Given a target overall Z-score, two known subject marks, and all three subject moments,
 * solve for the required third subject mark.
 * `feasible` indicates only whether the required mark falls inside [0, 100] under these parameters.
 */
export function targetMark(
  target: number,
  knownMarks: readonly number[],
  moments: readonly Moment[],
): TargetMarkResult {
  if (!Number.isFinite(target) || knownMarks.length !== 2 || moments.length !== 3) {
    throw new RangeError("Target must be finite with two known marks and three moments");
  }
  const m0 = knownMarks[0];
  const m1 = knownMarks[1];
  const p0 = moments[0];
  const p1 = moments[1];
  const p2 = moments[2];
  if (
    m0 === undefined ||
    m1 === undefined ||
    p0 === undefined ||
    p1 === undefined ||
    p2 === undefined
  ) {
    throw new RangeError("Invalid target mark inputs");
  }
  assertValidMoment(p2);
  const z0 = subjectZ(m0, p0);
  const z1 = subjectZ(m1, p1);
  const requiredMark = p2.mean + p2.sd * (3 * target - z0 - z1);
  return {
    requiredMark,
    feasible: requiredMark >= 0 && requiredMark <= 100,
  };
}

/**
 * Enumerate integer mark combinations within given [low, high] bounds to find closest fits
 * to a target Z-score. Never recovers exact original exam marks.
 */
export function reverseInteger(
  target: number,
  moments: readonly Moment[],
  bounds: readonly (readonly [number, number])[],
  limit = 10,
): ReverseMatch[] {
  if (
    !Number.isFinite(target) ||
    moments.length !== 3 ||
    bounds.length !== 3 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new RangeError("Invalid reverse solver inputs");
  }
  for (const moment of moments) {
    assertValidMoment(moment);
  }
  for (const [low, high] of bounds) {
    if (!Number.isInteger(low) || !Number.isInteger(high) || low < 0 || low > high || high > 100) {
      throw new RangeError("Invalid integer bounds");
    }
  }

  const b0 = bounds[0]!;
  const b1 = bounds[1]!;
  const b2 = bounds[2]!;
  const matches: ReverseMatch[] = [];

  for (let x0 = b0[0]; x0 <= b0[1]; x0 += 1) {
    for (let x1 = b1[0]; x1 <= b1[1]; x1 += 1) {
      for (let x2 = b2[0]; x2 <= b2[1]; x2 += 1) {
        const score = overallZ([x0, x1, x2], moments);
        const error = Math.abs(score - target);
        if (matches.length < limit) {
          matches.push({ error, marks: [x0, x1, x2], z: score });
          matches.sort((a, b) => a.error - b.error);
        } else {
          const worst = matches[matches.length - 1];
          if (worst !== undefined && error < worst.error) {
            matches[matches.length - 1] = { error, marks: [x0, x1, x2], z: score };
            matches.sort((a, b) => a.error - b.error);
          }
        }
      }
    }
  }

  return matches;
}

/**
 * Format a Z-score to 4 decimal places for UI display only (internal math stays unrounded).
 */
export function formatZ(value: number): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return value.toFixed(4);
}
