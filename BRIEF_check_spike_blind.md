# BRIEF — Check Spike, Round 2 (blind)

Autonomy: A — investigation only.
Scope: `scripts/spike/` plus one CLAUDE.md Open Items line. NO changes to
`backend/`, `frontend/`, production prompts, or schema.
BUILD_VERSION: do NOT bump.

## Why

Round 1 scored 30/30, but the prompt was written with sight of the
fixtures and the errors were all textbook-clean. This round tests whether
the same pipeline holds on problems it has never seen, in messier formats.
A pass here is what would justify amending the locked step-verification
spec (Tier B, founder decision — this brief changes no spec).

## The one rule that makes this round count

**`scripts/spike/segment.js` and `scripts/spike/claims.js` are frozen.**
No edits for any reason, including bugs found during this round. If a new
fixture breaks the model call, the parser, or the checker, record it as
that fixture's outcome (`harness_error`, with the error message) and move
on. A fix would turn this into a round tuned on its own test set; fixes
belong to a later round with fresh fixtures.

Record the sha256 of both files at the top of the report, before the run
and after it. They must match.

Ground truth still never reaches the model. Same model, same temperature
(0), same call as round 1.

---

## 1. New files

```
scripts/spike/
  fixtures_holdout.json — the 14 fixtures below, verbatim
  run_holdout.js        — runs round 2; imports segment.js and claims.js unchanged
  shape.js              — report-only error-shape analysis (§4)
  REPORT_holdout.md     — generated
  results_holdout.json  — every raw model output
```

Do not modify `run.js`, `fixtures.json`, `REPORT.md` or `results.json`.
Round 1 must stay reproducible as committed.

## 2. What's different about these fixtures

Each one probes something round 1 didn't:

| Probe | Fixtures |
|---|---|
| LaTeX input | H1, H8, H11 |
| Words mixed into working ("by the chain rule…") | H2, H7, H11 |
| Two rules combined in one line | H2, H3 |
| Skipped steps / bracket notation | H9 |
| Second derivative | H10 |
| Equivalent answer in a non-textbook form | H3, H4 |
| Answer differs from the textbook only by a constant of integration | H3, H4 |
| Valid but unusual method (logarithmic differentiation) | H5 |
| Restricted domain (log, x^x) — `unverifiable` is acceptable, `mismatch` is not | H5, H13 |
| Error inside a setup/definition line | H6 |
| Two errors that cancel, so the final answer is right but the working is wrong | H6 |
| Student copied the problem wrong | H14 |

H6 and H14 are edge probes. A miss there is information, not
necessarily failure; score them like the rest and report them.

## 3. Fixtures (`fixtures_holdout.json`, verbatim)

New field `final_expected`: the verdict the self-test requires on
`final_claim`. It is `"verified"` for all controls and for H6 (whose two
errors cancel), `"mismatch"` for every other wrong fixture.

