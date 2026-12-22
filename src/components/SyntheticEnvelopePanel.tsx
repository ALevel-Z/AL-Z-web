import { useState } from "react";
import {
  SYNTHETIC_FIXTURE_VERSION,
  SYNTHETIC_SCENARIO_PRESETS,
  formatZ,
  getSubjectByCode,
} from "../domain";
import { evaluateSyntheticPreset } from "../useCases/calculatorState";

export function SyntheticEnvelopePanel() {
  const [presetId, setPresetId] = useState(SYNTHETIC_SCENARIO_PRESETS[0]!.id);
  const [marks, setMarks] = useState<[string, string, string]>(["75", "80", "85"]);

  const preset =
    SYNTHETIC_SCENARIO_PRESETS.find((item) => item.id === presetId) ??
    SYNTHETIC_SCENARIO_PRESETS[0]!;
  const result = evaluateSyntheticPreset(preset, marks);

  const updateMark = (index: number, value: string) => {
    setMarks((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
  };

  return (
    <section className="panel" aria-labelledby="synthetic-heading">
      <div className="panel-header">
        <div>
          <h2 id="synthetic-heading">Scenario Envelope Demo (Synthetic Fixture)</h2>
          <p className="muted">{preset.description}</p>
        </div>
        <div className="badge-row">
          <span className="badge badge-amber">Synthetic fixture — NOT official DoE data</span>
          <span className="badge badge-neutral">v{SYNTHETIC_FIXTURE_VERSION}</span>
        </div>
      </div>

      <div className="callout callout-warn" role="note">
        <strong>Transparency notice:</strong> Official contemporary Department of Examinations raw
        means and SDs are not bundled here. This tab uses illustrative synthetic numbers strictly to
        demonstrate how multi-scenario Z-score envelopes work. A scenario envelope is{" "}
        <strong>not</strong> a confidence interval or admission probability.
      </div>

      <div className="chip-row" role="group" aria-label="Synthetic demo presets">
        {SYNTHETIC_SCENARIO_PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === preset.id ? "chip chip-active" : "chip"}
            aria-pressed={item.id === preset.id}
            onClick={() => setPresetId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="subject-grid">
        {preset.subjects.map((sub, idx) => {
          const info = getSubjectByCode(sub.code);
          return (
            <div key={sub.code} className="subject-card">
              <div className="subject-card-title">
                <span>
                  <code>{sub.code}</code> {info?.name ?? sub.code}
                </span>
              </div>
              <label className="field">
                <span>Raw mark (0–100)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  inputMode="decimal"
                  value={marks[idx]}
                  onChange={(e) => updateMark(idx, e.target.value)}
                />
              </label>
              <ul className="scenario-list">
                {sub.scenarios.map((sc) => (
                  <li key={sc.method}>
                    <code>{sc.method}</code>: μ={sc.mean}, σ={sc.sd}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="result-region" aria-live="polite">
        {result.status === "ready" ? (
          <div className="result-card result-ready">
            <div className="envelope-grid">
              <div>
                <span className="result-label">Scenario low</span>
                <div className="result-subvalue">{formatZ(result.minZ)}</div>
              </div>
              <div>
                <span className="result-label">Baseline synthetic Z</span>
                <div className="result-value">{formatZ(result.defaultZ)}</div>
              </div>
              <div>
                <span className="result-label">Scenario high</span>
                <div className="result-subvalue">{formatZ(result.maxZ)}</div>
              </div>
            </div>
            <p className="small muted">
              Fixture version: <code>{SYNTHETIC_FIXTURE_VERSION}</code>. Envelope spans independent
              per-subject minima and maxima across the synthetic scenarios shown above.
            </p>
          </div>
        ) : (
          <div
            className={
              result.status === "invalid"
                ? "result-card result-error"
                : "result-card result-pending"
            }
          >
            <ul>
              {result.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
