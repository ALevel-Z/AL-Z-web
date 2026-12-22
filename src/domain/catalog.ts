/**
 * Complete 62-code Sri Lankan G.C.E. A/L subject catalog and selection validator.
 * Synchronized with AL-Z-docs/data/subjects.tsv.
 *
 * Important: Stream presets are UI navigation filters ONLY, not an authoritative
 * UGC course eligibility engine.
 */

export type SubjectRole = "main_candidate" | "supplementary";

export type StreamId =
  | "all"
  | "physical_science"
  | "biological_science"
  | "commerce"
  | "arts"
  | "engineering_technology"
  | "biosystems_technology";

export type Subject = {
  readonly code: string;
  readonly name: string;
  readonly role: SubjectRole;
  readonly streams: readonly Exclude<StreamId, "all">[];
};

export type StreamDefinition = {
  readonly id: StreamId;
  readonly label: string;
  readonly defaultCodes?: readonly [string, string, string];
};

export const STREAMS: readonly StreamDefinition[] = [
  { id: "all", label: "All subjects (62)" },
  {
    id: "physical_science",
    label: "Physical Science",
    defaultCodes: ["10", "01", "02"],
  },
  {
    id: "biological_science",
    label: "Biological Science",
    defaultCodes: ["09", "02", "01"],
  },
  {
    id: "commerce",
    label: "Commerce",
    defaultCodes: ["33", "32", "21"],
  },
  {
    id: "arts",
    label: "Arts",
    defaultCodes: ["71", "22", "23"],
  },
  {
    id: "engineering_technology",
    label: "Engineering Technology",
    defaultCodes: ["65", "67", "20"],
  },
  {
    id: "biosystems_technology",
    label: "Biosystems Technology",
    defaultCodes: ["66", "67", "08"],
  },
];

