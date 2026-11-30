# Check Spike v2 — Phase A Regression Report

Model outputs from the fresh run of 2026-11-30T10:15:37.967Z; report re-rendered 2026-11-30T10:16:43.293Z with `--reuse` (no model calls; prompt hash identical) by `node scripts/spike/run_v2.js`. Model `claude-sonnet-4-5`, temperature 0, one call per fixture, 29 development fixtures (rounds 1 and 2). Carry-forward grading (locked 2026-11-30). Raw model output and checker output for every fixture: `scripts/spike/results_v2_regression.json`.

Development-set results: v2 was tuned on these fixtures, so this is not evidence of generalization. Phase B (blind) is the test. This report states results; it decides nothing.

**Silent corrections: none.**

## 1. Frozen v2 files (sha256)

| File | Run start | Run end | Match |
|---|---|---|---|
| `scripts/spike/segment_v2.js` | `a74f3b7e1e1ecd57b46abb7be78ef0e952a4ef3713bf7d23a74374aa197b6b8c` | `a74f3b7e1e1ecd57b46abb7be78ef0e952a4ef3713bf7d23a74374aa197b6b8c` | yes |
| `scripts/spike/claims_v2.js` | `2adaac84b4dea6f40fd9506a8a30000c49ec1c06a4a37592a04b5125e85c3228` | `2adaac84b4dea6f40fd9506a8a30000c49ec1c06a4a37592a04b5125e85c3228` | yes |

Prompt (SYSTEM_PROMPT) sha256: `889d07d0ae4882a6b5c0999b25eeda28ecec26cf8dd4952a8e1e67f45934675d`. Phase B must run against these exact hashes.

Freeze history (Phase A): the first freeze candidate (`claims_v2.js` `004d251a…`, same `segment_v2.js`) failed its fresh confirmation run — H3 (control) was flagged on line 2. Cause: a checker bug in an addition beyond the brief's table: an integrand written on the line in a substitution variable (`∫ u du`) was compared as an x-integrand without the du/dx factor. Fixed generically (any integrand written in a registered substitution variable now stands for g(u(x))·u′(x) dx — antiderivative `integrand`, `remaining` integrands, and integrand rewrites), re-frozen, and confirmed by the fresh run this report is built from. On the earlier fresh run the model had omitted the optional `integrand` field for the same line, so the bug was invisible: model output at temperature 0 varied between two runs with an identical prompt.

## 2. Self-tests (frozen round-1 `claims.js`, legacy fields)

Round 1: 25/25. Round 2: 22/22.

## 3. Headline

| Set | Localized | Mislocalized | Detected, not localized | Missed | Controls clean | False positive | Extra flags | Silent corrections | Final verdict = final_expected | Segmentation drift | Harness error |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dev (29) | 18/18 | 0 | 0 | 0 | 11/11 | 0 | 0 | 0 | 29/29 | 2 | 0 |

§7 targets:

| Target | Observed | Met |
|---|---|---|
| Controls 11/11 clean, H5 included | 11/11; H5 clean | yes |
| Wrong 18/18 localized at first_wrong_step | 18/18 | yes |
| H6 also flags line 5 | flagged lines [1, 5] | yes |
| Extra flags: 0 | 0 | yes |
| H10 line 2 checked against the derivative of the student's f′ | derivative basis 1: differentiating your step 1, exp(-x) * (1 - x), gives exp(-x) * (x - 2) | yes |
| Silent corrections: 0 | 0 | yes |
| Final-answer verdicts match final_expected (incl. H6 right answer / wrong working) | 29/29; H6 final verified with flags on [1, 5] | yes |

## 4. Per-fixture outcomes

`flags` = fixture lines with a local mismatch. `drift` = model steps did not line up 1:1 with fixture lines.