```json
[
  {
    "id": "H1", "set": "wrong", "error_class": "chain rule dropped inside ln (LaTeX input)",
    "problem": "Differentiate f(x) = \\ln(x^2 + 1)",
    "working": [
      "f'(x) = \\frac{1}{x^2+1}",
      "= (x^2+1)^{-1}"
    ],
    "first_wrong_step": 1,
    "error_claim": { "type": "derivative", "of": "log(x^2+1)", "wrt": "x", "result": "1/(x^2+1)" },
    "final_claim": { "type": "derivative", "of": "log(x^2+1)", "wrt": "x", "result": "(x^2+1)^(-1)" },
    "final_expected": "mismatch"
  },
  {
    "id": "H2", "set": "wrong", "error_class": "product + chain combined in one line, inner factor dropped",
    "problem": "Differentiate f(x) = x^3 * cos(2x)",
    "working": [
      "Using the product rule and chain rule together: f'(x) = 3x^2 cos(2x) - x^3 sin(2x)",
      "so f'(x) = x^2(3cos(2x) - x sin(2x))"
    ],
    "first_wrong_step": 1,
    "error_claim": { "type": "derivative", "of": "x^3*cos(2*x)", "wrt": "x", "result": "3*x^2*cos(2*x)-x^3*sin(2*x)" },
    "final_claim": { "type": "derivative", "of": "x^3*cos(2*x)", "wrt": "x", "result": "x^2*(3*cos(2*x)-x*sin(2*x))" },
    "final_expected": "mismatch"
  },
  {
    "id": "H3", "set": "control", "error_class": null,
    "problem": "Find the integral of sin(x) * cos(x) dx",
    "working": [
      "Let u = sin(x), du = cos(x) dx",
      "∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C",
      "= sin^2(x)/2 + C"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "antiderivative", "integrand": "sin(x)*cos(x)", "wrt": "x", "result": "sin(x)^2/2" },
    "final_expected": "verified"
  },
  {
    "id": "H4", "set": "control", "error_class": null,
    "problem": "Find the integral of 2 sin(x) cos(x) dx",
    "working": [
      "Use the identity 2 sin(x)cos(x) = sin(2x)",
      "∫ sin(2x) dx = -cos(2x)/2 + C"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "antiderivative", "integrand": "2*sin(x)*cos(x)", "wrt": "x", "result": "-cos(2*x)/2" },
    "final_expected": "verified"
  },
  {
    "id": "H5", "set": "control", "error_class": null,
    "problem": "Differentiate y = x^x",
    "working": [
      "Take ln of both sides: ln y = x ln x",
      "Differentiate both sides: (1/y) y' = ln x + 1",
      "y' = y(ln x + 1) = x^x (ln x + 1)"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "derivative", "of": "x^x", "wrt": "x", "result": "x^x*(log(x)+1)" },
    "final_expected": "verified"
  },
  {
    "id": "H6", "set": "wrong", "error_class": "wrong v in parts setup + sign slip at the end; errors cancel, final answer correct",
    "problem": "Evaluate the integral from 0 to π/2 of x cos(x) dx",
    "working": [
      "u = x, dv = cos(x) dx, so du = dx, v = -sin(x)",
      "∫ x cos(x) dx = -x sin(x) + ∫ sin(x) dx",
      "= -x sin(x) - cos(x)",
      "From 0 to π/2: (-(π/2) - 0) - (0 - 1) = 1 - π/2",
      "= π/2 - 1"
    ],
    "first_wrong_step": 1,
    "error_claim": { "type": "antiderivative", "integrand": "cos(x)", "wrt": "x", "result": "-sin(x)" },
    "final_claim": { "type": "definite_value", "integrand": "x*cos(x)", "var": "x", "a": "0", "b": "pi/2", "value": "pi/2-1" },
    "final_expected": "verified"
  },
  {
    "id": "H7", "set": "wrong", "error_class": "simplification slip after a correct chain rule (words + fractional powers)",
    "problem": "Differentiate f(x) = sqrt(4x + 1)",
    "working": [
      "rewrite as (4x+1)^(1/2)",
      "by the chain rule, f'(x) = (1/2)(4x+1)^(-1/2) · 4",
      "which simplifies to 1/(2 sqrt(4x+1))"
    ],
    "first_wrong_step": 3,
    "error_claim": { "type": "equivalence", "from": "(1/2)*(4*x+1)^(-1/2)*4", "to": "1/(2*sqrt(4*x+1))", "vars": ["x"] },
    "final_claim": { "type": "derivative", "of": "sqrt(4*x+1)", "wrt": "x", "result": "1/(2*sqrt(4*x+1))" },
    "final_expected": "mismatch"
  },
  {
    "id": "H8", "set": "wrong", "error_class": "derivative of cos remembered with the wrong sign (LaTeX)",
    "problem": "\\frac{d}{dx}\\left[e^{x}\\cos x\\right]",
    "working": [
      "\\frac{d}{dx}[e^x \\cos x] = e^x \\cos x + e^x \\sin x",
      "= e^x(\\cos x + \\sin x)"
    ],
    "first_wrong_step": 1,
    "error_claim": { "type": "derivative", "of": "exp(x)*cos(x)", "wrt": "x", "result": "exp(x)*cos(x)+exp(x)*sin(x)" },
    "final_claim": { "type": "derivative", "of": "exp(x)*cos(x)", "wrt": "x", "result": "exp(x)*(cos(x)+sin(x))" },
    "final_expected": "mismatch"
  },
  {
    "id": "H9", "set": "wrong", "error_class": "skipped steps, missing 1/2 in antiderivative",
    "problem": "Evaluate the integral from 0 to 1 of x/(x^2 + 1) dx",
    "working": [
      "= [ln(x^2+1)]_0^1",
      "= ln 2"
    ],
    "first_wrong_step": 1,
    "error_claim": { "type": "antiderivative", "integrand": "x/(x^2+1)", "wrt": "x", "result": "log(x^2+1)" },
    "final_claim": { "type": "definite_value", "integrand": "x/(x^2+1)", "var": "x", "a": "0", "b": "1", "value": "log(2)" },
    "final_expected": "mismatch"
  },
  {
    "id": "H10", "set": "wrong", "error_class": "second derivative, product-rule sign slip",
    "problem": "Find f''(x) for f(x) = x e^(-x)",
    "working": [
      "f'(x) = e^(-x) - x e^(-x)",
      "f''(x) = -e^(-x) - e^(-x) - x e^(-x)",
      "= -(x + 2) e^(-x)"
    ],
    "first_wrong_step": 2,
    "error_claim": { "type": "derivative", "of": "exp(-x)-x*exp(-x)", "wrt": "x", "result": "-exp(-x)-exp(-x)-x*exp(-x)" },
    "final_claim": { "type": "derivative", "of": "exp(-x)-x*exp(-x)", "wrt": "x", "result": "-(x+2)*exp(-x)" },
    "final_expected": "mismatch"
  },
  {
    "id": "H11", "set": "control", "error_class": null,
    "problem": "Differentiate f(x) = \\sin^3(2x)",
    "working": [
      "Chain rule twice: f'(x) = 3\\sin^2(2x) \\cdot \\cos(2x) \\cdot 2",
      "= 6\\sin^2(2x)\\cos(2x)"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "derivative", "of": "sin(2*x)^3", "wrt": "x", "result": "6*sin(2*x)^2*cos(2*x)" },
    "final_expected": "verified"
  },
  {
    "id": "H12", "set": "control", "error_class": null,
    "problem": "Find dy/dx for x^2 + y^2 = 25",
    "working": [
      "2x + 2y y' = 0",
      "y' = -x/y"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "equivalence", "from": "-(2*x)/(2*y)", "to": "-x/y", "vars": ["x", "y"] },
    "final_expected": "verified"
  },
  {
    "id": "H13", "set": "control", "error_class": null,
    "problem": "Find the integral of 2x/(x^2 - 4) dx",
    "working": [
      "Let u = x^2 - 4, du = 2x dx",
      "∫ 2x/(x^2-4) dx = ∫ du/u = ln|u| + C",
      "= ln|x^2 - 4| + C"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "antiderivative", "integrand": "2*x/(x^2-4)", "wrt": "x", "result": "log(abs(x^2-4))" },
    "final_expected": "verified"
  },
  {
    "id": "H14", "set": "wrong", "error_class": "problem copied wrong, then differentiated correctly",
    "problem": "Differentiate f(x) = x^3 - 5x^2",
    "working": [
      "f(x) = x^3 - 3x^2",
      "f'(x) = 3x^2 - 6x"
    ],
    "first_wrong_step": 1,
    "error_claim": { "type": "equivalence", "from": "x^3-5*x^2", "to": "x^3-3*x^2", "vars": ["x"] },
    "final_claim": { "type": "derivative", "of": "x^3-5*x^2", "wrt": "x", "result": "3*x^2-6*x" },
    "final_expected": "mismatch"
  }
]
```

