# Spike Boundary Reliability Atlas

I built this numerical diagnostic to ask a narrow question: if the same synthetic pulse falls at different phases of a numerical time grid, can a simulator change its first-spike decision? This project separates stimulus-edge timing from threshold-event localization, instead of simply comparing neuron traces. It was implemented with AI assistance under human direction. It is not a new neuron model, a physiological validation, or a claim of an unprecedented scientific result.

![Measured reliability atlas: exact localization resolves LIF misses; HH classification unchanged on the tested grid](reliability-atlas.png)

The PNG is exported from the measured `reliability-atlas.svg` with Inkscape at 1600 px width; `chart.mjs` regenerates the SVG from `summary.json`.

## Reproduce

Node.js 24.24.0 was used on the cloud CPU. Only standard-library JavaScript is required; no installation, training corpus, external service, saved model, or GPU. Run from this directory:

```sh
node --test hh.test.mjs atlas.test.mjs
node run.mjs
node chart.mjs
node market-example.mjs
```

All values in the CSVs, summary and SVG come from the executed synthetic numerical experiment. `manifest.json` gives the exact verified file hashes (file identity only, not a claim about scientific truth). This original package is released under the MIT License (see `LICENSE`); cited papers and linked third-party projects retain their own rights. `hh.mjs` and `hh.test.mjs` are byte-identical to the original AI-assisted Voltage Twins numerical module/tests created in the same project session; this atlas is a distinct new first-event timing diagnostic built on that core.

## Protocol and evidence

`atlas.mjs` declares a fixed design before the first benchmark execution: 17 LIF and 25 HH amplitudes (including zero, low and high controls), 8 onset-grid phases (0, 1/8, …, 7/8 step), 3 nominal steps (0.025, 0.05, 0.1 ms) and 3 detection methods. Each stimulus is a 4 ms rectangular current pulse. The first event is observed for 18 ms relative to the *delivered* pulse onset. This is a bounded single-neuron synthetic experiment; it neither simulates an ongoing spike train nor estimates a biological threshold.

| Method | Pulse edges | First event |
| --- | --- | --- |
| `naive-grid` | Sampled at grid interval starts; translates both pulse edges by the same delay because pulse duration is a multiple of each dt | At grid endpoint |
| `edge-grid` | Exactly split numerical steps at pulse boundaries | Only at nominal grid endpoint |
| `edge-event` | Same exact pulse-edge split | Analytic LIF crossing inside a segment; linear crossing interpolation for HH between segment endpoints |

The intended pulse begins at relative time zero. The numerical grid begins a fraction of a step before it; LIF starts at rest, and HH starts from a settled zero-input state. The naive method's delivered onset may be delayed by a fraction of dt, but its delivered duration remains exactly 4 ms. I measure latency relative to both the intended and delivered onset so a shifted waveform is not mistaken for integration error. The current density scale is µA/cm²; absolute simulation voltages are mV and time is ms. The LIF parameters are illustrative (rest −65 mV, threshold −50 mV, leak 0.1 mS/cm², capacitance 1 µF/cm²). The HH parameters use the classical convention from the separate `hh.mjs`; spike detection is an upward zero-mV crossing. No direct physical equivalence between these different model mechanisms is asserted.

