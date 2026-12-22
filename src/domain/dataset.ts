/**
 * Versioned dataset & manifest contracts, integrity hashing, and semantic validation.
 * Enforces explicit provenance status and never converts null/unavailable to zero.
 */

import type { Moment } from "./zscore";

export const SUPPORTED_CLIENT_SCHEMA = 1;

export type ReleaseStatus = "research_only" | "synthetic_fixture" | "approved_release";

export type EstimateStatus = "experimental" | "official_verified" | "unavailable";

export type DatasetClientState =
  | "manual_only"
  | "loading"
  | "cached_stale"
  | "incompatible"
  | "unavailable"
  | "experimental"
  | "official_verified";

export type ScenarioMoment = Moment & {
  readonly method: string;
};

export type DatasetEstimate = {
  readonly exam_id: string;
  readonly subject_code: string;
  readonly status: EstimateStatus;
  readonly default?: ScenarioMoment | null;
  readonly scenarios: readonly ScenarioMoment[];
  readonly reason?: string;
};

export type DatasetBundle = {
  readonly schema_version: number;
  readonly dataset_version: string;
  readonly release_status: ReleaseStatus;
  readonly subjects: readonly {
    readonly code: string;
    readonly name: string;
    readonly role: "main_candidate" | "supplementary";
  }[];
  readonly estimates: readonly DatasetEstimate[];
};

export type ReleaseManifest = {
  readonly schema_version: number;
  readonly dataset_version: string;
  readonly release_status: ReleaseStatus;
  readonly published_at: string | null;
  readonly path: string | null;
  readonly sha256: string | null;
  readonly byte_length: number | null;
  readonly min_client_schema: number;
  readonly source_review_id: string | null;
};

const SHA256_REGEX = /^[a-f0-9]{64}$/;
const SUBJECT_CODE_REGEX = /^[0-9]{2}[A-Z]?$/;

function isValidMomentObject(value: unknown): value is ScenarioMoment {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.method === "string" &&
    candidate.method.length > 0 &&
    typeof candidate.mean === "number" &&
    Number.isFinite(candidate.mean) &&
    candidate.mean >= 0 &&
    candidate.mean <= 100 &&
    typeof candidate.sd === "number" &&
    Number.isFinite(candidate.sd) &&
    candidate.sd > 0 &&
    candidate.sd <= 50
  );
}

/**
 * Compute lowercase hex SHA-256 over exact UTF-8 bytes using Web Crypto SubtleCrypto.
 */
export async function sha256Hex(input: Uint8Array | string): Promise<string> {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", copy);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function validateManifest(manifest: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (typeof manifest !== "object" || manifest === null) {
    return { valid: false, errors: ["Manifest must be a JSON object"] };
  }
  const m = manifest as Record<string, unknown>;

  if (m.schema_version !== SUPPORTED_CLIENT_SCHEMA) {
    errors.push(`Unsupported schema_version: ${String(m.schema_version)}`);
  }
  if (typeof m.min_client_schema !== "number" || m.min_client_schema > SUPPORTED_CLIENT_SCHEMA) {
    errors.push(`Client schema ${SUPPORTED_CLIENT_SCHEMA} is older than min_client_schema`);
  }
  if (typeof m.dataset_version !== "string" || m.dataset_version.length === 0) {
    errors.push("Missing dataset_version");
  }
  if (
    m.release_status !== "research_only" &&
    m.release_status !== "synthetic_fixture" &&
    m.release_status !== "approved_release"
  ) {
    errors.push(`Invalid release_status: ${String(m.release_status)}`);
  }
  if (m.release_status === "approved_release") {
    if (typeof m.path !== "string" || !m.path.startsWith("/data/releases/")) {
      errors.push("Approved release must provide an immutable /data/releases/ path");
    }
    if (typeof m.sha256 !== "string" || !SHA256_REGEX.test(m.sha256)) {
      errors.push("Approved release must provide a valid 64-char hex sha256");
    }
    if (
      typeof m.byte_length !== "number" ||
      !Number.isInteger(m.byte_length) ||
      m.byte_length <= 0
    ) {
      errors.push("Approved release must provide a positive integer byte_length");
    }
    if (typeof m.source_review_id !== "string" || m.source_review_id.length === 0) {
      errors.push("Approved release must reference a source_review_id");
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateDatasetBundle(bundle: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (typeof bundle !== "object" || bundle === null) {
    return { valid: false, errors: ["Dataset bundle must be a JSON object"] };
  }
  const d = bundle as Record<string, unknown>;

  if (d.schema_version !== SUPPORTED_CLIENT_SCHEMA) {
    errors.push(`Unsupported dataset schema_version: ${String(d.schema_version)}`);
  }
  if (typeof d.dataset_version !== "string" || d.dataset_version.length === 0) {
    errors.push("Missing dataset_version");
  }
  if (!Array.isArray(d.subjects)) {
    errors.push("subjects must be an array");
  } else {
    const seen = new Set<string>();
    for (const item of d.subjects) {
      if (typeof item !== "object" || item === null) {
        errors.push("Invalid subject entry");
        continue;
      }
      const s = item as Record<string, unknown>;
      if (typeof s.code !== "string" || !SUBJECT_CODE_REGEX.test(s.code)) {
        errors.push(`Invalid subject code: ${String(s.code)}`);
        continue;
      }
      if (seen.has(s.code)) {
        errors.push(`Duplicate subject code: ${s.code}`);
      }
      seen.add(s.code);
    }
  }

  if (!Array.isArray(d.estimates)) {
    errors.push("estimates must be an array");
  } else {
    for (const item of d.estimates) {
      if (typeof item !== "object" || item === null) {
        errors.push("Invalid estimate entry");
        continue;
      }
      const e = item as Record<string, unknown>;
      if (e.status === "experimental" || e.status === "official_verified") {
        if (!isValidMomentObject(e.default)) {
          errors.push(
            `Estimate ${String(e.subject_code)}/${String(e.exam_id)} missing valid default moment`,
          );
        }
        if (
          !Array.isArray(e.scenarios) ||
          e.scenarios.length === 0 ||
          !e.scenarios.every(isValidMomentObject)
        ) {
          errors.push(
            `Estimate ${String(e.subject_code)}/${String(e.exam_id)} missing valid scenarios`,
          );
        }
      } else if (e.status === "unavailable") {
        if (e.default !== undefined && e.default !== null) {
          errors.push(
            `Unavailable estimate ${String(e.subject_code)} must not carry a default moment`,
          );
        }
        if (!Array.isArray(e.scenarios) || e.scenarios.length !== 0) {
          errors.push(`Unavailable estimate ${String(e.subject_code)} must have empty scenarios`);
        }
      } else {
        errors.push(`Invalid estimate status: ${String(e.status)}`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