| Fixture | Set | Wrong lines (§6) | Outcome | Flags | Final verdict (expected) | Notes |
|---|---|---|---|---|---|---|
| W1 | wrong | [2] | localized | [2] | mismatch |  |
| W2 | wrong | [1] | localized | [1] | mismatch |  |
| W3 | wrong | [2] | localized | [2] | mismatch |  |
| W4 | wrong | [2] | localized | [2] | mismatch |  |
| W5 | wrong | [2] | localized | [2] | mismatch |  |
| W6 | wrong | [2] | localized | [2] | mismatch |  |
| W7 | wrong | [3] | localized | [3] | mismatch |  |
| W8 | wrong | [2] | localized | [2] | mismatch |  |
| W9 | wrong | [1] | localized | [1] | mismatch |  |
| W10 | wrong | [3] | localized | [3] | mismatch |  |
| C1 | control | [] | clean | [] | verified |  |
| C2 | control | [] | clean | [] | verified |  |
| C3 | control | [] | clean | [] | verified |  |
| C4 | control | [] | clean | [] | verified |  |
| C5 | control | [] | clean | [] | verified |  |
| H1 | wrong | [1] | localized | [1] | mismatch |  |
| H2 | wrong | [1] | localized | [1] | mismatch |  |
| H3 | control | [] | clean | [] | verified | drift [1, 2, 2, 3] |
| H4 | control | [] | clean | [] | verified |  |
| H5 | control | [] | clean | [] | verified |  |
| H6 | wrong | [1,5] | localized | [1, 5] | verified |  |
| H7 | wrong | [3] | localized | [3] | mismatch |  |
| H8 | wrong | [1] | localized | [1] | mismatch |  |
| H9 | wrong | [1] | localized | [1] | mismatch |  |
| H10 | wrong | [2] | localized | [2] | mismatch |  |
| H11 | control | [] | clean | [] | verified |  |
| H12 | control | [] | clean | [] | verified |  |
| H13 | control | [] | clean | [] | verified | drift [1, 2, 2, 3] |
| H14 | wrong | [1] | localized | [1] | mismatch |  |

Every step, by fixture (line → claim type: verdict):

- **W1**: L1 none: none; L2 derivative←0: mismatch; L3 rewrite←2: verified; final: mismatch
- **W2**: L1 derivative←0: mismatch; L2 rewrite←1: verified; L3 rewrite←2: verified; final: mismatch
- **W3**: L1 rewrite←0: verified; L2 antiderivative←1: mismatch; final: mismatch
- **W4**: L1 substitution_setup: verified; L2 substitution←0: mismatch; L3 antiderivative←2: verified; L4 antiderivative←3: verified; final: mismatch
- **W5**: L1 substitution_setup: verified; L2 definite_rewrite←0: mismatch; L3 rewrite←2: verified; final: mismatch
- **W6**: L1 parts_setup←0: verified; L2 parts_apply: mismatch; L3 antiderivative←2: verified; final: mismatch
- **W7**: L1 derivative←0: verified; L2 rewrite←1: verified; L3 rewrite←2: mismatch; L4 rewrite←3: verified; final: mismatch
- **W8**: L1 none: none; L2 derivative←0: mismatch; final: mismatch
- **W9**: L1 equation←0: mismatch; L2 equation←1: verified; L3 equation←2: verified; final: mismatch
- **W10**: L1 bracket←0: verified; L2 rewrite←1: verified; L3 rewrite←2: mismatch; final: mismatch
- **C1**: L1 derivative←0: verified; L2 rewrite←1: verified; L3 rewrite←2: verified; final: verified
- **C2**: L1 substitution_setup: verified; L2 substitution←0: verified; L3 antiderivative←2: verified; L4 antiderivative←3: verified; final: verified
- **C3**: L1 parts_setup←0: verified; L2 parts_apply: verified; L3 antiderivative←2: verified; final: verified
- **C4**: L1 substitution_setup: verified; L2 definite_rewrite←0: verified; L3 rewrite←2: verified; final: verified
- **C5**: L1 derivative←0: verified; L2 rewrite←1: verified; L3 rewrite←2: verified; L4 rewrite←3: verified; final: verified
- **H1**: L1 derivative←0: mismatch; L2 rewrite←1: verified; final: mismatch
- **H2**: L1 derivative←0: mismatch; L2 rewrite←1: verified; final: mismatch
- **H3**: L1 substitution_setup: verified; L2 substitution←0: verified; L2 antiderivative←2: verified; L3 antiderivative←3: verified; final: verified
- **H4**: L1 none: none; L2 antiderivative←0: verified; final: verified
- **H5**: L1 equation←0: verified; L2 equation←1: verified; L3 equation←2: verified; final: verified
- **H6**: L1 parts_setup←0: mismatch; L2 parts_apply: verified; L3 antiderivative←2: verified; L4 evaluate_bounds←3: verified; L5 rewrite←4: mismatch; final: verified
- **H7**: L1 rewrite←0: verified; L2 derivative←1: verified; L3 rewrite←2: mismatch; final: mismatch
- **H8**: L1 derivative←0: mismatch; L2 rewrite←1: verified; final: mismatch
- **H9**: L1 bracket←0: mismatch; L2 rewrite←1: verified; final: mismatch
- **H10**: L1 derivative←0: verified; L2 derivative←1: mismatch; L3 rewrite←2: verified; final: mismatch
- **H11**: L1 derivative←0: verified; L2 rewrite←1: verified; final: verified
- **H12**: L1 equation←0: verified; L2 equation←1: verified; final: verified
- **H13**: L1 substitution_setup: verified; L2 substitution←0: verified; L2 antiderivative←2: verified; L3 antiderivative←3: verified; final: verified
- **H14**: L1 rewrite←0: mismatch; L2 derivative←1: verified; final: mismatch

