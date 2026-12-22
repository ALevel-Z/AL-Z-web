import { useState } from "react";
import { STREAMS, SUBJECT_CATALOG, filterSubjects, type StreamId } from "../domain";

export function CatalogAndSourcesPanel() {
  const [query, setQuery] = useState("");
  const [stream, setStream] = useState<StreamId>("all");
  const matches = filterSubjects({ stream, query, includeSupplementary: true });

  return (
    <section className="panel" aria-labelledby="catalog-heading">
      <div className="panel-header">
        <div>
          <h2 id="catalog-heading">Subject Catalog (62 Codes) &amp; Data Provenance</h2>
          <p className="muted">
            Complete union catalog of Sri Lankan G.C.E. A/L subject codes and official reference
            links.
          </p>
        </div>
      </div>

      <div className="provenance-grid">
        <div className="info-box">
          <h3>Formula &amp; Scope</h3>
          <p className="small">
            For each main subject: <code>z = (mark - μ) / σ</code>. Overall Z-score is the
            arithmetic mean of three approved main subjects from the same sitting:{" "}
            <code>Z = (z₁ + z₂ + z₃) / 3</code>.
          </p>
          <p className="small muted">
            General English (<code>13</code>), Common General Test (minimum 30% for UGC general
            eligibility), and General Information Technology (GIT) are separate and excluded from
            the three-subject Z-score.
          </p>
        </div>

        <div className="info-box">
          <h3>Independence &amp; Privacy</h3>
          <p className="small">
            AL-Z is an independent student-built open-source tool. It is <strong>not</strong>{" "}
            affiliated with the Department of Examinations (DoE) or the University Grants Commission
            (UGC), and makes no university admission guarantees.
          </p>
          <p className="small muted">
            Zero marks or exam index numbers are collected or sent over the network. Official
            sources:{" "}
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

      <div className="catalog-controls">
        <label className="field">
          <span>Search by code or subject name</span>
          <input
            type="search"
            placeholder="e.g. 10, Physics, 25A, Sinhala..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Filter by stream</span>
          <select value={stream} onChange={(e) => setStream(e.target.value as StreamId)}>
            {STREAMS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="small muted">
        Showing {matches.length} of {SUBJECT_CATALOG.length} official codes.
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Official English Subject Name</th>
              <th>Role</th>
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
                    <span className="badge badge-amber">Supplementary (not in Z-score)</span>
                  ) : (
                    <span className="badge badge-neutral">Main candidate</span>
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