## 4. Error-shape analysis (`shape.js`, report-only)

This tests whether the checker can say *why* a step broke without any AI.
It never changes a verdict and never feeds back into `claims.js`.

For every step with a `mismatch` verdict, evaluate the student's value S
and the reference value R at all valid sample points (re-implement the
evaluation in `shape.js` if `claims.js` doesn't export it; do not edit
`claims.js`). Then classify:

- `sign_flipped` — S/R = −1 at every valid point
- `constant_factor` — S/R is the same constant k ≠ ±1 at every valid point
  (report k, rounded to 4 significant figures)
- `constant_offset` — S − R is the same constant c at every valid point
- `no_simple_shape` — anything else

Use the same agreement tolerance as the checker. Skip points where R = 0.
Need ≥ 4 valid points to classify; otherwise `insufficient_points`.

Run `shape.js` on round 1's stored `results.json` as well (no model calls)
and report both rounds in one table.

## 5. Run (`run_holdout.js`)

**Step A — self-test (no model calls).** 22 checks: every `error_claim`
must return `mismatch` (8), and every `final_claim` must return its
`final_expected` verdict (14). If any fails, STOP before any model call
and report which and what the checker returned. Do not edit fixtures.

**Step B — one execution, 3 repeats × 14 fixtures.** Same as round 1. Wrap
each fixture so an exception becomes a `harness_error` outcome for that
fixture instead of aborting the run.