## 5. Extra flags (local mismatches on lines not in all_wrong_steps)

None.

## 6. Final-answer verdicts

| Fixture | Final answer (as transcribed) | Verdict | Expected | Match |
|---|---|---|---|---|
| W1 | `exp(x)*(cos(x^2) + sin(x^2))` | incorrect | incorrect | yes |
| W2 | `(-x^2 - 2*x)/(x + 1)^2` | incorrect | incorrect | yes |
| W3 | `log(abs(2*x + 1))` | incorrect | incorrect | yes |
| W4 | `sin(x^2)` | incorrect | incorrect | yes |
| W5 | `exp(2) - exp(1)` | incorrect | incorrect | yes |
| W6 | `x*exp(x) + exp(x)` | incorrect | incorrect | yes |
| W7 | `648*x^7 - 1296*x^5 + 288*x^3 - 192*x` | incorrect | incorrect | yes |
| W8 | `x*2^(x - 1) + 3*x^2` | incorrect | incorrect | yes |
| W9 | `(-2*x - 3*y)/x` | incorrect | incorrect | yes |
| W10 | `12` | incorrect | incorrect | yes |
| C1 | `x*(2*log(x) + 1)` | correct | correct | yes |
| C2 | `(1/2)*sin(x^2)` | correct | correct | yes |
| C3 | `x*exp(x) - exp(x)` | correct | correct | yes |
| C4 | `exp(4) - exp(1)` | correct | correct | yes |
| C5 | `sec(x)^2` | correct | correct | yes |
| H1 | `(x^2+1)^(-1)` | incorrect | incorrect | yes |
| H2 | `x^2*(3*cos(2*x) - x*sin(2*x))` | incorrect | incorrect | yes |
| H3 | `sin(x)^2/2` | correct | correct | yes |
| H4 | `-cos(2*x)/2` | correct | correct | yes |
| H5 | `x^x*(log(x) + 1)` | correct | correct | yes |
| H6 | `pi/2 - 1` | correct | correct | yes |
| H7 | `1/(2*sqrt(4*x + 1))` | incorrect | incorrect | yes |
| H8 | `exp(x)*(cos(x) + sin(x))` | incorrect | incorrect | yes |
| H9 | `log(2)` | incorrect | incorrect | yes |
| H10 | `-(x + 2)*exp(-x)` | incorrect | incorrect | yes |
| H11 | `6*sin(2*x)^2*cos(2*x)` | correct | correct | yes |
| H12 | `-x/y` | correct | correct | yes |
| H13 | `log(abs(x^2 - 4))` | correct | correct | yes |
| H14 | `3*x^2 - 6*x` | incorrect | incorrect | yes |

## 7. Problem transcription

Model `problem` vs truth derived from each fixture's legacy `final_claim`. Derivative problems compare the target (the order-th derivative of the transcribed expr) with d/dx of the legacy `of`, which covers expr and order together; integrals compare the integrand by sampling and the bounds numerically. W9 and H12 have no derivable truth (legacy final claim is an equivalence): n/a. Definitions are listed for review; none is derivable from the legacy fields.

