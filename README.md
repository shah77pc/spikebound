# Spike Boundary Reliability Atlas

Can the phase of a synthetic pulse relative to a numerical time grid change a neuron's first-spike decision? This atlas tests that question by separating pulse-edge scheduling from event detection in leaky integrate-and-fire (LIF) and Hodgkin–Huxley (HH) models.

![Two-panel reliability atlas: LIF missed spikes and HH timing error](docs/presentation/reliability-atlas.svg)

The left panel counts missed LIF spikes among 136 cases per method and step. The right panel shows maximum absolute HH first-spike latency error in milliseconds relative to **delivered** pulse onset, **only where both candidate and reference spiked**. HH had no classification disagreements on this grid. The [original SVG](reliability-atlas.svg) and [PNG](reliability-atlas.png) remain available; the new chart is generated from `summary.json` by [its source](docs/presentation/chart.mjs).

## Classification boundary and event localization

`atlas.mjs` declares the fixed design used for this benchmark: 17 LIF and 25 HH amplitudes, eight onset-grid phases, three nominal steps (0.025, 0.05, 0.1 ms), and three methods. Every stimulus is a 4 ms rectangular current pulse; detection covers 18 ms from its delivered onset. Zero, low and high amplitudes are included.

| Method | Pulse edges | First event |
| --- | --- | --- |
| `naive-grid` | Sample at grid interval starts | Grid endpoint |
| `edge-grid` | Split steps at pulse boundaries | Nominal grid endpoint |
| `edge-event` | Split steps at pulse boundaries | Analytic LIF crossing within a segment; linear HH crossing interpolation |

The nominal grid begins a fraction of a step before the intended pulse onset. Naive sampling can delay both edges, while preserving the 4 ms delivered duration on this grid. Latencies are recorded relative to both intended and delivered onset. LIF starts at rest (−65 mV) with a −50 mV threshold, 0.1 mS/cm² leak and 1 µF/cm² capacitance. HH starts from a settled zero-input state; an upward zero-mV crossing marks its first spike. Current density is in µA/cm² and time in ms.

### Analytic LIF pulse boundary

For the LIF model starting at rest under a constant pulse, let $V_\infty=V_\mathrm{rest}+I/g$. Its voltage is

$$
V(t)=V_\infty+(V_\mathrm{rest}-V_\infty)e^{-gt/C}.
$$

A first crossing by the 4 ms pulse end requires

$$
I\geq I_\min=
\frac{g(V_\mathrm{th}-V_\mathrm{rest})}
{1-e^{-g(4\,\mathrm{ms})/C}}
\approx 4.549867\;\mu\mathrm{A}/\mathrm{cm}^{2}.
$$

At the tested amplitude 4.55 µA/cm², the analytic crossing occurs about 0.000144 ms before the pulse ends. A grid-endpoint detector can miss it when voltage falls below threshold before its next sample. The measured misses by step are shown in the measured atlas table.

The LIF reference is its analytic first-crossing time. The HH reference uses a separately implemented fourth-order three-eighths Runge–Kutta rule at 0.003125 and 0.0015625 ms, matching the delivered-onset prelude and localizing the crossing. A reference is resolved when classifications agree and spike times differ by at most 0.01 ms. Unresolved references and failed integrations are accounted for separately. This is a converged numerical reference for the chosen equations, not a physiological measurement.

## Measured atlas

The run produced **3,024 deterministic cases** and **714 matched reference configurations**, with no unresolved references or failed candidate integrations. The largest nested HH reference latency difference was about 0.00000309 ms. Each LIF method and step has 136 cases; each HH method and step has 200.

| Model and step | `naive-grid` missed | `edge-grid` missed | `edge-event` missed |
| --- | ---: | ---: | ---: |
| LIF 0.025 ms | 0 | 7 | 0 |
| LIF 0.05 ms | 0 | 10 | 0 |
| LIF 0.1 ms | 0 | 16 | 0 |
| HH 0.025 ms | 0 | 0 | 0 |
| HH 0.05 ms | 0 | 0 | 0 |
| HH 0.1 ms | 0 | 0 | 0 |

No false spikes were observed. The 33 LIF misses occur near the pulse-ending threshold: voltage can cross the threshold and fall back before a nominal grid sample. Analytic event localization recovered all 33 on this grid. Naive sampling shifted the pulse but produced no LIF classification misses here, so edge alignment alone did not improve classification. HH classification did not differ among methods on the tested grid.

At 0.1 ms, the worst HH absolute latency errors relative to delivered onset, conditional on both candidate and reference spiking, were 0.098769 ms for naive grid, 0.098942 ms for edge grid, and 0.003976 ms for edge event. The naive method's worst error relative to intended onset was 0.186269 ms. Localized LIF error was at most about 1.91e−14 ms. `summary.json` also gives phase spreads and paired disagreements.

These are deterministic first-event outcomes for the stated models, amplitudes, pulse, and observation window. They do not measure biological fidelity or establish behavior for other thresholds, waveforms, initial states, or long post-spike trajectories.

## Timestamp example

`market-example.mjs` maps simulated quote levels 100000 → 100010 → 100000 to an illustrative LIF threshold alert. An arbitrary gain of 0.455 places the +10 tick pulse near the measured LIF boundary. At 0.1 ms across eight onset phases, naive grid and edge event each yield 8/8 alerts; edge grid yields 1/8. The inputs and outputs are in `market-example.json` and `market-example.csv`. This example tests timestamp sensitivity, not market prediction or investment performance.

## Run

Node.js 24.24.0 was used for the reported results. The code uses only the JavaScript standard library.

```sh
node --test hh.test.mjs atlas.test.mjs
node run.mjs
node chart.mjs
node docs/presentation/chart.mjs
node market-example.mjs
```

`run.mjs` writes case-level `measurements.csv`, reference-level `references.csv`, and `summary.json`. `manifest.json` records file hashes. The package is MIT licensed; the cited research and linked projects retain their own rights.

## Background

Numerical sensitivity of HH spike latency near threshold was studied in [a 1974 integration study](https://doi.org/10.1016/0022-5193(74)90054-X). Off-grid spike localization appears in [Morrison et al. (2007)](https://doi.org/10.1162/neco.2007.19.1.47) and [Hanuschkin et al. (2010)](https://pmc.ncbi.nlm.nih.gov/articles/PMC2965048/). For model equations, see [Hodgkin and Huxley (1952)](https://doi.org/10.1113/jphysiol.1952.sp004764) and the [LIF](https://neuronaldynamics.epfl.ch/online/Ch1.S3.html) and [HH](https://neuronaldynamics.epfl.ch/online/Ch2.S2.html) introductions. [neuron-dynamics](https://github.com/nimaazamii/neuron-dynamics) also implements LIF/HH comparisons and convergence checks. This atlas contributes a reproducible phase-and-boundary classification grid with separate scheduler and detector choices and explicit failure accounting.
