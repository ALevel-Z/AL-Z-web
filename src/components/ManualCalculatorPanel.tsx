import {
  STREAMS,
  SUBJECT_CATALOG,
  filterSubjects,
  formatZ,
  getSubjectByCode,
  type StreamId,
} from "../domain";
import { streamLabelKey, translate, type Locale } from "../i18n";
import {
  evaluateManualCalculation,
  evaluateTargetMark,
  type SubjectInputRow,
} from "../useCases/calculatorState";

type Props = {
  locale: Locale;
  mode: "calculator" | "target";
  stream: StreamId;
  onStreamChange: (stream: StreamId) => void;
  rows: readonly SubjectInputRow[];
  onRowChange: (index: number, patch: Partial<SubjectInputRow>) => void;
  targetZ: string;
  onTargetZChange: (value: string) => void;
  onReset: () => void;
};

export function ManualCalculatorPanel({
  locale,
  mode,
  stream,
  onStreamChange,
  rows,
  onRowChange,
  targetZ,
  onTargetZChange,
  onReset,
}: Props) {
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);
  const filteredSubjects = filterSubjects({ stream, includeSupplementary: false });
  const manualResult = mode === "calculator" ? evaluateManualCalculation(rows) : null;
  const targetResult = mode === "target" ? evaluateTargetMark(targetZ, rows) : null;

  return (
    <section className="panel" aria-labelledby="calc-heading">
      <div className="panel-header">
        <div>
          <h2 id="calc-heading">{mode === "calculator" ? t("calcHeading") : t("targetHeading")}</h2>
          <p className="muted">
            {mode === "calculator" ? t("calcDescription") : t("targetDescription")}
          </p>
        </div>
        <div className="badge-row">
          <span className="badge badge-info">{t("badgeUserSupplied")}</span>
          <span className="badge badge-neutral">{t("badgeEligibilityNotChecked")}</span>
        </div>
      </div>

      <fieldset className="stream-picker">
        <legend>{t("streamLegend")}</legend>
        <div className="chip-row" role="group" aria-label={t("streamGroupLabel")}>
          {STREAMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={stream === item.id ? "chip chip-active" : "chip"}
              aria-pressed={stream === item.id}
              onClick={() => onStreamChange(item.id)}
            >
              {t(streamLabelKey(item.id))}
            </button>
          ))}
        </div>
      </fieldset>

      {mode === "target" && (
        <div className="target-input-bar">
          <label htmlFor="target-z-input">
            <strong>{t("targetZLabel")}</strong>
            <span className="hint">{t("targetZHint")}</span>
          </label>
          <input
            id="target-z-input"
            type="number"
            step="0.0001"
            inputMode="decimal"
            placeholder={t("targetZPlaceholder")}
            value={targetZ}
            onChange={(e) => onTargetZChange(e.target.value)}
          />
        </div>
      )}

      <div className="subject-grid">
        {rows.map((row, idx) => {
          const isTargetSubject = mode === "target" && idx === 2;
          const currentSubject = getSubjectByCode(row.code);
          const options =
            currentSubject && !filteredSubjects.some((s) => s.code === currentSubject.code)
              ? [currentSubject, ...filteredSubjects]
              : filteredSubjects;

          return (
            <div key={idx} className="subject-card">
              <div className="subject-card-title">
                <span>
                  {t("subjectLabel")} {idx + 1}
                </span>
                {isTargetSubject && (
                  <span className="badge badge-amber">{t("solvedTargetBadge")}</span>
                )}
              </div>

              <label className="field">
                <span>
                  {t("subjectCodeCountPrefix")}
                  {SUBJECT_CATALOG.length - 1}
                  {t("subjectCodeCountSuffix")}
                </span>
                <select
                  value={row.code}
                  aria-label={`${t("subjectLabel")} ${idx + 1}`}
                  onChange={(e) => onRowChange(idx, { code: e.target.value })}
                >
                  {options.map((subject) => (
                    <option key={subject.code} value={subject.code}>
                      {subject.code} — {subject.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="numeric-row">
                <label className="field">
                  <span>{isTargetSubject ? t("markSolvedLabel") : t("markLabel")}</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    inputMode="decimal"
                    disabled={isTargetSubject}
                    placeholder={isTargetSubject ? t("markAutoSolved") : t("markPlaceholder")}
                    value={isTargetSubject ? "" : row.mark}
                    onChange={(e) => onRowChange(idx, { mark: e.target.value })}
                  />
                </label>

                <label className="field">
                  <span>{t("meanLabel")}</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="e.g. 42.5"
                    value={row.mean}
                    onChange={(e) => onRowChange(idx, { mean: e.target.value })}
                  />
                </label>

                <label className="field">
                  <span>{t("sdLabel")}</span>
                  <input
                    type="number"
                    min="0.01"
                    max="50"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="e.g. 16.5"
                    value={row.sd}
                    onChange={(e) => onRowChange(idx, { sd: e.target.value })}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <div className="action-bar">
        <button type="button" className="btn-secondary" onClick={onReset}>
          {t("clearInputs")}
        </button>
        <span className="muted small">{t("excludedSubjectsNote")}</span>
      </div>

      <div className="result-region" aria-live="polite">
        {manualResult && manualResult.status === "ready" && (
          <div className="result-card result-ready">
            <div className="result-hero">
              <div>
                <span className="result-label">{t("overallZLabel")}</span>
                <div className="result-value">{formatZ(manualResult.overallZ)}</div>
              </div>
              <div className="result-meta">
                <span className="badge badge-info">{t("badgeUserSupplied")}</span>
                <p className="small muted">{t("resultPrecisionNote")}</p>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t("colCode")}</th>
                    <th>{t("colSubject")}</th>
                    <th>{t("colMark")}</th>
                    <th>{t("colMean")}</th>
                    <th>{t("colSd")}</th>
                    <th>{t("colSubjectZ")}</th>
                  </tr>
                </thead>
                <tbody>
                  {manualResult.subjects.map((s) => (
                    <tr key={s.code}>
                      <td>
                        <code>{s.code}</code>
                      </td>
                      <td>{s.name}</td>
                      <td>{s.mark}</td>
                      <td>{s.moment.mean}</td>
                      <td>{s.moment.sd}</td>
                      <td>
                        <strong>{formatZ(s.z)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {manualResult && manualResult.status !== "ready" && (
          <div
            className={
              manualResult.status === "invalid"
                ? "result-card result-error"
                : "result-card result-pending"
            }
          >
            <ul>
              {manualResult.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {targetResult && targetResult.status === "ready" && (
          <div
            className={
              targetResult.feasible ? "result-card result-ready" : "result-card result-warn"
            }
          >
            <span className="result-label">
              {t("requiredMarkLabel")} {targetResult.targetSubjectName}
            </span>
            <div className="result-value">{targetResult.requiredMark.toFixed(2)} / 100</div>
            <p className="small">
              {targetResult.feasible ? t("feasibleNote") : t("infeasibleNote")}
            </p>
          </div>
        )}

        {targetResult && targetResult.status !== "ready" && (
          <div
            className={
              targetResult.status === "invalid"
                ? "result-card result-error"
                : "result-card result-pending"
            }
          >
            <ul>
              {targetResult.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
