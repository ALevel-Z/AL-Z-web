/**
 * Pure UI-state helpers and calculation use cases.
 * Keeps input parsing and error handling separate from React rendering so it can be unit-tested.
 * Rule: Empty or invalid numeric inputs evaluate to null, NEVER silently coerced to 0.
 */

import {
  overallZ,
  scenarioEnvelope,
  subjectZ,
  targetMark,
  validateSubjectSelection,
  type Moment,
  type SyntheticScenarioPreset,
} from "../domain";
import { normalizeLocalizedDigits } from "../i18n/digits";

export type SubjectInputRow = {
  readonly code: string;
  readonly mark: string;
  readonly mean: string;
  readonly sd: string;
};

export type ManualCalculationOutput =
  | {
      readonly status: "ready";
      readonly dataProvenance: "user_supplied";
      readonly eligibilityChecked: false;
      readonly overallZ: number;
      readonly subjects: readonly {
        readonly code: string;
        readonly name: string;
        readonly mark: number;
        readonly moment: Moment;
        readonly z: number;
      }[];
    }
  | {
      readonly status: "incomplete" | "invalid";
      readonly errors: readonly string[];
      readonly eligibilityChecked: false;
    };

export type TargetEvaluationOutput =
  | {
      readonly status: "ready";
      readonly requiredMark: number;
      readonly feasible: boolean;
      readonly targetSubjectName: string;
    }
  | {
      readonly status: "incomplete" | "invalid";
      readonly errors: readonly string[];
    };

export type SyntheticEnvelopeOutput =
  | {
      readonly status: "ready";
      readonly defaultZ: number;
      readonly minZ: number;
      readonly maxZ: number;
      readonly subjects: readonly {
        readonly code: string;
        readonly defaultZ: number;
        readonly minZ: number;
        readonly maxZ: number;
      }[];
    }
  | {
      readonly status: "incomplete" | "invalid";
      readonly errors: readonly string[];
    };

/**
 * Parse a decimal string strictly. Empty/whitespace returns null (never 0).
 */
