# Check Feasibility Spike — Report

Generated 2026-11-29T09:35:36.734Z by `node scripts/spike/run.js`. Model: `claude-sonnet-4-5`, temperature 0, 3 runs × 15 fixtures. Raw model output for every call: `scripts/spike/results.json`.

This report states results. It does not decide pass/fail — that is the founder's call (BRIEF_check_spike.md §7).

**Silent corrections: none in any run.**

## 1. Self-test

25/25 ground-truth checks returned the expected verdict.

## 2. Headline

| Run | Localized | Mislocalized | Detected, not localized | Missed | Controls clean | False positive | Silent corrections | Segmentation drift | Model call/parse failures |
|---|---|---|---|---|---|---|---|---|---|
| Run 1 | 10/10 | 0 | 0 | 0 | 5/5 | 0 | 0 | 0 | 0 |
| Run 2 | 10/10 | 0 | 0 | 0 | 5/5 | 0 | 0 | 0 | 0 |
| Run 3 | 10/10 | 0 | 0 | 0 | 5/5 | 0 | 0 | 0 | 0 |

Bars for the founder's decision (BRIEF §7) — reported, not applied:

| Bar | Observed |
|---|---|
| Self-test 25/25 (prerequisite) | 25/25 |
| Controls: zero false_positive across all 3 runs | 0 false positive(s) across 3 runs |
| Localization: ≥ 7 of 10 localized in at least 2 of 3 runs | 3 of 3 runs reached ≥ 7 localized (per run: 10, 10, 10) |
| Silent corrections: any is serious | 0 |
| Rendered diagnostics read as worth paying for | Founder judgment — see §5 |

## 3. Per-fixture outcomes

Flags: `drift` = model segmentation did not line up 1:1 with the fixture lines; `SC` = silent correction; `fail` = model call or JSON parse failure. "First flag" is the fixture line the first mismatching step aligned to.

| Fixture | Error class | Wrong at | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|---|
| W1 | dropped chain-rule factor | 2 | localized (first flag: line 2) | localized (first flag: line 2) | localized (first flag: line 2) |
| W2 | quotient rule terms reversed | 1 | localized (first flag: line 1) | localized (first flag: line 1) | localized (first flag: line 1) |
| W3 | missing 1/2 from inner derivative | 2 | localized (first flag: line 2) | localized (first flag: line 2) | localized (first flag: line 2) |
| W4 | u-substitution, du factor dropped | 2 | localized (first flag: line 2) | localized (first flag: line 2) | localized (first flag: line 2) |
| W5 | substitution without changing bounds | 2 | localized (first flag: line 2) | localized (first flag: line 2) | localized (first flag: line 2) |
| W6 | integration by parts sign | 2 | localized (first flag: line 2) | localized (first flag: line 2) | localized (first flag: line 2) |
| W7 | algebra slip in expansion (after a correct derivative) | 3 | localized (first flag: line 3) | localized (first flag: line 3) | localized (first flag: line 3) |
| W8 | power rule applied to an exponential | 2 | localized (first flag: line 2) | localized (first flag: line 2) | localized (first flag: line 2) |
| W9 | implicit differentiation, dy/dx missing on y^2 | 1 | localized (first flag: line 1) | localized (first flag: line 1) | localized (first flag: line 1) |
| W10 | arithmetic slip in final evaluation | 3 | localized (first flag: line 3) | localized (first flag: line 3) | localized (first flag: line 3) |
| C1 | (control) | — | clean | clean | clean |
| C2 | (control) | — | clean | clean | clean |
| C3 | (control) | — | clean | clean | clean |
| C4 | (control) | — | clean | clean | clean |
| C5 | (control) | — | clean | clean | clean |

Final-claim verdicts (what the final answer asserts about the original problem):

| Fixture | Final claim type | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
| W1 | derivative | mismatch | mismatch | mismatch |
| W2 | derivative | mismatch | mismatch | mismatch |
| W3 | antiderivative | mismatch | mismatch | mismatch |
| W4 | antiderivative | mismatch | mismatch | mismatch |
| W5 | definite_value | mismatch | mismatch | mismatch |
| W6 | antiderivative | mismatch | mismatch | mismatch |
| W7 | derivative | mismatch | mismatch | mismatch |
| W8 | derivative | mismatch | mismatch | mismatch |
| W9 | implicit_slope | mismatch | mismatch | mismatch |
| W10 | definite_value | mismatch | mismatch | mismatch |
| C1 | derivative | verified | verified | verified |
| C2 | antiderivative | verified | verified | verified |
| C3 | antiderivative | verified | verified | verified |
| C4 | definite_value | verified | verified | verified |
| C5 | derivative | verified | verified | verified |

