import { describe, expect, it } from "vitest";
import { sha256Hex, type DatasetBundle, type ReleaseManifest } from "../../domain";
import { DATASET_CACHE_KEY, loadDatasetFromManifest, type StorageLike } from "../datasetRepository";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function jsonResponse(body: string, status = 200, contentType = "application/json; charset=utf-8") {
  return new Response(body, {
    status,
    headers: { "Content-Type": contentType },
  });
}

const VALID_BUNDLE: DatasetBundle = {
  schema_version: 1,
  dataset_version: "1.0.0",
  release_status: "approved_release",
  subjects: [{ code: "01", name: "Physics", role: "main_candidate" }],
  estimates: [
    {
      exam_id: "2024",
      subject_code: "01",
      status: "official_verified",
      default: { method: "official", mean: 40, sd: 15 },
      scenarios: [{ method: "official", mean: 40, sd: 15 }],
    },
  ],
};

async function buildApprovedManifest(
  bundleText: string,
  overrides: Partial<ReleaseManifest> = {},
): Promise<ReleaseManifest> {
  const bytes = new TextEncoder().encode(bundleText);
  return {
    schema_version: 1,
    dataset_version: "1.0.0",
    release_status: "approved_release",
    published_at: "2026-12-22T00:00:00Z",
    path: "/data/releases/1.0.0/dataset.json",
    sha256: await sha256Hex(bytes),
    byte_length: bytes.byteLength,
    min_client_schema: 1,
    source_review_id: "REV-2026-001",
    ...overrides,
  };
}

describe("datasetRepository", () => {
  it("stays in manual_only mode for an inactive research_only manifest", async () => {
    const storage = createMemoryStorage();
    const manifest: ReleaseManifest = {
      schema_version: 1,
      dataset_version: "0.1.0-research",
      release_status: "research_only",
      published_at: null,
      path: null,
      sha256: null,
      byte_length: null,
      min_client_schema: 1,
      source_review_id: null,
    };

    const result = await loadDatasetFromManifest({
      storage,
      fetchFn: async () => jsonResponse(JSON.stringify(manifest)),
    });

    expect(result.state).toBe("manual_only");
    expect(result.datasetVersion).toBe("0.1.0-research");
    expect(result.bundle).toBeNull();
  });

  it("loads and caches an approved release when byte length, SHA-256, and schema pass", async () => {
    const storage = createMemoryStorage();
    const bundleText = JSON.stringify(VALID_BUNDLE);
    const manifest = await buildApprovedManifest(bundleText);

    const result = await loadDatasetFromManifest({
      storage,
      now: () => "2026-12-22T12:00:00Z",
      fetchFn: async (input) => {
        if (String(input).endsWith("manifest.json")) {
          return jsonResponse(JSON.stringify(manifest));
        }
        return jsonResponse(bundleText);
      },
    });

    expect(result.state).toBe("official_verified");
    expect(result.datasetVersion).toBe("1.0.0");
    expect(storage.getItem(DATASET_CACHE_KEY)).not.toBeNull();
  });

  it("rejects tampered SHA-256 and preserves prior valid cached release as cached_stale", async () => {
    const storage = createMemoryStorage();
    const bundleText = JSON.stringify(VALID_BUNDLE);
    const goodManifest = await buildApprovedManifest(bundleText);

    storage.setItem(
      DATASET_CACHE_KEY,
      JSON.stringify({
        manifest: goodManifest,
        bundle: VALID_BUNDLE,
        cachedAt: "2026-12-21T00:00:00Z",
      }),
    );

    const tamperedText = JSON.stringify({
      ...VALID_BUNDLE,
      subjects: [{ code: "01", name: "Tampered", role: "main_candidate" }],
    });
    const newManifest = await buildApprovedManifest(bundleText, {
      dataset_version: "1.0.1",
      path: "/data/releases/1.0.1/dataset.json",
    });

    const result = await loadDatasetFromManifest({
      storage,
      fetchFn: async (input) => {
        if (String(input).endsWith("manifest.json")) {
          return jsonResponse(JSON.stringify(newManifest));
        }
        return jsonResponse(tamperedText);
      },
    });

    expect(result.state).toBe("cached_stale");
    expect(result.datasetVersion).toBe("1.0.0");
    expect(result.bundle?.subjects[0]?.name).toBe("Physics");
  });

  it("rejects HTML SPA fallback responses masquerading as JSON", async () => {
    const storage = createMemoryStorage();
    const result = await loadDatasetFromManifest({
      storage,
      fetchFn: async () => jsonResponse("<!doctype html><html></html>", 200, "text/html"),
    });

    expect(result.state).toBe("manual_only");
    expect(result.message).toContain("application/json");
  });

  it("reports incompatible when min_client_schema exceeds supported schema", async () => {
    const storage = createMemoryStorage();
    const result = await loadDatasetFromManifest({
      storage,
      fetchFn: async () =>
        jsonResponse(
          JSON.stringify({
            schema_version: 2,
            dataset_version: "2.0.0",
            release_status: "approved_release",
            min_client_schema: 2,
          }),
        ),
    });

    expect(result.state).toBe("incompatible");
    expect(result.datasetVersion).toBe("2.0.0");
  });

  it("falls back to cached_stale on offline network error", async () => {
    const storage = createMemoryStorage();
    const bundleText = JSON.stringify(VALID_BUNDLE);
    const goodManifest = await buildApprovedManifest(bundleText);

    storage.setItem(
      DATASET_CACHE_KEY,
      JSON.stringify({
        manifest: goodManifest,
        bundle: VALID_BUNDLE,
        cachedAt: "2026-12-21T00:00:00Z",
      }),
    );

    const result = await loadDatasetFromManifest({
      storage,
      fetchFn: async () => {
        throw new TypeError("Failed to fetch");
      },
    });

    expect(result.state).toBe("cached_stale");
    expect(result.datasetVersion).toBe("1.0.0");
  });
});
