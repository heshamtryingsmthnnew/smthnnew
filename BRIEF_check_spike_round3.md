# BRIEF — Check Spike, Round 3 (carry-forward + reference fixes)

Autonomy: A — investigation only, in two phases with a stop between them.
Scope: `scripts/spike/`, one STRATEGIC_DECISIONS.md entry, one CLAUDE.md
Open Items change. NO changes to `backend/`, `frontend/`, production
prompts, or schema. BUILD_VERSION: do NOT bump.

## Why

Round 2 found one correct solution flagged wrong (H5) and one correct
flag for the wrong reason (H10). math.js never erred in either round.
Every failure was a line checked against the wrong thing: the model was
choosing the reference. This round removes that choice from the model and
adopts the grading model the founder locked on 2026-11-30.

## Locked decision this brief implements: carry-forward grading

- Each line is checked against the student's own previous work.
- An error is flagged on the line where it is made. Lines that correctly
  follow from it are not flagged again.
- Independent errors are each flagged where they occur.
- The final answer is checked against the original problem and reported
  as its own verdict: correct / incorrect / couldn't verify.

## Two phases, one stop

**Phase A** (this brief): build v2, tune it on rounds 1 and 2 (now the
development set), freeze it, commit, push, report, **STOP**.
**Phase B**: after reviewing Phase A, the founder hands over
`fixtures_round3.json`, a blind set you have not seen. Run it once with
v2 frozen. Do not ask for the holdout file or look for it before Phase A
is committed; v2 must be built without sight of it.

Round 1 and round 2 must stay reproducible: do not modify `segment.js`,
`claims.js`, `run.js`, `run_holdout.js`, `fixtures.json`,
`fixtures_holdout.json` or any existing REPORT/results file. v2 lives in
new files.

---

## 1. New files (Phase A)

```
scripts/spike/
  segment_v2.js              — model call, v2 output schema (§3)
  claims_v2.js               — v2 checker (§4); may import helpers from claims.js
  regression_annotations.json — §6 table, verbatim
  run_v2.js                  — runs v2 on a fixture set; scoring per §5
  REPORT_v2_regression.md    — Phase A output
  results_v2_regression.json
```

Same model and temperature as before. **One run per fixture variant, no
repeats**: at temperature 0 the repeats were byte-identical. Variants
(Phase B) give the real samples.

## 2. The core rule: the model never writes a reference

The model transcribes **what is on each line** and a **pointer** to what
the line continues from (`basis`: a step index, or 0 for the problem).
The checker builds every reference itself from the problem and the
student's earlier lines. The model never writes "what this line should
equal".

The model also transcribes the problem once (`problem` object, §3). That
is the only place it writes the truth, and it is scored separately.

## 3. Model output schema (`segment_v2.js`)

```json
{
  "problem": {
    "kind": "derivative | antiderivative | definite_integral | implicit_derivative | other",
    "expr": "function (derivative), integrand (antiderivative, definite)",
    "wrt": "x",
    "order": 1,
    "a": null, "b": null,
    "relation": "lhs - rhs, implicit problems only",
    "dep": "y, implicit problems only",
    "definitions": { "y": "only if the problem itself names y = f(x)" }
  },
  "steps": [
    { "index": 1, "verbatim": "...", "step_kind": "...", "claim": { "type": "...", "basis": 0, "...": "..." } }
  ],
  "final_answer": { "result": "the student's final answer, math.js syntax" }
}
```

Prompt rules, at minimum:
- Everything from round 1/2 still holds: transcribe exactly, never fix,
  never evaluate, no opinion fields, math.js syntax.
- `basis` is the step this line continues from, usually the previous
  line; 0 means the problem itself.
- Never write what a line should equal. Write only what the student wrote.
- A line that restates the problem (e.g. "f(x) = ...") is a `rewrite`
  with basis 0.