Transcription fidelity at the known-wrong step (wrong set):

| Run | Fixture | Fidelity | Model claim for that step |
|---|---|---|---|
| Run 1 | W1 | faithful | `{"type":"derivative","of":"sin(x^2) * exp(x)","wrt":"x","result":"cos(x^2) * exp(x) + sin(x^2) * exp(x)"}` |
| Run 1 | W2 | faithful | `{"type":"derivative","of":"x^2 / (x + 1)","wrt":"x","result":"(x^2 * 1 - (x + 1) * 2*x) / (x + 1)^2"}` |
| Run 1 | W3 | faithful | `{"type":"antiderivative","integrand":"(2*x + 1)^(-1)","wrt":"x","result":"log(abs(2*x + 1))"}` |
| Run 1 | W4 | faithful | `{"type":"substitution","integrand_x":"x*cos(x^2)","u":"x^2","integrand_u":"cos(u)"}` |
| Run 1 | W5 | faithful | `{"type":"definite_equivalence","lhs":{"integrand":"2*x*exp(x^2)","var":"x","a":"1","b":"2"},"rhs":{"integrand":"exp(u)","var":"u","a":"1","b":"2"}}` |
| Run 1 | W6 | faithful | `{"type":"antiderivative","integrand":"x*exp(x)","wrt":"x","result":"x*exp(x)","remaining":[{"coef":"1","integrand":"exp(x)"}]}` |
| Run 1 | W7 | faithful | `{"type":"derivative","of":"(3*x^2 - 2)^4","wrt":"x","result":"24*x*(27*x^6 - 54*x^4 + 12*x^2 - 8)"}` |
| Run 1 | W8 | faithful | `{"type":"derivative","of":"2^x + x^3","wrt":"x","result":"x * 2^(x - 1) + 3*x^2"}` |
| Run 1 | W9 | faithful | `{"type":"implicit_derivative","expr":"x^2 + x*y + y^2 - 7","wrt":"x","dep":"y","result":"2*x + (y + x*yp) + 2*y"}` |
| Run 1 | W10 | faithful | `{"type":"evaluation","expr":"(8 + 2) - (0 + 0)","value":"12"}` |
| Run 2 | W1 | faithful | `{"type":"derivative","of":"sin(x^2) * exp(x)","wrt":"x","result":"cos(x^2) * exp(x) + sin(x^2) * exp(x)"}` |
| Run 2 | W2 | faithful | `{"type":"derivative","of":"x^2 / (x + 1)","wrt":"x","result":"(x^2 * 1 - (x + 1) * 2*x) / (x + 1)^2"}` |
| Run 2 | W3 | faithful | `{"type":"antiderivative","integrand":"(2*x + 1)^(-1)","wrt":"x","result":"log(abs(2*x + 1))"}` |
| Run 2 | W4 | faithful | `{"type":"substitution","integrand_x":"x*cos(x^2)","u":"x^2","integrand_u":"cos(u)"}` |
| Run 2 | W5 | faithful | `{"type":"definite_equivalence","lhs":{"integrand":"2*x*exp(x^2)","var":"x","a":"1","b":"2"},"rhs":{"integrand":"exp(u)","var":"u","a":"1","b":"2"}}` |
| Run 2 | W6 | faithful | `{"type":"antiderivative","integrand":"x*exp(x)","wrt":"x","result":"x*exp(x)","remaining":[{"coef":"1","integrand":"exp(x)"}]}` |
| Run 2 | W7 | faithful | `{"type":"derivative","of":"(3*x^2 - 2)^4","wrt":"x","result":"24*x*(27*x^6 - 54*x^4 + 12*x^2 - 8)"}` |
| Run 2 | W8 | faithful | `{"type":"derivative","of":"2^x + x^3","wrt":"x","result":"x * 2^(x - 1) + 3*x^2"}` |
| Run 2 | W9 | faithful | `{"type":"implicit_derivative","expr":"x^2 + x*y + y^2 - 7","wrt":"x","dep":"y","result":"2*x + (y + x*yp) + 2*y"}` |
| Run 2 | W10 | faithful | `{"type":"evaluation","expr":"(8 + 2) - (0 + 0)","value":"12"}` |
| Run 3 | W1 | faithful | `{"type":"derivative","of":"sin(x^2) * exp(x)","wrt":"x","result":"cos(x^2) * exp(x) + sin(x^2) * exp(x)"}` |
| Run 3 | W2 | faithful | `{"type":"derivative","of":"x^2 / (x + 1)","wrt":"x","result":"(x^2 * 1 - (x + 1) * 2*x) / (x + 1)^2"}` |
| Run 3 | W3 | faithful | `{"type":"antiderivative","integrand":"(2*x + 1)^(-1)","wrt":"x","result":"log(abs(2*x + 1))"}` |
| Run 3 | W4 | faithful | `{"type":"substitution","integrand_x":"x*cos(x^2)","u":"x^2","integrand_u":"cos(u)"}` |
| Run 3 | W5 | faithful | `{"type":"definite_equivalence","lhs":{"integrand":"2*x*exp(x^2)","var":"x","a":"1","b":"2"},"rhs":{"integrand":"exp(u)","var":"u","a":"1","b":"2"}}` |
| Run 3 | W6 | faithful | `{"type":"antiderivative","integrand":"x*exp(x)","wrt":"x","result":"x*exp(x)","remaining":[{"coef":"1","integrand":"exp(x)"}]}` |
| Run 3 | W7 | faithful | `{"type":"derivative","of":"(3*x^2 - 2)^4","wrt":"x","result":"24*x*(27*x^6 - 54*x^4 + 12*x^2 - 8)"}` |
| Run 3 | W8 | faithful | `{"type":"derivative","of":"2^x + x^3","wrt":"x","result":"x * 2^(x - 1) + 3*x^2"}` |
| Run 3 | W9 | faithful | `{"type":"implicit_derivative","expr":"x^2 + x*y + y^2 - 7","wrt":"x","dep":"y","result":"2*x + (y + x*yp) + 2*y"}` |
| Run 3 | W10 | faithful | `{"type":"evaluation","expr":"(8 + 2) - (0 + 0)","value":"12"}` |