export const SUBJECT_CATALOG: readonly Subject[] = [
  {
    code: "01",
    name: "Physics",
    role: "main_candidate",
    streams: ["physical_science", "biological_science"],
  },
  {
    code: "02",
    name: "Chemistry",
    role: "main_candidate",
    streams: ["physical_science", "biological_science"],
  },
  {
    code: "07",
    name: "Mathematics",
    role: "main_candidate",
    streams: ["physical_science", "arts"],
  },
  {
    code: "08",
    name: "Agricultural Science",
    role: "main_candidate",
    streams: ["biological_science", "biosystems_technology"],
  },
  { code: "09", name: "Biology", role: "main_candidate", streams: ["biological_science"] },
  {
    code: "10",
    name: "Combined Mathematics",
    role: "main_candidate",
    streams: ["physical_science"],
  },
  { code: "11", name: "Higher Mathematics", role: "main_candidate", streams: ["physical_science"] },
  { code: "13", name: "General English", role: "supplementary", streams: [] },
  {
    code: "14",
    name: "Civil Technology",
    role: "main_candidate",
    streams: ["engineering_technology"],
  },
  {
    code: "15",
    name: "Mechanical Technology",
    role: "main_candidate",
    streams: ["engineering_technology"],
  },
  {
    code: "16",
    name: "Electrical, Electronic & Information Technology",
    role: "main_candidate",
    streams: ["engineering_technology"],
  },
  {
    code: "17",
    name: "Food Technology",
    role: "main_candidate",
    streams: ["biosystems_technology"],
  },
  {
    code: "18",
    name: "Agro Technology",
    role: "main_candidate",
    streams: ["biosystems_technology"],
  },
  {
    code: "19",
    name: "Bio Resource Technology",
    role: "main_candidate",
    streams: ["biosystems_technology"],
  },
  {
    code: "20",
    name: "Information & Communication Technology",
    role: "main_candidate",
    streams: [
      "physical_science",
      "biological_science",
      "commerce",
      "arts",
      "engineering_technology",
      "biosystems_technology",
    ],
  },
  {
    code: "21",
    name: "Economics",
    role: "main_candidate",
    streams: ["commerce", "arts", "engineering_technology", "biosystems_technology"],
  },
  {
    code: "22",
    name: "Geography",
    role: "main_candidate",
    streams: ["arts", "engineering_technology", "biosystems_technology"],
  },
  { code: "23", name: "Political Science", role: "main_candidate", streams: ["arts"] },
  { code: "24", name: "Logic & Scientific Method", role: "main_candidate", streams: ["arts"] },
  { code: "25A", name: "History of India", role: "main_candidate", streams: ["arts"] },
  { code: "25B", name: "History of Europe", role: "main_candidate", streams: ["arts"] },
  { code: "25C", name: "History of Modern World", role: "main_candidate", streams: ["arts"] },
  {
    code: "28",
    name: "Home Economics",
    role: "main_candidate",
    streams: ["arts", "biosystems_technology"],
  },
  {
    code: "29",
    name: "Communication & Media Studies",
    role: "main_candidate",
    streams: ["arts", "engineering_technology", "biosystems_technology"],
  },
  { code: "31", name: "Business Statistics", role: "main_candidate", streams: ["commerce"] },
  {
    code: "32",
    name: "Business Studies",
    role: "main_candidate",
    streams: ["commerce", "engineering_technology", "biosystems_technology"],
  },
  {
    code: "33",
    name: "Accounting",
    role: "main_candidate",
    streams: ["commerce", "engineering_technology", "biosystems_technology"],
  },
  { code: "41", name: "Buddhism", role: "main_candidate", streams: ["arts"] },
  { code: "42", name: "Hinduism", role: "main_candidate", streams: ["arts"] },
  { code: "43", name: "Christianity", role: "main_candidate", streams: ["arts"] },
  { code: "44", name: "Islam", role: "main_candidate", streams: ["arts"] },
  { code: "45", name: "Buddhist Civilization", role: "main_candidate", streams: ["arts"] },
  { code: "46", name: "Hindu Civilization", role: "main_candidate", streams: ["arts"] },
  { code: "47", name: "Islamic Civilization", role: "main_candidate", streams: ["arts"] },
  { code: "48", name: "Greek & Roman Civilization", role: "main_candidate", streams: ["arts"] },
  { code: "49", name: "Christian Civilization", role: "main_candidate", streams: ["arts"] },
  {
    code: "51",
    name: "Art",
    role: "main_candidate",
    streams: ["arts", "engineering_technology", "biosystems_technology"],
  },
  { code: "52", name: "Dancing (Indigenous)", role: "main_candidate", streams: ["arts"] },
  { code: "53", name: "Dancing (Bharatha)", role: "main_candidate", streams: ["arts"] },
  { code: "54", name: "Oriental Music", role: "main_candidate", streams: ["arts"] },
  { code: "55", name: "Carnatic Music", role: "main_candidate", streams: ["arts"] },
  { code: "56", name: "Western Music", role: "main_candidate", streams: ["arts"] },
  { code: "57", name: "Drama & Theatre (Sinhala)", role: "main_candidate", streams: ["arts"] },
  { code: "58", name: "Drama & Theatre (Tamil)", role: "main_candidate", streams: ["arts"] },
  { code: "59", name: "Drama & Theatre (English)", role: "main_candidate", streams: ["arts"] },
  {
    code: "65",
    name: "Engineering Technology",
    role: "main_candidate",
    streams: ["engineering_technology"],
  },
  {
    code: "66",
    name: "Biosystems Technology",
    role: "main_candidate",
    streams: ["biosystems_technology"],
  },
  {
    code: "67",
    name: "Science for Technology",
    role: "main_candidate",
    streams: ["engineering_technology", "biosystems_technology"],
  },
  { code: "71", name: "Sinhala", role: "main_candidate", streams: ["arts"] },
  { code: "72", name: "Tamil", role: "main_candidate", streams: ["arts"] },
  {
    code: "73",
    name: "English",
    role: "main_candidate",
    streams: ["arts", "engineering_technology", "biosystems_technology"],
  },
  { code: "74", name: "Pali", role: "main_candidate", streams: ["arts"] },
  { code: "75", name: "Sanskrit", role: "main_candidate", streams: ["arts"] },
  { code: "78", name: "Arabic", role: "main_candidate", streams: ["arts"] },
  { code: "79", name: "Malay", role: "main_candidate", streams: ["arts"] },
  { code: "81", name: "French", role: "main_candidate", streams: ["arts"] },
  { code: "82", name: "German", role: "main_candidate", streams: ["arts"] },
  { code: "83", name: "Russian", role: "main_candidate", streams: ["arts"] },
  { code: "84", name: "Hindi", role: "main_candidate", streams: ["arts"] },
  { code: "86", name: "Chinese", role: "main_candidate", streams: ["arts"] },
  { code: "87", name: "Japanese", role: "main_candidate", streams: ["arts"] },
  { code: "88", name: "Korean", role: "main_candidate", streams: ["arts"] },
];