**Step C — score.** Same outcome categories as round 1:
`localized` / `mislocalized` / `detected_not_localized` / `missed` for the
wrong set; `clean` / `false_positive` for controls; plus `harness_error`.
Same transcription-fidelity check (`silent_correction`,
`segmentation_drift`). Same coverage table by `step_kind` and claim type,
with `unverifiable` counts shown per fixture.

For H6 specifically, state whether the report would show the student "your
final answer is right but step N is wrong".

## 6. REPORT_holdout.md contents

1. sha256 of `segment.js` and `claims.js`, before and after. Must match.
2. Self-test result (22/22 or what failed).
3. Headline table per repeat, same columns as round 1 plus `harness_error`.
4. Per-fixture outcome table, with the probe from §2 next to each fixture.
5. Coverage table.
6. Error-shape table, rounds 1 and 2 together: fixture, step, shape,
   constant if any.
7. "What the student would see" for every wrong fixture in repeat 1,
   generated exactly as in round 1 (checker output only, no AI text).
8. Limitations: still typed input; still author-written errors (but unseen
   by the prompt); one model; frozen-file rule observed or not.

**Bars for the founder's decision (report against them, don't apply
them):**
- Frozen files unchanged (hashes match). If not, this round doesn't count.
- Controls: zero `false_positive` across all repeats. `unverifiable` on H5
  or H13 is acceptable.
- Detection: ≥ 7 of 8 wrong fixtures `localized` or
  `detected_not_localized`.
- Localization: ≥ 6 of 8 `localized`.
- Silent corrections: any is a serious finding; put it at the top.
- `harness_error`: report the count and each error; it is a failure of
  coverage, not of correctness.

## 7. Docs

In CLAUDE.md Open Items, replace the current spike item (including its
stale "Nothing downstream starts before it reports" clause) with:

```
- [OPEN — awaiting founder decision] Check spike. Round 1 (2026-11-29,
  author-written fixtures, prompt written with sight of them): 30/30 —
  mechanism validated, generalization untested
  (scripts/spike/REPORT.md). Round 2 (blind, frozen prompt and checker)
  run <date> — results in scripts/spike/REPORT_holdout.md. Amending the
  locked step-verification spec for calculus derivation steps is a
  Tier B founder decision on these results.
```

Do not mark the spike passed or failed. Do not edit §6 or any locked text.

## Acceptance criteria

1. `git diff` for this commit shows no change to `segment.js`,
   `claims.js`, `run.js`, `fixtures.json`, `REPORT.md` or `results.json`;
   the report's before/after sha256 values match.
2. Self-test result reported (22/22, or the run stopped with what failed).
3. `node scripts/spike/run_holdout.js` completes and writes
   `REPORT_holdout.md` and `results_holdout.json`; any per-fixture
   exception appears as `harness_error`, not as a crash.
4. `git diff --stat` lists only the new files from §1, the one CLAUDE.md
   Open Items change, and this brief.
5. BUILD_VERSION unchanged; production `/health` still reports
   `v5.2.0-landing` after push.

Report each criterion as expect-vs-observe, then paste the headline table,
the per-fixture table, the error-shape table and the "What the student
would see" section into the session report.