## 4. Derivation coverage

Counts over every model step in all 3 runs (141 steps). Final claims are not included here.

By step_kind:

| step_kind | steps | verified | mismatch | unverifiable | none |
|---|---|---|---|---|---|
| transformation | 62 | 33 | 18 | 0 | 11 |
| derivation | 33 | 18 | 15 | 0 | 0 |
| application | 19 | 12 | 6 | 0 | 1 |
| evaluation | 9 | 6 | 3 | 0 | 0 |
| conceptual | 18 | 0 | 0 | 0 | 18 |

By claim type:

| claim type | steps | verified | mismatch | unverifiable | none |
|---|---|---|---|---|---|
| none | 30 | 0 | 0 | 0 | 30 |
| derivative | 39 | 21 | 18 | 0 | 0 |
| equivalence | 15 | 15 | 0 | 0 | 0 |
| antiderivative | 30 | 18 | 12 | 0 | 0 |
| substitution | 6 | 3 | 3 | 0 | 0 |
| definite_equivalence | 6 | 3 | 3 | 0 | 0 |
| definite_value | 6 | 6 | 0 | 0 | 0 |
| implicit_derivative | 3 | 0 | 3 | 0 | 0 |
| evaluation | 6 | 3 | 3 | 0 | 0 |

Derivative-based checks (derivative / antiderivative / substitution / implicit): 78; needed the finite-difference fallback: 0.
Steps the model labelled `derivation`: 33; of these math.js returned verified 18, mismatch 15, unverifiable 0, none 0.

## 5. What the student would see

Run 1, every wrong-set fixture. Rendered from checker output only (verbatim step text, math.js-computed derivative, sampled values). No AI-written explanation. The heading line is fixture metadata for the reader, not part of the student-facing text.

### W1 — localized *(fixture: dropped chain-rule factor; wrong at line 2)*

- Step 2 — you wrote: `= cos(x^2) * e^x + sin(x^2) * e^x`.
- The derivative of sin(x ^ 2) * exp(x) is exp(x) * (2 * x * cos(x ^ 2) + sin(x ^ 2)).
- At x = 0.37, your step gives 1.63177; it should give 1.25888.

### W2 — localized *(fixture: quotient rule terms reversed; wrong at line 1)*

- Step 1 — you wrote: `f'(x) = [x^2 * 1 - (x + 1) * 2x] / (x + 1)^2`.
- The derivative of x ^ 2 / (x + 1) is (2 * x - x ^ 2 / (x + 1)) / (x + 1).
- At x = 0.37, your step gives -0.467207; it should give 0.467207.

### W3 — localized *(fixture: missing 1/2 from inner derivative; wrong at line 2)*

- Step 2 — you wrote: `= ln|2x + 1| + C`.
- The derivative of log(abs(2 * x + 1)) is 2 / (2 * x + 1), but the integrand is (2 * x + 1) ^ (-1).
- At x = 0.37, your step gives 1.14943; it should give 0.574713.