- An f''(x) line has `order: 2`, an f'''(x) line `order: 3`.
- Setup lines ("u = ..., du = ...", "u = ..., dv = ..., du = ..., v = ...")
  are claims, not `none`.
- Equation lines (a relation with "=" between two sides, as in
  logarithmic or implicit differentiation) are `equation`, never
  `rewrite`.
- Worked examples in the prompt must use functions unrelated to every
  round 1 and round 2 fixture. List them in the report.

## 4. Claim types and what the checker compares (`claims_v2.js`)

V(k) is the value of step k; V(0) comes from `problem`.

| type | model writes | checker compares | value of this step |
|---|---|---|---|
| `rewrite` | basis, result | result ≡ V(basis) | result (inherits basis order) |
| `derivative` | basis, order, wrt, result; `of` only if the line itself names it ("d/dx[e^{4x}] = …") | basis 0: result ≡ order-th derivative of problem expr. basis k: requires order(k) = order − 1; result ≡ d/dwrt V(k). `of` given: result ≡ d/dwrt of | result (order = its order) |
| `equation` | basis, lhs, rhs | explicit problem with `definitions`: lhs − rhs ≡ 0 after substituting y and yp = d/dx(y). Implicit problem: the y′ this equation implies ≡ the y′ implied by basis (basis 0: the problem relation) | implied y′ (implicit problems) |
| `antiderivative` | basis, result, remaining[] {coef, integrand} | d/dx(result) + Σ coef·integrand ≡ IV(basis) | D = d/dx(result) + Σ… |
| `parts_setup` | basis, u, dv, du, v (dv and du as dx-coefficients) | du ≡ u′; v′ ≡ dv; u·dv ≡ IV(basis) | registers u, v, du |
| `parts_apply` | setup, uv, remaining[] | uv ≡ u·v; Σ coef·integrand ≡ −v·du | D |
| `substitution_setup` | u, du, optional x_bounds / u_bounds | du ≡ u′; u(a) ≡ a_u, u(b) ≡ b_u | registers u |
| `substitution` | basis, setup, integrand_u (constant factors included) | integrand_u(u(x))·u′(x) ≡ IV(basis) | D (in x) |
| `definite_rewrite` | basis, var, a, b, integrand | numeric integral ≡ NV(basis) | NV, integrand |
| `bracket` | basis, var, a, b, F | dF/dvar ≡ integrand of basis (basis 0: problem integrand) | NV = F(b) − F(a) |
| `evaluate_bounds` | basis, a, b, result | result ≡ F(b) − F(a), F = basis result (no remaining) | NV |
| `none` | reason | not checked | — |

IV(basis), the integrand a line must answer to: problem integrand
(basis 0); `result` of a rewrite; D of an antiderivative, parts_apply or
substitution step; integrand of a definite step. Registered substitution
variables (u) are mapped back to x before comparing.

The final answer is checked against the problem by the checker: derivative
problems against the order-th derivative of `expr`; antiderivatives by
differentiating; definite integrals numerically; implicit problems against
y′ = −F_x/F_y.

**Safety rules — each returns `unverifiable` with a recorded reason, never
`mismatch`:**
- S1: the reference can't be built (basis missing, later than the line,
  or has no value; derivative order doesn't chain; setup not found).
- S2: an `equation` contains y or y′ in an explicit problem with no
  definition for y.
- S3: an implicit `equation` is not linear in y′.
- S4: a result contains a variable that is not x, y, y′, the integration
  variable, or a registered substitution variable.
- S5: round 1's verdict rule is unchanged: ≥ 4 valid points and ≥ 2
  disagreeing for `mismatch`; single numeric values get one comparison.

Known limitation, report it, don't fix it: a line combining earlier
sub-term results (sum of separately differentiated pieces) is checked
against the true derivative, so a consequence of a sub-term error can be
flagged twice.

## 5. Scoring (both phases)

Map model steps to fixture lines by verbatim text; record drift.

- **Wrong set**: `localized` if the first local mismatch is
  `first_wrong_step`; `mislocalized`; `detected_not_localized` (no local
  mismatch, final answer incorrect); `missed`.
- **Extra flags**: local mismatches on lines not in `all_wrong_steps`.
  These are consequences re-flagged, i.e. carry-forward failures. List
  each one.
- **Controls**: `clean` if no local mismatch and the final answer is not
  `mismatch`; otherwise `false_positive`.
- **Final-answer verdict** vs `final_expected`.
- **Silent corrections**: a line in `all_wrong_steps` whose aligned claim
  verifies.
- **Problem transcription**: compare the model's `problem` with
  `problem_truth` (expr by sampling, order, bounds, relation by implied
  slope, definitions). Phase A: derive from each fixture's `final_claim`;
  W9 and H12 have no derivable truth, report n/a.
- **Unverifiable lines** by safety-rule reason.

Ground truth still never reaches the model. Fixture self-tests use the
frozen round-1 `claims.js` on the legacy `error_claim` / `final_claim`
fields.

## 6. Regression annotations (`regression_annotations.json`)

Lines that are wrong under carry-forward (verified independently). All
controls are `[]`.

| Fixture | all_wrong_steps | Fixture | all_wrong_steps |
|---|---|---|---|
| W1 | [2] | H1 | [1] |
| W2 | [1] | H2 | [1] |
| W3 | [2] | H6 | [1, 5] |
| W4 | [2] | H7 | [3] |
| W5 | [2] | H8 | [1] |
| W6 | [2] | H9 | [1] |
| W7 | [3] | H10 | [2] |
| W8 | [2] | H14 | [1] |
| W9 | [1] | | |
| W10 | [3] | | |

Line numbers are the fixtures' `working` lines.

## 7. Phase A — build, tune, freeze

1. Self-test round 1 and 2 fixtures with the frozen `claims.js`
   (expect 25/25 and 22/22 as before).
2. Build v2 and iterate on the 29 development fixtures. Targets:
   - controls: 11/11 clean, H5 included
   - wrong: 18/18 localized at `first_wrong_step`; H6 also flags line 5
   - extra flags: 0
   - H10 line 2 checked against the derivative of the student's f′
   - silent corrections: 0
   - final-answer verdicts match `final_expected` (H6 and its "right
     answer, wrong working" case included)
3. Freeze: record sha256 of `segment_v2.js` and `claims_v2.js` in
   REPORT_v2_regression.md.
4. If a target can't be met with a reasonable effort, freeze anyway and
   report exactly which and why. Don't over-fit: no fixture-specific
   rules, no prompt examples from fixtures.
5. Commit, push, report, and **STOP**.

## 8. Phase B — blind round (only after the founder hands over the file)

1. Place the file at `scripts/spike/fixtures_round3.json`, unedited.
2. Confirm `segment_v2.js` and `claims_v2.js` hashes match Phase A. If
   they don't, stop: the round doesn't count.
3. Self-test the holdout's legacy claims with the frozen `claims.js`:
   expect 8 `error_claim` mismatches and 16 `final_claim` results equal
   to `final_expected`. If any fails, stop and report; do not edit.
4. Run every fixture in each of its 3 variants (plain, latex, words):
   48 model calls, one execution. Each variant is scored on its own; the
   fixture's line numbers apply to all three. Exceptions become
   `harness_error`. No edits to v2 for any reason.
5. Write `REPORT_round3.md` and `results_round3.json`.

**Bars for the founder's decision (report against them, don't apply them):**
- v2 hashes unchanged.
- Controls: 0 false positives in 24 runs.
- Extra flags: 0. A re-flagged consequence breaks the locked grading model.
- Silent corrections: 0; any one goes at the top of the report.
- Detection (localized or detected_not_localized): ≥ 21 of 24.
- Localization: ≥ 18 of 24.
- Final-answer verdict matches `final_expected` in ≥ 22 of 24 wrong runs.
- Problem transcription errors: reported with each case.

## 9. Reports

Each report contains: hashes; self-test result; headline table (per
variant in Phase B); per-fixture table; extra-flags list; final-answer
verdicts; problem-transcription results; unverifiable lines by reason;
the error-shape table (reuse `shape.js`); and "What the student would
see" for every wrong fixture (Phase B: plain variant), rendered from
checker output only, now including the final-answer verdict line. No
AI-written explanation anywhere in it. List the prompt's worked examples
and confirm none overlaps a fixture.

## 10. Docs (Phase A commit)

**STRATEGIC_DECISIONS.md**, insert above the separator before
`## REVISION LOG`:

```
---

## LOCKED — Check grading model: carry-forward (2026-11-30)

**Status:** Locked by founder, 2026-11-30.

- Each line of a student's working is checked against the student's own
  previous work, not against the true answer.
- An error is flagged on the line where it is made. Lines that correctly
  follow from an error are not flagged again. Independent errors are each
  flagged where they occur.
- The final answer is checked against the original problem and reported
  as a separate verdict.

**Why:** the product promise is "the exact step where it broke". Checking
every line against the truth lights up every line after the first error,
which buries that step. This is how a human marker grades follow-through.

**Cost:** a student who carries one error forward sees one flag, not
several. The final-answer verdict must make the consequence visible.

**Implementation consequence:** the model never chooses what a line is
compared with; it points to the line it continues from, and the checker
builds the reference (spike round 3, BRIEF_check_spike_round3.md).
```

Append to the REVISION LOG list:

```
- **Check grading model (2026-11-30)** — Carry-forward grading locked: errors flagged where made, consequences not re-flagged, final answer verdict separate.
```

**CLAUDE.md** Open Items: replace the spike item with:

```
- [OPEN — awaiting founder decision] Check spike. Round 1 (2026-11-29):
  30/30 on author-written fixtures; mechanism validated. Round 2 (blind,
  frozen): one control false positive (H5) and one wrong-reference flag
  (H10); both traced to the model choosing references
  (scripts/spike/REPORT_holdout.md). Round 3: v2 with carry-forward
  grading (locked 2026-11-30) and checker-built references; Phase A
  regression in scripts/spike/REPORT_v2_regression.md, Phase B blind
  results pending. Amending the locked step-verification spec is a Tier B
  founder decision on these results.
```

Do not edit §6 Step-Level Verification or any other locked text.

## Acceptance criteria (Phase A)

1. No diff to `segment.js`, `claims.js`, `run.js`, `run_holdout.js`,
   `fixtures.json`, `fixtures_holdout.json` or any round 1/2 report or
   results file.
2. Self-tests 25/25 and 22/22 with the frozen `claims.js`.
3. `node scripts/spike/run_v2.js` runs the 29 development fixtures and
   writes the Phase A report and results; per-fixture exceptions appear
   as `harness_error`.
4. The prompt text in `segment_v2.js` contains none of "error",
   "mistake", "wrong", "correct"; the call site passes only problem text
   and working text.
5. sha256 of `segment_v2.js` and `claims_v2.js` recorded in the report.
6. `git diff --stat` lists only new `scripts/spike/` files,
   STRATEGIC_DECISIONS.md, CLAUDE.md, and this brief.
7. BUILD_VERSION unchanged; production `/health` still reports
   `v5.2.0-landing` after push.

Report each as expect-vs-observe, list any target from §7 step 2 that
was missed, then stop and wait for the holdout file.
