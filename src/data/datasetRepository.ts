/**
 * Manifest-driven, SHA-256 verified dataset loader with atomic offline caching.
 * - Rejects SPA HTML fallbacks by requiring application/json Content-Type.
 * - Verifies exact byte length, SHA-256 digest, schema version, and semantic invariants.
 * - Never erases a previously valid cached bundle on network, hash, or schema errors.
 * - Never promotes `research_only` manifests to live official data.
 */

import {
  SUPPORTED_CLIENT_SCHEMA,
  sha256Hex,
  validateDatasetBundle,
  validateManifest,
  type DatasetBundle,
  type DatasetClientState,
  type ReleaseManifest,
} from "../domain";

export const DATASET_CACHE_KEY = "alz.datasetCache.v1";
export const DEFAULT_MANIFEST_URL = "/data/manifest.json";
export const DEFAULT_MAX_DATASET_BYTES = 5 * 1024 * 1024; // 5 MiB

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export type CachedDatasetEntry = {
  readonly manifest: ReleaseManifest;
  readonly bundle: DatasetBundle;
  readonly cachedAt: string;
};

export type DatasetLoadResult = {
  readonly state: DatasetClientState;
  readonly datasetVersion: string | null;
  readonly bundle: DatasetBundle | null;
  readonly manifest: ReleaseManifest | null;
  readonly message: string;
};

export type LoadDatasetOptions = {
  readonly manifestUrl?: string;
  readonly fetchFn?: typeof fetch;
  readonly storage?: StorageLike | null;
  readonly maxBytes?: number;
  readonly now?: () => string;
};

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get("content-type") ?? "";
  return contentType.toLowerCase().includes("application/json");
}

function readCachedEntry(storage: StorageLike | null): CachedDatasetEntry | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(DATASET_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedDatasetEntry>;
    if (!parsed.manifest || !parsed.bundle) return null;
    if (!validateManifest(parsed.manifest).valid) return null;
    if (!validateDatasetBundle(parsed.bundle).valid) return null;
    return {
      manifest: parsed.manifest,
      bundle: parsed.bundle,
      cachedAt: typeof parsed.cachedAt === "string" ? parsed.cachedAt : "",
    };
  } catch {
    return null;
  }
}