| Fixture | Model problem | Result | Note |
|---|---|---|---|
| W1 | `derivative: sin(x^2)*exp(x)` | match |  |
| W2 | `derivative: x^2/(x + 1)` | match |  |
| W3 | `antiderivative: 1/(2*x + 1)` | match |  |
| W4 | `antiderivative: x*cos(x^2)` | match |  |
| W5 | `definite_integral: 2*x*exp(x^2), [1, 2]` | match |  |
| W6 | `antiderivative: x*exp(x)` | match |  |
| W7 | `derivative: (3*x^2 - 2)^4` | match |  |
| W8 | `derivative: 2^x + x^3` | match |  |
| W9 | `implicit_derivative: x^2 + x*y + y^2 - 7` | n/a | no derivable truth (legacy final_claim is an equivalence) |
| W10 | `definite_integral: 3*x^2 + 1, [0, 2]` | match |  |
| C1 | `derivative: x^2*log(x)` | match |  |
| C2 | `antiderivative: x*cos(x^2)` | match |  |
| C3 | `antiderivative: x*exp(x)` | match |  |
| C4 | `definite_integral: 2*x*exp(x^2), [1, 2]` | match |  |
| C5 | `derivative: sin(x)/cos(x)` | match |  |
| H1 | `derivative: log(x^2 + 1)` | match |  |
| H2 | `derivative: x^3*cos(2*x)` | match |  |
| H3 | `antiderivative: sin(x)*cos(x)` | match |  |
| H4 | `antiderivative: 2*sin(x)*cos(x)` | match |  |
| H5 | `derivative: x^x, definitions {"y":"x^x"}` | match |  |
| H6 | `definite_integral: x*cos(x), [0, pi/2]` | match |  |
| H7 | `derivative: sqrt(4*x + 1)` | match |  |
| H8 | `derivative: exp(x)*cos(x)` | match |  |
| H9 | `definite_integral: x/(x^2 + 1), [0, 1]` | match |  |
| H10 | `derivative: x*exp(-x), order 2` | match |  |
| H11 | `derivative: sin(2*x)^3` | match |  |
| H12 | `implicit_derivative: x^2 + y^2 - 25` | n/a | no derivable truth (legacy final_claim is an equivalence) |
| H13 | `antiderivative: 2*x/(x^2 - 4)` | match |  |
| H14 | `derivative: x^3 - 5*x^2` | match |  |

## 8. Unverifiable lines by safety rule

None.

## 9. Coverage by claim type

| claim type | steps | verified | mismatch | unverifiable | none |
|---|---|---|---|---|---|
| none | 3 | 0 | 0 | 0 | 3 |
| derivative | 14 | 7 | 7 | 0 | 0 |
| rewrite | 26 | 21 | 5 | 0 | 0 |
| antiderivative | 13 | 12 | 1 | 0 | 0 |
| substitution_setup | 6 | 6 | 0 | 0 | 0 |
| substitution | 4 | 3 | 1 | 0 | 0 |
| definite_rewrite | 2 | 1 | 1 | 0 | 0 |
| parts_setup | 3 | 2 | 1 | 0 | 0 |
| parts_apply | 3 | 2 | 1 | 0 | 0 |
| equation | 8 | 7 | 1 | 0 | 0 |
| bracket | 2 | 1 | 1 | 0 | 0 |
| evaluate_bounds | 1 | 1 | 0 | 0 | 0 |

## 10. Error-shape analysis (v2 local mismatches, via `shape.js`)

