import { useEffect, useState } from "react";
import { CatalogAndSourcesPanel } from "./components/CatalogAndSourcesPanel";
import { ManualCalculatorPanel } from "./components/ManualCalculatorPanel";
import { SyntheticEnvelopePanel } from "./components/SyntheticEnvelopePanel";
import { loadDatasetFromManifest, type DatasetLoadResult } from "./data/datasetRepository";
import { STREAMS, type StreamId } from "./domain";
import { LOCALE_OPTIONS, translate, useLocale } from "./i18n";
import { createDefaultRows, type SubjectInputRow } from "./useCases/calculatorState";

type ActiveTab = "calculator" | "target" | "scenarios" | "catalog";

const STORAGE_KEY = "alz.manualInputs.v1";

function loadSavedState(): {
  optIn: boolean;
  stream: StreamId;
  rows: SubjectInputRow[];
  targetZ: string;
} {
  const fallback = {
    optIn: false,
    stream: "physical_science" as StreamId,
    rows: createDefaultRows(["10", "01", "02"]),
    targetZ: "",
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<typeof fallback>;
    if (Array.isArray(parsed.rows) && parsed.rows.length === 3) {
      return {
        optIn: true,
        stream: parsed.stream ?? fallback.stream,
        rows: parsed.rows,
        targetZ: typeof parsed.targetZ === "string" ? parsed.targetZ : "",
      };
    }
  } catch {
    // Ignore malformed or unavailable localStorage; continue cleanly offline.
  }
  return fallback;
}

export function App() {
  const [locale, setLocale] = useLocale();
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  const initial = loadSavedState();
  const [activeTab, setActiveTab] = useState<ActiveTab>("calculator");
  const [stream, setStream] = useState<StreamId>(initial.stream);
  const [rows, setRows] = useState<SubjectInputRow[]>(initial.rows);
  const [targetZ, setTargetZ] = useState<string>(initial.targetZ);
  const [saveLocally, setSaveLocally] = useState<boolean>(initial.optIn);
  const [datasetStatus, setDatasetStatus] = useState<DatasetLoadResult>({
    state: "loading",
    datasetVersion: null,
    bundle: null,
    manifest: null,
    message: "Checking static dataset manifest...",
  });

  useEffect(() => {
    let active = true;
    void loadDatasetFromManifest().then((result) => {
      if (active) {
        setDatasetStatus(result);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      if (saveLocally) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ stream, rows, targetZ }));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Storage may be disabled in private browsing; never block calculation.
    }
  }, [saveLocally, stream, rows, targetZ]);

  const handleStreamChange = (nextStream: StreamId) => {
    setStream(nextStream);
    const preset = STREAMS.find((item) => item.id === nextStream);
    if (preset?.defaultCodes) {
      setRows((prev) =>
        preset.defaultCodes!.map((code, idx) => ({
          code,
          mark: prev[idx]?.mark ?? "",
          mean: prev[idx]?.mean ?? "",
          sd: prev[idx]?.sd ?? "",
        })),
      );
    }
  };

  const handleRowChange = (index: number, patch: Partial<SubjectInputRow>) => {
    setRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  };

  const handleReset = () => {
    setRows((prev) => prev.map((row) => ({ ...row, mark: "", mean: "", sd: "" })));
    setTargetZ("");
  };

  const handleClearLocalData = () => {
    setSaveLocally(false);
    handleReset();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <div>
            <div className="brand-line">
              <span className="brand-mark" aria-hidden="true">
                AL-Z
              </span>
              <h1>{t("appTitle")}</h1>
            </div>
            <p className="header-sub">{t("appSubtitle")}</p>
          </div>
          <div className="header-actions">
            <div className="lang-switcher" role="group" aria-label={t("languageGroupLabel")}>
              {LOCALE_OPTIONS.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  className={locale === option.code ? "lang-btn lang-btn-active" : "lang-btn"}
                  aria-pressed={locale === option.code}
                  onClick={() => setLocale(option.code)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="privacy-controls">
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={saveLocally}
                  onChange={(e) => setSaveLocally(e.target.checked)}
                />
                <span>{t("rememberInputs")}</span>
              </label>
              <button type="button" className="btn-ghost" onClick={handleClearLocalData}>
                {t("clearLocalData")}
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="tab-nav" aria-label="Primary sections">
        <div className="container tab-list" role="tablist">
          {(
            [
              ["calculator", t("tabCalculator")],
              ["target", t("tabTarget")],
              ["scenarios", t("tabScenarios")],
              ["catalog", t("tabCatalog")],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={activeTab === id ? "tab tab-active" : "tab"}
              onClick={() => setActiveTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      <main className="container main-content">
        {locale !== "en" && (
          <div className="callout callout-info" role="note">
            {t("draftTranslationNotice")}
          </div>
        )}
        {(activeTab === "calculator" || activeTab === "target") && (
          <ManualCalculatorPanel
            locale={locale}
            mode={activeTab}
            stream={stream}
            onStreamChange={handleStreamChange}
            rows={rows}
            onRowChange={handleRowChange}
            targetZ={targetZ}
            onTargetZChange={setTargetZ}
            onReset={handleReset}
          />
        )}
        {activeTab === "scenarios" && <SyntheticEnvelopePanel locale={locale} />}
        {activeTab === "catalog" && (
          <CatalogAndSourcesPanel locale={locale} datasetStatus={datasetStatus} />
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>{t("footerLeft")}</span>
          <span>
            {t("footerRight")}
            {datasetStatus.datasetVersion ? ` · ${datasetStatus.datasetVersion}` : ""}
          </span>
        </div>
      </footer>
    </div>
  );
}