The reference for LIF is an analytic first-crossing time for this rectangular stimulus, with no reset needed before the first event. The reference for HH uses a separately implemented fourth-order **three-eighths RK rule** (same rate equations and ionic slope, not the candidate's classic RK4 stepping routine) at 0.003125 and 0.0015625 ms, with matching delivered-onset prelude and explicit event localization. Reference classification must agree and spike latency differ by at most 0.01 ms to be labeled resolved. This is a converged numerical comparison, not an exact or independently physiological reference. Out-of-domain/non-finite integration and unresolved references are reported, never counted as a correct classification or silently omitted. Classification is first detected spike within a finite observation window; no spike here is not proof that a neuron cannot fire.

## Actual results

**3,024 cases, 714 matched reference configurations, no unresolved references or failed candidate integrations on this grid.** The largest nested HH fine-reference latency difference was approximately 0.00000309 ms. All observed first-event timing errors below compare against the relevant model reference, not against measured neurons.

| Model and dt | `naive-grid` missed | `edge-grid` missed | `edge-event` missed |
| --- | ---: | ---: | ---: |
| LIF 0.025 ms | 0 | 7 | 0 |
| LIF 0.05 ms | 0 | 10 | 0 |
| LIF 0.1 ms | 0 | 16 | 0 |
| HH 0.025 ms | 0 | 0 | 0 |
| HH 0.05 ms | 0 | 0 | 0 |
| HH 0.1 ms | 0 | 0 | 0 |

No false-spike cases were observed. Each LIF method/timestep contains 136 cases, each HH method/timestep 200. LIF edge-grid classification varied with phase at amplitude 4.55 for 0.025 ms; 4.55 and 4.56 for 0.05 ms; and 4.55, 4.56 and 4.57 for 0.1 ms. All 33 misses are near the pulse-ending threshold: the voltage can exceed threshold briefly before the pulse ends, then fall below threshold before the nominal grid sample. Aligned edges plus analytic event localization eliminated these misses on the declared LIF grid. Naive sampling shifted the pulse but did not lose LIF classification on this finite phase/duration-aligned design, so the result is **not** that edge alignment alone improves reliability.

At 0.1 ms, the worst HH absolute latency error conditional on candidate and reference both spiking was 0.098769 ms (naive grid relative to delivered onset), 0.098942 ms (edge grid) and 0.003976 ms (edge event). Relative to intended onset, naive error reached 0.186269 ms. For LIF the localized timing error was at most approximately 1.91e−14 ms across the grid, consistent with floating-point arithmetic; HH localization was approximate, and it did not improve classification because there were no observed HH classification disagreements here. Within-phase spreads and paired per-condition disagreement counts are in `summary.json`; they describe a deterministic sensitivity grid, not independent replicates, confidence intervals or statistical significance.

The result is a controlled illustration of the distinction between an integration method, a pulse scheduler and an event detector. It is not a guarantee outside these parameter ranges. Short pulses, different initial states, thresholds, observation windows, stiff trajectories, fractional-duration pulses and different equation conventions may change the result. HH validation covers only the chosen model and first event; earlier termination means these tests do not validate long post-spike trajectories. No clinical, biological, trading, accuracy or performance claims are made.

## Separate synthetic quote-event illustration

`market-example.mjs` maps an invented quote movement of +10 integer ticks to an illustrative LIF pulse via an arbitrary gain (0.455). Quote levels 100000 → 100010 → 100000 are entirely fabricated; no actual currency, prices, broker, order, strategy, or forecast is involved. It is a toy neuron-based threshold alert, not a predictive model. The gain was deliberately selected to place the pulse near the studied LIF boundary. At 0.1 ms across eight onset phases, naive grid and edge-event methods each gave 8/8 alerts; edge-grid-only gave 1/8. The same timestamp/grid reliability phenomenon can affect an abstract alert detector. All fabricated inputs and outputs are in `market-example.json` and `market-example.csv`. These numbers do not evaluate market prediction or investment performance.

## Files

- `atlas.mjs`, `hh.mjs`: numerical experiment and reusable classical HH implementation.
- `atlas.test.mjs`, `hh.test.mjs`: deterministic numerical and validation tests.
- `run.mjs`: data generation; `measurements.csv` case-level outcomes, `references.csv` reference outcomes, `summary.json` condition/paired results.
- `chart.mjs`, `reliability-atlas.svg`, `reliability-atlas.png`: measured chart renderer, figure and PNG export.
- `market-example.mjs`, `market-example.json`, `market-example.csv`: separate artificial quote-event demonstration.
- `manifest.json`: exact artifact hashes and verification context.
- `LICENSE`: MIT license for this original package.

## Prior work and scope

Numerical sensitivity of HH action-potential latency near threshold was studied decades ago: [On numerical integration of the Hodgkin and Huxley equations for a membrane action potential (1974)](https://doi.org/10.1016/0022-5193(74)90054-X). Exact subthreshold integration with off-grid spike localization is established in [Morrison et al. (2007)](https://doi.org/10.1162/neco.2007.19.1.47) and [Hanuschkin et al. (2010)](https://pmc.ncbi.nlm.nih.gov/articles/PMC2965048/). The HH equation background is [Hodgkin & Huxley (1952)](https://doi.org/10.1113/jphysiol.1952.sp004764); see also the [LIF introduction](https://neuronaldynamics.epfl.ch/online/Ch1.S3.html) and [HH introduction](https://neuronaldynamics.epfl.ch/online/Ch2.S2.html). A public implementation already provides LIF/HH comparisons, threshold localization and time-step convergence ([neuron-dynamics](https://github.com/nimaazamii/neuron-dynamics)). This project does not copy code or claim novelty for those methods. Its specific contribution is the small reproducible phase-and-boundary classification atlas, with separated scheduler/event detector and explicit failure accounting.