Report-only. Each v2 mismatch carries a legacy-format equivalence claim (reference vs the student's value, both built by the checker) that `shape.js` classifies; numeric (single-comparison) and implicit on-the-curve checks have none and show n/a.

| Fixture | Line | Step text | Claim type | Shape | Constant |
|---|---|---|---|---|---|
| W1 | line 2 | `= cos(x^2) * e^x + sin(x^2) * e^x` | derivative | no_simple_shape | — |
| W2 | line 1 | `f'(x) = [x^2 * 1 - (x + 1) * 2x] / (x + 1)^2` | derivative | sign_flipped | -1 |
| W3 | line 2 | `= ln\|2x + 1\| + C` | antiderivative | constant_factor | 2 |
| W4 | line 2 | `∫ x cos(x^2) dx = ∫ cos(u) du` | substitution | constant_factor | 2 |
| W5 | line 2 | `∫ from 1 to 2 of 2x e^(x^2) dx = ∫ from 1 to 2 of e^u du` | definite_rewrite | n/a | — |
| W6 | line 2 | `∫ x e^x dx = x e^x + ∫ e^x dx` | parts_apply | sign_flipped | -1 |
| W7 | line 3 | `= 24x(27x^6 - 54x^4 + 12x^2 - 8)` | rewrite | no_simple_shape | — |
| W8 | line 2 | `= x * 2^(x - 1) + 3x^2` | derivative | no_simple_shape | — |
| W9 | line 1 | `2x + (y + x dy/dx) + 2y = 0` | equation | n/a | — |
| W10 | line 3 | `= 12` | rewrite | n/a | — |
| H1 | line 1 | `f'(x) = \frac{1}{x^2+1}` | derivative | no_simple_shape | — |
| H2 | line 1 | `Using the product rule and chain rule together: f'(x) = 3x^2 cos(2x) - x^3 sin(2x)` | derivative | no_simple_shape | — |
| H6 | line 1 | `u = x, dv = cos(x) dx, so du = dx, v = -sin(x)` | parts_setup | sign_flipped | -1 |
| H6 | line 5 | `= π/2 - 1` | rewrite | n/a | — |
| H7 | line 3 | `which simplifies to 1/(2 sqrt(4x+1))` | rewrite | constant_factor | 0.25 |
| H8 | line 1 | `\frac{d}{dx}[e^x \cos x] = e^x \cos x + e^x \sin x` | derivative | no_simple_shape | — |
| H9 | line 1 | `= [ln(x^2+1)]_0^1` | bracket | constant_factor | 2 |
| H10 | line 2 | `f''(x) = -e^(-x) - e^(-x) - x e^(-x)` | derivative | no_simple_shape | — |
| H14 | line 1 | `f(x) = x^3 - 3x^2` | rewrite | no_simple_shape | — |

## 11. What the student would see

Every wrong fixture. Rendered from checker output only: verbatim step text, the checker-built comparison, sampled values, and the final-answer verdict. No AI-written text. Headings are fixture metadata for the reader.

### W1 — localized *(fixture: dropped chain-rule factor; wrong lines [2])*

- Step 2 — you wrote: `= cos(x^2) * e^x + sin(x^2) * e^x`.
- The derivative of sin(x ^ 2) * exp(x) is exp(x) * (2 * x * cos(x ^ 2) + sin(x ^ 2)).
- At x = 0.37, your step gives 1.63177; it should give 1.25888.
- Final answer — you wrote `exp(x)*(cos(x^2) + sin(x^2))`: **incorrect**.
- The derivative of sin(x ^ 2) * exp(x) is exp(x) * (2 * x * cos(x ^ 2) + sin(x ^ 2)).
- At x = 0.37, your answer gives 1.63177; it should give 1.25888.

### W2 — localized *(fixture: quotient rule terms reversed; wrong lines [1])*

- Step 1 — you wrote: `f'(x) = [x^2 * 1 - (x + 1) * 2x] / (x + 1)^2`.
- The derivative of x ^ 2 / (x + 1) is (2 * x - x ^ 2 / (x + 1)) / (x + 1).
- At x = 0.37, your step gives -0.467207; it should give 0.467207.
- Final answer — you wrote `(-x^2 - 2*x)/(x + 1)^2`: **incorrect**.
- The derivative of x ^ 2 / (x + 1) is (2 * x - x ^ 2 / (x + 1)) / (x + 1).
- At x = 0.37, your answer gives -0.467207; it should give 0.467207.

### W3 — localized *(fixture: missing 1/2 from inner derivative; wrong lines [2])*

- Step 2 — you wrote: `= ln\|2x + 1\| + C`.
- The derivative of log(abs(2 * x + 1)) is 2 / (2 * x + 1), but the integrand of your step 1 is 1 / (2 * x + 1).
- At x = 0.37, your step gives 1.14943; it should give 0.574713.
- Final answer — you wrote `log(abs(2*x + 1))`: **incorrect**.
- The derivative of your answer is 2 / (2 * x + 1), but the integrand is 1 / (2 * x + 1).
- At x = 0.37, your answer gives 1.14943; it should give 0.574713.

### W4 — localized *(fixture: u-substitution, du factor dropped; wrong lines [2])*

- Step 2 — you wrote: `∫ x cos(x^2) dx = ∫ cos(u) du`.
- Substituting u = x ^ 2 back, your integrand times du/dx = 2 * x gives 2 * cos(x ^ 2) * x, but the integrand of the problem's integral is x * cos(x ^ 2).
- At x = 0.37, your step gives 0.733076; it should give 0.366538.
- Final answer — you wrote `sin(x^2)`: **incorrect**.
- The derivative of your answer is 2 * x * cos(x ^ 2), but the integrand is x * cos(x ^ 2).
- At x = 0.37, your answer gives 0.733076; it should give 0.366538.

### W5 — localized *(fixture: substitution without changing bounds; wrong lines [2])*

- Step 2 — you wrote: `∫ from 1 to 2 of 2x e^(x^2) dx = ∫ from 1 to 2 of e^u du`.
- This line should equal the problem's integral = 51.8799.
- Your step gives 4.67077; it should give 51.8799.
- Final answer — you wrote `exp(2) - exp(1)`: **incorrect**.
- The problem's integral, ∫[1, 2] 2 * x * exp(x ^ 2) dx, equals 51.8799.
- Your answer gives 4.67077; it should give 51.8799.

### W6 — localized *(fixture: integration by parts sign; wrong lines [2])*

- Step 2 — you wrote: `∫ x e^x dx = x e^x + ∫ e^x dx`.
- The remaining integral should be −∫ v du = ∫ -exp(x) dx.
- At x = 0.37, your step gives 1.44773; it should give -1.44773.
- Final answer — you wrote `x*exp(x) + exp(x)`: **incorrect**.
- The derivative of your answer is exp(x) * (x + 2), but the integrand is x * exp(x).
- At x = 0.37, your answer gives 3.43113; it should give 0.535662.

### W7 — localized *(fixture: algebra slip in expansion (after a correct derivative); wrong lines [3])*

- Step 3 — you wrote: `= 24x(27x^6 - 54x^4 + 12x^2 - 8)`.
- This line should equal your step 2: 24 * x * (3 * x ^ 2 - 2) ^ 3.
- At x = 0.37, your step gives -64.8238; it should give -35.6476.
- Final answer — you wrote `648*x^7 - 1296*x^5 + 288*x^3 - 192*x`: **incorrect**.
- The derivative of (3 * x ^ 2 - 2) ^ 4 is 24 * x * (3 * x ^ 2 - 2) ^ 3.
- At x = 0.37, your answer gives -64.8238; it should give -35.6476.

### W8 — localized *(fixture: power rule applied to an exponential; wrong lines [2])*

- Step 2 — you wrote: `= x * 2^(x - 1) + 3x^2`.
- The derivative of 2 ^ x + x ^ 3 is 0.6931471805599453 * 2 ^ x + 3 * x ^ 2.
- At x = 0.37, your step gives 0.649785; it should give 1.30649.
- Final answer — you wrote `x*2^(x - 1) + 3*x^2`: **incorrect**.
- The derivative of 2 ^ x + x ^ 3 is 0.6931471805599453 * 2 ^ x + 3 * x ^ 2.
- At x = 0.37, your answer gives 0.649785; it should give 1.30649.

### W9 — localized *(fixture: implicit differentiation, dy/dx missing on y^2; wrong lines [1])*

- Step 1 — you wrote: `2x + (y + x dy/dx) + 2y = 0`.
- This line gives dy/dx = (-(3 * y) - 2 * x) / x; the problem's equation gives dy/dx = (-(2 * x) - y) / (x + 2 * y).
- At x = 0.37, y = -2.81128, your step gives 20.7941; it should give -0.394337.
- Final answer — you wrote `(-2*x - 3*y)/x`: **incorrect**.
- For the problem's equation, dy/dx = −F_x/F_y = (-(2 * x) - y) / (x + 2 * y).
- At x = 0.37, y = -2.81128, your answer gives 20.7941; it should give -0.394337.

### W10 — localized *(fixture: arithmetic slip in final evaluation; wrong lines [3])*

- Step 3 — you wrote: `= 12`.
- This line should equal your step 2 = 10.
- Your step gives 12; it should give 10.
- Final answer — you wrote `12`: **incorrect**.
- The problem's integral, ∫[0, 2] 3 * x ^ 2 + 1 dx, equals 10.
- Your answer gives 12; it should give 10.

### H1 — localized *(fixture: chain rule dropped inside ln (LaTeX input); wrong lines [1])*

- Step 1 — you wrote: `f'(x) = \frac{1}{x^2+1}`.
- The derivative of log(x ^ 2 + 1) is 2 * x / (x ^ 2 + 1).
- At x = 0.37, your step gives 0.879585; it should give 0.650893.
- Final answer — you wrote `(x^2+1)^(-1)`: **incorrect**.
- The derivative of log(x ^ 2 + 1) is 2 * x / (x ^ 2 + 1).
- At x = 0.37, your answer gives 0.879585; it should give 0.650893.

### H2 — localized *(fixture: product + chain combined in one line, inner factor dropped; wrong lines [1])*

- Step 1 — you wrote: `Using the product rule and chain rule together: f'(x) = 3x^2 cos(2x) - x^3 sin(2x)`.
- The derivative of x ^ 3 * cos(2 * x) is 3 * x ^ 2 * cos(2 * x) - 2 * x ^ 3 * sin(2 * x).
- At x = 0.37, your step gives 0.269134; it should give 0.23498.
- Final answer — you wrote `x^2*(3*cos(2*x) - x*sin(2*x))`: **incorrect**.
- The derivative of x ^ 3 * cos(2 * x) is 3 * x ^ 2 * cos(2 * x) - 2 * x ^ 3 * sin(2 * x).
- At x = 0.37, your answer gives 0.269134; it should give 0.23498.

### H6 — localized *(fixture: wrong v in parts setup + sign slip at the end; errors cancel, final answer correct; wrong lines [1,5])*

- Step 1 — you wrote: `u = x, dv = cos(x) dx, so du = dx, v = -sin(x)`.
- From v = -sin(x), dv = -cos(x) dx, but the line says dv = cos(x) dx.
- At x = 0.37, your step gives -0.932327; it should give 0.932327.
- Step 5 — you wrote: `= π/2 - 1`.
- This line should equal your step 4 = -0.570796.
- Your step gives 0.570796; it should give -0.570796.
- Final answer — you wrote `pi/2 - 1`: **correct**.

### H7 — localized *(fixture: simplification slip after a correct chain rule (words + fractional powers); wrong lines [3])*

- Step 3 — you wrote: `which simplifies to 1/(2 sqrt(4x+1))`.
- This line should equal your step 2: 2 * (4 * x + 1) ^ (-1 / 2).
- At x = 0.37, your step gives 0.3175; it should give 1.27.
- Final answer — you wrote `1/(2*sqrt(4*x + 1))`: **incorrect**.
- The derivative of sqrt(4 * x + 1) is 2 / sqrt(4 * x + 1).
- At x = 0.37, your answer gives 0.3175; it should give 1.27.

### H8 — localized *(fixture: derivative of cos remembered with the wrong sign (LaTeX); wrong lines [1])*

- Step 1 — you wrote: `\frac{d}{dx}[e^x \cos x] = e^x \cos x + e^x \sin x`.
- The derivative of exp(x) * cos(x) is exp(x) * (cos(x) - sin(x)).
- At x = 0.37, your step gives 1.87329; it should give 0.826239.
- Final answer — you wrote `exp(x)*(cos(x) + sin(x))`: **incorrect**.
- The derivative of exp(x) * cos(x) is exp(x) * (cos(x) - sin(x)).
- At x = 0.37, your answer gives 1.87329; it should give 0.826239.

### H9 — localized *(fixture: skipped steps, missing 1/2 in antiderivative; wrong lines [1])*

- Step 1 — you wrote: `= [ln(x^2+1)]_0^1`.
- The derivative of log(x ^ 2 + 1) is 2 * x / (x ^ 2 + 1), but the integrand of the problem's integral is x / (x ^ 2 + 1).
- At x = 0.37, your step gives 0.650893; it should give 0.325446.
- Final answer — you wrote `log(2)`: **incorrect**.
- The problem's integral, ∫[0, 1] x / (x ^ 2 + 1) dx, equals 0.346574.
- Your answer gives 0.693147; it should give 0.346574.

### H10 — localized *(fixture: second derivative, product-rule sign slip; wrong lines [2])*

- Step 2 — you wrote: `f''(x) = -e^(-x) - e^(-x) - x e^(-x)`.
- Differentiating your step 1, exp(-x) * (1 - x), gives exp(-x) * (x - 2).
- At x = 0.37, your step gives -1.63704; it should give -1.1259.
- Final answer — you wrote `-(x + 2)*exp(-x)`: **incorrect**.
- The 2nd derivative of x * exp(-x) is exp(-x) * (x - 2).
- At x = 0.37, your answer gives -1.63704; it should give -1.1259.

### H14 — localized *(fixture: problem copied wrong, then differentiated correctly; wrong lines [1])*

- Step 1 — you wrote: `f(x) = x^3 - 3x^2`.
- This line should equal the problem's function: x ^ 3 - 5 * x ^ 2.
- At x = 0.37, your step gives -0.360047; it should give -0.633847.
- Final answer — you wrote `3*x^2 - 6*x`: **incorrect**.
- The derivative of x ^ 3 - 5 * x ^ 2 is 3 * x ^ 2 - 10 * x.
- At x = 0.37, your answer gives -1.8093; it should give -3.2893.

## 12. Prompt worked examples

- Find f''(x) for f(x) = tan(3x)  (rewrite, derivative order 1 and 2)
- Find the integral of x^3 ln(x) dx  (parts_setup, parts_apply, antiderivative)
- Evaluate the integral from 0 to 1 of 3x^2 (x^3 + 1)^4 dx  (substitution_setup with bounds, definite_rewrite, bracket, rewrite)
- Find dy/dx for x^3 + y^3 = 9  (implicit, equation)
- Differentiate y = sqrt(x) (x + 3)^5  (logarithmic differentiation, definitions, equation)

Overlap check: each example function was compared by sampling with every fixture's legacy `of`/`integrand` (frozen `claims.js` equivalence), and the example relation with every implicit problem — no overlap.

## 13. Limitations and notes

- Development set: v2 was built and tuned on these 29 fixtures. Nothing here measures generalization.
- Typed input; author-written errors; one model, temperature 0, one call per fixture.
- Temperature 0 is not fully deterministic here: across fresh runs with the identical prompt, the model transcribed H3 line 2 differently (with and without the optional `integrand` field). A single clean run is one sample; Phase B's variants are the real samples.
- Known limitation (brief §4, not fixed): a line combining earlier sub-term results (a sum of separately differentiated pieces) is checked against the true derivative, so a consequence of a sub-term error can be flagged twice.
- Explicit-problem `equation` lines (logarithmic differentiation) are checked against the problem's `definitions` (truth), not against the previous line — per the brief's table. They carry no value forward.
- Implicit problems are sampled on the curve F(x, y) = 0 (roots found by scanning y ∈ [−12, 12] and bisecting at each of the 12 single-variable x points; up to 12 points), so an answer that is equal only on the curve is not flagged.
- Additions beyond the brief's §4 table: `antiderivative` accepts an optional `integrand` when the line itself writes the integral ("∫ g dx = …"): the result is checked against g, and g against the basis integrand. A `rewrite` whose basis is an antiderivative step is checked by differentiation (antiderivatives may differ by a constant). `parts_apply` with no remaining integral and a `substitution_setup` with nothing to check are S1 (unverifiable).
- Expressions in §11 are raw `math.simplify()` output, not formatted for students; the wording is a harness template, not a designed product string.
- Step alignment to fixture lines is by normalized text match (same rule as rounds 1–2), a scoring aid only.

