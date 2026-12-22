import { describe, expect, it } from "vitest";
import { sha256Hex, validateDatasetBundle, validateManifest } from "../dataset";

describe("Dataset manifest and integrity validation", () => {
  it("computes standard SHA-256 hex digest using SubtleCrypto", async () => {
    const hash = await sha256Hex("abc");
    expect(hash).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("validates approved and research_only manifests", () => {
    const research = validateManifest({
      schema_version: 1,
      dataset_version: "0.1.0-research",
      release_status: "research_only",
      published_at: null,
      path: null,
      sha256: null,
      byte_length: null,
      min_client_schema: 1,
      source_review_id: null,
    });
    expect(research.valid).toBe(true);

    const brokenApproved = validateManifest({
      schema_version: 1,
      dataset_version: "1.0.0",
      release_status: "approved_release",
      published_at: "2026-12-22T00:00:00Z",
      path: "/invalid/path.json",
      sha256: "not-a-hash",
      byte_length: 0,
      min_client_schema: 1,
      source_review_id: null,
    });
    expect(brokenApproved.valid).toBe(false);
    expect(brokenApproved.errors.length).toBeGreaterThanOrEqual(3);
  });

  it("rejects datasets with incompatible schema, duplicate codes, or invalid unavailable records", () => {
    const invalid = validateDatasetBundle({
      schema_version: 1,
      dataset_version: "0.1.0-test",
      release_status: "synthetic_fixture",
      subjects: [
        { code: "01", name: "Physics", role: "main_candidate" },
        { code: "01", name: "Duplicate", role: "main_candidate" },
      ],
      estimates: [
        {
          exam_id: "2023",
          subject_code: "13",
          status: "unavailable",
          default: { method: "bad", mean: 0, sd: 1 },
          scenarios: [],
        },
      ],
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.some((e) => e.includes("Duplicate subject code"))).toBe(true);
    expect(invalid.errors.some((e) => e.includes("Unavailable estimate"))).toBe(true);
  });
});
