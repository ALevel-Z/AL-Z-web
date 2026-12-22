import { useState } from "react";
import type { DatasetLoadResult } from "../data/datasetRepository";
import { STREAMS, SUBJECT_CATALOG, filterSubjects, type StreamId } from "../domain";
import { streamLabelKey, translate, type Locale, type TranslationKey } from "../i18n";

type Props = {
  locale: Locale;
  datasetStatus: DatasetLoadResult;
};

const DATASET_STATE_KEY_MAP: Record<DatasetLoadResult["state"], TranslationKey> = {
  loading: "datasetStateLoading",
  manual_only: "datasetStateManualOnly",
  official_verified: "datasetStateOfficialVerified",
  cached_stale: "datasetStateCachedStale",
  incompatible: "datasetStateIncompatible",
  unavailable: "datasetStateUnavailable",
  experimental: "datasetStateExperimental",
};

export function CatalogAndSourcesPanel({ locale, datasetStatus }: Props) {
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);
  const [query, setQuery] = useState("");
  const [stream, setStream] = useState<StreamId>("all");
  const matches = filterSubjects({ stream, query, includeSupplementary: true });

  return (
    <section className="panel" aria-labelledby="catalog-heading">
      <div className="panel-header">
        <div>
          <h2 id="catalog-heading">{t("catalogHeading")}</h2>
          <p className="muted">{t("catalogDescription")}</p>
        </div>
      </div>

      <div className="provenance-grid">
        <div className="info-box">
          <h3>{t("formulaHeading")}</h3>
          <p className="small">{t("formulaBody")}</p>
          <p className="small muted">{t("formulaExcludedNote")}</p>
        </div>

        <div className="info-box">
          <h3>{t("independenceHeading")}</h3>
          <p className="small">{t("independenceBody")}</p>
          <p className="small muted">
            {t("officialSourcesLabel")}{" "}
            <a href="https://doenets.lk/statistics" target="_blank" rel="noreferrer">
              DoE Statistics
            </a>{" "}
            ·{" "}
            <a href="https://ugc.ac.lk/handbook/" target="_blank" rel="noreferrer">
              UGC Handbooks
            </a>
            .
          </p>
        </div>
      </div>

      <div className="info-box dataset-status-box">
        <div className="badge-row">
          <strong>{t("datasetStatusHeading")}:</strong>
          <span
            className={
              datasetStatus.state === "official_verified"
                ? "badge badge-info"
                : datasetStatus.state === "incompatible"
                  ? "badge badge-amber"
                  : "badge badge-neutral"
            }
          >
            {t(DATASET_STATE_KEY_MAP[datasetStatus.state])}
          </span>
          {datasetStatus.datasetVersion && <code>{datasetStatus.datasetVersion}</code>}
        </div>
        <p className="small muted">{datasetStatus.message}</p>
      </div>

      <div className="catalog-controls">
        <label className="field">
          <span>{t("searchLabel")}</span>
          <input
            type="search"
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        <label className="field">
          <span>{t("filterStreamLabel")}</span>
          <select value={stream} onChange={(e) => setStream(e.target.value as StreamId)}>
            {STREAMS.map((s) => (
              <option key={s.id} value={s.id}>
                {t(streamLabelKey(s.id))}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="small muted">
        {t("showingPrefix")} {matches.length} {t("showingMiddle")} {SUBJECT_CATALOG.length}{" "}
        {t("showingSuffix")}
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t("colCode")}</th>
              <th>{t("colOfficialName")}</th>
              <th>{t("colRole")}</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((subject) => (
              <tr key={subject.code}>
                <td>
                  <code>{subject.code}</code>
                </td>
                <td>{subject.name}</td>
                <td>
                  {subject.role === "supplementary" ? (
                    <span className="badge badge-amber">{t("roleSupplementary")}</span>
                  ) : (
                    <span className="badge badge-neutral">{t("roleMain")}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