function writeCachedEntry(storage: StorageLike | null, entry: CachedDatasetEntry): void {
  if (!storage) return;
  try {
    storage.setItem(DATASET_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Quota or private-browsing errors must not crash calculator flows.
  }
}

function fallbackToCacheOrManual(
  cached: CachedDatasetEntry | null,
  reason: string,
): DatasetLoadResult {
  if (cached) {
    return {
      state: "cached_stale",
      datasetVersion: cached.bundle.dataset_version,
      bundle: cached.bundle,
      manifest: cached.manifest,
      message: `${reason} Using cached release ${cached.bundle.dataset_version}.`,
    };
  }
  return {
    state: "manual_only",
    datasetVersion: null,
    bundle: null,
    manifest: null,
    message: reason,
  };
}

export async function loadDatasetFromManifest(
  options: LoadDatasetOptions = {},
): Promise<DatasetLoadResult> {
  const {
    manifestUrl = DEFAULT_MANIFEST_URL,
    fetchFn = globalThis.fetch,
    storage = typeof window !== "undefined" ? window.localStorage : null,
    maxBytes = DEFAULT_MAX_DATASET_BYTES,
    now = () => new Date().toISOString(),
  } = options;

  const cached = readCachedEntry(storage);

  let manifestResponse: Response;
  try {
    manifestResponse = await fetchFn(manifestUrl, {
      headers: { Accept: "application/json" },
    });
  } catch {
    return fallbackToCacheOrManual(cached, "Offline or network error loading dataset manifest.");
  }

  if (!manifestResponse.ok) {
    return fallbackToCacheOrManual(
      cached,
      `Manifest request failed with HTTP ${manifestResponse.status}.`,
    );
  }

  if (!isJsonResponse(manifestResponse)) {
    return fallbackToCacheOrManual(
      cached,
      "Manifest response was not application/json (rejected possible SPA HTML fallback).",
    );
  }

  let manifestJson: unknown;
  try {
    manifestJson = await manifestResponse.json();
  } catch {
    return fallbackToCacheOrManual(cached, "Manifest response was not valid JSON.");
  }

  if (typeof manifestJson === "object" && manifestJson !== null) {
    const rawMinSchema = (manifestJson as Record<string, unknown>).min_client_schema;
    if (typeof rawMinSchema === "number" && rawMinSchema > SUPPORTED_CLIENT_SCHEMA) {
      return {
        state: "incompatible",
        datasetVersion:
          typeof (manifestJson as Record<string, unknown>).dataset_version === "string"
            ? String((manifestJson as Record<string, unknown>).dataset_version)
            : null,
        bundle: cached?.bundle ?? null,
        manifest: null,
        message: `Dataset requires client schema v${rawMinSchema}; this app supports v${SUPPORTED_CLIENT_SCHEMA}.`,
      };
    }
  }

  const manifestValidation = validateManifest(manifestJson);
  if (!manifestValidation.valid) {
    return fallbackToCacheOrManual(
      cached,
      `Invalid manifest: ${manifestValidation.errors.join("; ")}.`,
    );
  }

  const manifest = manifestJson as ReleaseManifest;

  if (manifest.release_status !== "approved_release" || !manifest.path) {
    return {
      state: "manual_only",
      datasetVersion: manifest.dataset_version,
      bundle: null,
      manifest,
      message: "No approved public dataset release is active. Manual calculator mode is ready.",
    };
  }

  if (!manifest.path.startsWith("/data/releases/")) {
    return fallbackToCacheOrManual(cached, "Blocked non-allowlisted dataset path.");
  }

  if (manifest.byte_length === null || manifest.byte_length > maxBytes) {
    return fallbackToCacheOrManual(
      cached,
      `Dataset byte length exceeds allowed limit (${maxBytes} bytes).`,
    );
  }

  let dataResponse: Response;
  try {
    dataResponse = await fetchFn(manifest.path, {
      headers: { Accept: "application/json" },
    });
  } catch {
    return fallbackToCacheOrManual(cached, "Offline or network error fetching dataset release.");
  }

  if (!dataResponse.ok) {
    return fallbackToCacheOrManual(
      cached,
      `Dataset release request failed with HTTP ${dataResponse.status}.`,
    );
  }

  if (!isJsonResponse(dataResponse)) {
    return fallbackToCacheOrManual(
      cached,
      "Dataset release response was not application/json (rejected possible HTML fallback).",
    );
  }

  let bytes: Uint8Array;
  try {
    const buffer = await dataResponse.arrayBuffer();
    bytes = new Uint8Array(buffer);
  } catch {
    return fallbackToCacheOrManual(cached, "Unable to read dataset release bytes.");
  }

  if (bytes.byteLength > maxBytes || bytes.byteLength !== manifest.byte_length) {
    return fallbackToCacheOrManual(
      cached,
      `Dataset byte length mismatch (expected ${manifest.byte_length}, got ${bytes.byteLength}).`,
    );
  }

  const actualHash = await sha256Hex(bytes);
  if (actualHash !== manifest.sha256) {
    return fallbackToCacheOrManual(cached, "Dataset SHA-256 verification failed.");
  }

  let parsedBundle: unknown;
  try {
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    parsedBundle = JSON.parse(decoded);
  } catch {
    return fallbackToCacheOrManual(cached, "Dataset release was not valid UTF-8 JSON.");
  }

  const bundleValidation = validateDatasetBundle(parsedBundle);
  if (!bundleValidation.valid) {
    return fallbackToCacheOrManual(
      cached,
      `Dataset schema validation failed: ${bundleValidation.errors.join("; ")}.`,
    );
  }

  const bundle = parsedBundle as DatasetBundle;
  writeCachedEntry(storage, { manifest, bundle, cachedAt: now() });

  return {
    state: "official_verified",
    datasetVersion: bundle.dataset_version,
    bundle,
    manifest,
    message: `Loaded verified dataset release ${bundle.dataset_version}.`,
  };
}