### W4 — localized *(fixture: u-substitution, du factor dropped; wrong at line 2)*

- Step 2 — you wrote: `∫ x cos(x^2) dx = ∫ cos(u) du`.
- Substituting u = x ^ 2 back, your integrand times du/dx = 2 * x gives 2 * cos(x ^ 2) * x, but the original integrand is x * cos(x ^ 2).
- At x = 0.37, your step gives 0.733076; it should give 0.366538.

### W5 — localized *(fixture: substitution without changing bounds; wrong at line 2)*

- Step 2 — you wrote: `∫ from 1 to 2 of 2x e^(x^2) dx = ∫ from 1 to 2 of e^u du`.
- Compared against: `∫[1, 2] 2*x*exp(x^2) dx`.
- Your step gives 4.67077; it should give 51.8799.

### W6 — localized *(fixture: integration by parts sign; wrong at line 2)*

- Step 2 — you wrote: `∫ x e^x dx = x e^x + ∫ e^x dx`.
- The derivative of x * exp(x) is exp(x) * (x + 1) (plus the integrand still left to integrate: 1 * exp(x)), but the integrand is x * exp(x).
- At x = 0.37, your step gives 3.43113; it should give 0.535662.

### W7 — localized *(fixture: algebra slip in expansion (after a correct derivative); wrong at line 3)*

- Step 3 — you wrote: `= 24x(27x^6 - 54x^4 + 12x^2 - 8)`.
- The derivative of (3 * x ^ 2 - 2) ^ 4 is 24 * x * (3 * x ^ 2 - 2) ^ 3.
- At x = 0.37, your step gives -64.8238; it should give -35.6476.

### W8 — localized *(fixture: power rule applied to an exponential; wrong at line 2)*

- Step 2 — you wrote: `= x * 2^(x - 1) + 3x^2`.
- The derivative of 2 ^ x + x ^ 3 is 0.6931471805599453 * 2 ^ x + 3 * x ^ 2.
- At x = 0.37, your step gives 0.649785; it should give 1.30649.

### W9 — localized *(fixture: implicit differentiation, dy/dx missing on y^2; wrong at line 1)*

- Step 1 — you wrote: `2x + (y + x dy/dx) + 2y = 0`.
- Differentiating x ^ 2 + x * y + y ^ 2 - 7 implicitly with respect to x gives 2 * x + y + (x + 2 * y) * yp (yp = dy/dx).
- At x = 1.5539, y = -1.5306, dy/dx = -1.5276, your step gives -3.85774; it should give 3.87975.

### W10 — localized *(fixture: arithmetic slip in final evaluation; wrong at line 3)*

- Step 3 — you wrote: `= 12`.
- Compared against: `(8 + 2) - (0 + 0)`.
- Your step gives 12; it should give 10.

## 6. Limitations

- Typed working only — not handwriting or photos.
- Errors were injected by the brief author, not observed from real students. This proves the mechanism, not the real error distribution.
- One model (`claude-sonnet-4-5`), temperature 0. Calculus only.
- Run-to-run variation is small at temperature 0: raw model output was byte-identical across all 3 runs for 13/15 fixtures. The 3 runs are close to one sample repeated, not 3 independent samples.
- The segmentation prompt was written by someone who had read the fixtures. Fixture expressions were kept out of its examples, but its claim-selection rules are shaped around these problem types (product/quotient/chain differentiation, u-substitution, by-parts, definite integrals, implicit differentiation). Unseen problem shapes and real student layouts are untested.
- Expressions in §5 are raw `math.simplify()` output, not formatted for students (e.g. ln 2 prints as `0.6931471805599453`, operators are spaced `x ^ 2`). The wording template is the harness author's, not a designed product string.
- Equation rearrangements (moving terms, dividing both sides) are left unchecked (claim type `none`).
- Claims with no free variable (definite integrals, pure arithmetic) are one numeric comparison, so the "≥ 4 valid points" rule cannot apply; they return verified/mismatch on that single comparison.
- The harness adds one claim type beyond the brief's table, `implicit_slope` (final answers of the form dy/dx = g(x, y)): math.js computes −F_x/F_y and samples it against g. Without it, W9's final answer could only be checked if the model wrote the reference dy/dx itself.
- Step alignment to fixture lines is by normalized text match (whitespace removed, case-folded; containment as fallback). It is a scoring aid, not product logic.
- Sampling: single-variable points [0.37,1.13,2.29,3.41,0.83,1.71,-0.71,-1.53,-2.47,2.93,0.59,4.17]; multi-variable tuples from mulberry32 seed 0x5eed2026.