const SUBJECT_MAP: ReadonlyMap<string, Subject> = new Map(
  SUBJECT_CATALOG.map((subject) => [subject.code, subject]),
);

export function getSubjectByCode(code: string): Subject | undefined {
  return SUBJECT_MAP.get(code);
}

export function subjectFamilyKey(code: string): string {
  return code.startsWith("25") ? "25" : code;
}

export function filterSubjects(options: {
  stream?: StreamId;
  query?: string;
  includeSupplementary?: boolean;
}): Subject[] {
  const { stream = "all", query = "", includeSupplementary = false } = options;
  const normalized = query.trim().toLowerCase();

  return SUBJECT_CATALOG.filter((subject) => {
    if (!includeSupplementary && subject.role === "supplementary") {
      return false;
    }
    if (stream !== "all" && !subject.streams.includes(stream)) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    return (
      subject.code.toLowerCase().includes(normalized) ||
      subject.name.toLowerCase().includes(normalized)
    );
  });
}

export type SubjectSelectionValidation =
  | {
      readonly valid: true;
      readonly subjects: readonly [Subject, Subject, Subject];
      readonly eligibilityChecked: false;
    }
  | {
      readonly valid: false;
      readonly errors: readonly string[];
      readonly eligibilityChecked: false;
    };

export function validateSubjectSelection(codes: readonly string[]): SubjectSelectionValidation {
  const errors: string[] = [];

  if (codes.length !== 3) {
    errors.push("Select exactly three main subjects for a Z-score calculation.");
  }

  const resolved: Subject[] = [];
  const seenFamilies = new Set<string>();

  for (const code of codes) {
    const subject = getSubjectByCode(code);
    if (!subject) {
      errors.push(`Unknown subject code: ${code}`);
      continue;
    }
    if (subject.role === "supplementary") {
      errors.push(
        `${subject.code} ${subject.name} is a supplementary subject and is not included in the three-subject Z-score.`,
      );
      continue;
    }
    const family = subjectFamilyKey(subject.code);
    if (seenFamilies.has(family)) {
      if (family === "25") {
        errors.push("History variants (25A, 25B, 25C) belong to one family; select at most one.");
      } else {
        errors.push(`Duplicate subject selected: ${subject.code} ${subject.name}.`);
      }
      continue;
    }
    seenFamilies.add(family);
    resolved.push(subject);
  }

  if (errors.length > 0 || resolved.length !== 3) {
    return { valid: false, errors, eligibilityChecked: false };
  }

  const [s0, s1, s2] = resolved;
  if (!s0 || !s1 || !s2) {
    return {
      valid: false,
      errors: ["Select exactly three main subjects."],
      eligibilityChecked: false,
    };
  }

  return {
    valid: true,
    subjects: [s0, s1, s2],
    eligibilityChecked: false,
  };
}
