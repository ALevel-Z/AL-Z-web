/**
 * Clearly labelled synthetic fixture scenarios for development and UI testing.
 * These are NOT official DoE statistics and NOT research estimates from AL-Z-docs.
 */

import type { ScenarioMoment } from "./dataset";

export type SyntheticScenarioPreset = {
  readonly id: string;
  readonly label: string;
  readonly streamLabel: string;
  readonly description: string;
  readonly subjects: readonly [
    { readonly code: string; readonly scenarios: readonly ScenarioMoment[] },
    { readonly code: string; readonly scenarios: readonly ScenarioMoment[] },
    { readonly code: string; readonly scenarios: readonly ScenarioMoment[] },
  ];
};

export const SYNTHETIC_FIXTURE_VERSION = "0.1.0-synthetic-fixture";

export const SYNTHETIC_SCENARIO_PRESETS: readonly SyntheticScenarioPreset[] = [
  {
    id: "synthetic-physical-science",
    label: "Synthetic Physical Science example",
    streamLabel: "Physical Science",
    description:
      "Illustrative synthetic parameters only (not official DoE data) to demonstrate scenario envelopes.",
    subjects: [
      {
        code: "10",
        scenarios: [
          { method: "synthetic_baseline", mean: 40, sd: 20 },
          { method: "synthetic_alt_tight", mean: 44, sd: 18 },
        ],
      },
      {
        code: "01",
        scenarios: [
          { method: "synthetic_baseline", mean: 38, sd: 15 },
          { method: "synthetic_alt_wide", mean: 42, sd: 18 },
        ],
      },
      {
        code: "02",
        scenarios: [
          { method: "synthetic_baseline", mean: 45, sd: 18 },
          { method: "synthetic_alt_shifted", mean: 48, sd: 16 },
        ],
      },
    ],
  },
  {
    id: "synthetic-commerce",
    label: "Synthetic Commerce example",
    streamLabel: "Commerce",
    description:
      "Illustrative synthetic parameters only (not official DoE data) for Commerce stream demo.",
    subjects: [
      {
        code: "33",
        scenarios: [
          { method: "synthetic_baseline", mean: 50, sd: 20 },
          { method: "synthetic_alt", mean: 53, sd: 18 },
        ],
      },
      {
        code: "32",
        scenarios: [
          { method: "synthetic_baseline", mean: 52, sd: 16 },
          { method: "synthetic_alt", mean: 49, sd: 18 },
        ],
      },
      {
        code: "21",
        scenarios: [
          { method: "synthetic_baseline", mean: 48, sd: 19 },
          { method: "synthetic_alt", mean: 51, sd: 17 },
        ],
      },
    ],
  },
];
