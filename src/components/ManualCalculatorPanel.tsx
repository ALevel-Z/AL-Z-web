import {
  STREAMS,
  SUBJECT_CATALOG,
  filterSubjects,
  formatZ,
  getSubjectByCode,
  type StreamId,
} from "../domain";
import {
  evaluateManualCalculation,
  evaluateTargetMark,
  type SubjectInputRow,
} from "../useCases/calculatorState";

type Props = {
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
  mode,
  stream,
  onStreamChange,
  rows,
  onRowChange,
  targetZ,
  onTargetZChange,
  onReset,
}: Props) {
  const filteredSubjects = filterSubjects({ stream, includeSupplementary: false });
  const manualResult = mode === "calculator" ? evaluateManualCalculation(rows) : null;
  const targetResult = mode === "target" ? evaluateTargetMark(targetZ, rows) : null;

  return (
    <section className="panel" aria-labelledby="calc-heading">
      <div className="panel-header">
        <div>
          <h2 id="calc-heading">
            {mode === "calculator"
              ? "Manual Z-Score Calculator"
              : "Target Z-Score — Required Third Mark"}
          </h2>
          <p className="muted">
            Enter your own verified subject means and standard deviations. Calculations run locally
            in your browser — zero marks leave your device.
          </p>
        </div>
        <div className="badge-row">
          <span className="badge badge-info">User-supplied parameters</span>
          <span className="badge badge-neutral">Eligibility: Not checked</span>
        </div>
      </div>

      <fieldset className="stream-picker">
        <legend>
          Stream filter (navigation shortcut only — does not validate UGC eligibility)
        </legend>
        <div className="chip-row" role="group" aria-label="Stream filter presets">
          {STREAMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={stream === item.id ? "chip chip-active" : "chip"}
              aria-pressed={stream === item.id}
              onClick={() => onStreamChange(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>

      {mode === "target" && (
        <div className="target-input-bar">
          <label htmlFor="target-z-input">
            <strong>Target overall Z-score</strong>
            <span className="hint">Example: 1.8500</span>
          </label>
          <input
            id="target-z-input"
            type="number"
            step="0.0001"
            inputMode="decimal"
            placeholder="e.g. 1.7500"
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
                <span>Subject {idx + 1}</span>
                {isTargetSubject && <span className="badge badge-amber">Solved target</span>}
              </div>

              <label className="field">
                <span>Subject ({SUBJECT_CATALOG.length - 1} main codes)</span>
                <select
                  value={row.code}
                  aria-label={`Subject ${idx + 1} selector`}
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
                  <span>{isTargetSubject ? "Mark (solved)" : "Raw mark (0–100)"}</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    inputMode="decimal"
                    disabled={isTargetSubject}
                    placeholder={isTargetSubject ? "Auto-solved" : "0 – 100"}
                    value={isTargetSubject ? "" : row.mark}
                    onChange={(e) => onRowChange(idx, { mark: e.target.value })}
                  />
                </label>

                <label className="field">
                  <span>Mean μ (0–100)</span>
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
                  <span>SD σ (0–50)</span>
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
          Clear inputs
        </button>
        <span className="muted small">
          General English (13), Common General Test, and GIT are excluded from the 3-subject
          Z-score.
        </span>
      </div>

      <div className="result-region" aria-live="polite">
        {manualResult && manualResult.status === "ready" && (
          <div className="result-card result-ready">
            <div className="result-hero">
              <div>
                <span className="result-label">Overall 3-subject Z-score</span>
                <div className="result-value">{formatZ(manualResult.overallZ)}</div>
              </div>
              <div className="result-meta">
                <span className="badge badge-info">User-supplied parameters</span>
                <p className="small muted">
                  Computed at full precision; displayed to 4 decimal places. Not an official DoE
                  result.
                </p>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Subject</th>
                    <th>Mark</th>
                    <th>Mean (μ)</th>
                    <th>SD (σ)</th>
                    <th>Subject Z</th>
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
            <span className="result-label">Required mark in {targetResult.targetSubjectName}</span>
            <div className="result-value">{targetResult.requiredMark.toFixed(2)} / 100</div>
            <p className="small">
              {targetResult.feasible
                ? "Feasible within [0, 100] under your supplied parameters."
                : "Outside [0, 100] under these supplied parameters. This indicates infeasibility only under the entered parameters, not official exam impossibility."}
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