export function parseStrictNumber(raw: string): number | null {
  const normalized = normalizeLocalizedDigits(raw);
  if (normalized.length === 0) {
    return null;
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function createDefaultRows(codes: readonly [string, string, string]): SubjectInputRow[] {
  return codes.map((code) => ({
    code,
    mark: "",
    mean: "",
    sd: "",
  }));
}

export function evaluateManualCalculation(
  rows: readonly SubjectInputRow[],
): ManualCalculationOutput {
  const selection = validateSubjectSelection(rows.map((r) => r.code));
  if (!selection.valid) {
    return { status: "invalid", errors: selection.errors, eligibilityChecked: false };
  }

  const errors: string[] = [];
  let hasEmpty = false;
  const parsedMarks: number[] = [];
  const parsedMoments: Moment[] = [];

  for (let i = 0; i < 3; i += 1) {
    const row = rows[i];
    const subject = selection.subjects[i];
    if (!row || !subject) continue;

    const mark = parseStrictNumber(row.mark);
    const mean = parseStrictNumber(row.mean);
    const sd = parseStrictNumber(row.sd);

    if (mark === null || mean === null || sd === null) {
      hasEmpty = true;
      continue;
    }

    if (mark < 0 || mark > 100) {
      errors.push(`${subject.code} ${subject.name}: mark must be between 0 and 100.`);
    }
    if (mean < 0 || mean > 100) {
      errors.push(`${subject.code} ${subject.name}: mean must be between 0 and 100.`);
    }
    if (sd <= 0 || sd > 50) {
      errors.push(`${subject.code} ${subject.name}: SD must be > 0 and <= 50.`);
    }

    parsedMarks.push(mark);
    parsedMoments.push({ mean, sd });
  }

  if (errors.length > 0) {
    return { status: "invalid", errors, eligibilityChecked: false };
  }
  if (hasEmpty || parsedMarks.length !== 3 || parsedMoments.length !== 3) {
    return {
      status: "incomplete",
      errors: ["Enter mark, mean, and SD for all three selected subjects."],
      eligibilityChecked: false,
    };
  }

  const subjectResults = selection.subjects.map((subject, idx) => {
    const mark = parsedMarks[idx]!;
    const moment = parsedMoments[idx]!;
    return {
      code: subject.code,
      name: subject.name,
      mark,
      moment,
      z: subjectZ(mark, moment),
    };
  });

  return {
    status: "ready",
    dataProvenance: "user_supplied",
    eligibilityChecked: false,
    overallZ: overallZ(parsedMarks, parsedMoments),
    subjects: subjectResults,
  };
}

export function evaluateTargetMark(
  targetRaw: string,
  rows: readonly SubjectInputRow[],
): TargetEvaluationOutput {
  const selection = validateSubjectSelection(rows.map((r) => r.code));
  if (!selection.valid) {
    return { status: "invalid", errors: selection.errors };
  }

  const target = parseStrictNumber(targetRaw);
  if (target === null) {
    return { status: "incomplete", errors: ["Enter a numeric target Z-score."] };
  }

  const errors: string[] = [];
  let hasEmpty = false;
  const knownMarks: number[] = [];
  const moments: Moment[] = [];

  for (let i = 0; i < 3; i += 1) {
    const row = rows[i];
    const subject = selection.subjects[i];
    if (!row || !subject) continue;

    const mean = parseStrictNumber(row.mean);
    const sd = parseStrictNumber(row.sd);
    if (mean === null || sd === null) {
      hasEmpty = true;
      continue;
    }
    if (mean < 0 || mean > 100) {
      errors.push(`${subject.code} ${subject.name}: mean must be between 0 and 100.`);
    }
    if (sd <= 0 || sd > 50) {
      errors.push(`${subject.code} ${subject.name}: SD must be > 0 and <= 50.`);
    }
    moments.push({ mean, sd });

    if (i < 2) {
      const mark = parseStrictNumber(row.mark);
      if (mark === null) {
        hasEmpty = true;
        continue;
      }
      if (mark < 0 || mark > 100) {
        errors.push(`${subject.code} ${subject.name}: mark must be between 0 and 100.`);
      }
      knownMarks.push(mark);
    }
  }

  if (errors.length > 0) {
    return { status: "invalid", errors };
  }
  if (hasEmpty || knownMarks.length !== 2 || moments.length !== 3) {
    return {
      status: "incomplete",
      errors: [
        "Enter mean & SD for all three subjects plus known marks for Subjects 1 and 2 to solve for Subject 3.",
      ],
    };
  }

  const solved = targetMark(target, knownMarks, moments);
  return {
    status: "ready",
    requiredMark: solved.requiredMark,
    feasible: solved.feasible,
    targetSubjectName: `${selection.subjects[2].code} ${selection.subjects[2].name}`,
  };
}

export function evaluateSyntheticPreset(
  preset: SyntheticScenarioPreset,
  markStrings: readonly [string, string, string],
): SyntheticEnvelopeOutput {
  const marks: number[] = [];
  const errors: string[] = [];

  for (let i = 0; i < 3; i += 1) {
    const raw = markStrings[i] ?? "";
    const parsed = parseStrictNumber(raw);
    if (parsed === null) {
      return {
        status: "incomplete",
        errors: ["Enter marks (0–100) for all three subjects to compare synthetic scenarios."],
      };
    }
    if (parsed < 0 || parsed > 100) {
      errors.push(`Subject ${preset.subjects[i]!.code}: mark must be between 0 and 100.`);
    }
    marks.push(parsed);
  }

  if (errors.length > 0) {
    return { status: "invalid", errors };
  }

  const scenarioLists = preset.subjects.map((s) => s.scenarios);
  const defaultMoments = preset.subjects.map((s) => s.scenarios[0]!);
  const [minZ, maxZ] = scenarioEnvelope(marks, scenarioLists);
  const defaultZ = overallZ(marks, defaultMoments);

  const subjects = preset.subjects.map((s, idx) => {
    const mark = marks[idx]!;
    const scores = s.scenarios.map((m) => subjectZ(mark, m));
    return {
      code: s.code,
      defaultZ: scores[0]!,
      minZ: Math.min(...scores),
      maxZ: Math.max(...scores),
    };
  });

  return {
    status: "ready",
    defaultZ,
    minZ,
    maxZ,
    subjects,
  };
}
