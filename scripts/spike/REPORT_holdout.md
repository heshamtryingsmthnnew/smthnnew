# Check Spike, Round 2 (blind) — Report

Model execution 2026-11-29T19:30:43.685Z by `node scripts/spike/run_holdout.js` (one execution). Model: `claude-sonnet-4-5`, temperature 0, 3 repeats × 14 fixtures, same call as round 1. Raw model output for every call: `scripts/spike/results_holdout.json`. Report re-rendered 2026-11-29T21:52:20.841Z with `--rescore` from that stored execution — no model calls; the stored model output and checker verdicts are unchanged, only scoring/report code was extended (reference-target check, false-positive detail).

This report states results. It does not decide pass/fail — that is the founder's call (BRIEF_check_spike_blind.md §6).

**Silent corrections: none in any repeat.**

## 1. Frozen files (sha256)

| File | Before run | After run | At report render | Match |
|---|---|---|---|---|
| `scripts/spike/segment.js` | `9ce831d38376736585a5b7b3b44f0fa2e09c6c76dddffbb6e3ef94b642cbe34a` | `9ce831d38376736585a5b7b3b44f0fa2e09c6c76dddffbb6e3ef94b642cbe34a` | `9ce831d38376736585a5b7b3b44f0fa2e09c6c76dddffbb6e3ef94b642cbe34a` | yes |
| `scripts/spike/claims.js` | `37547e93282aa5b1a7cc86d3c44c92cb65bce7223eb329e26a3d10f5ce8bd841` | `37547e93282aa5b1a7cc86d3c44c92cb65bce7223eb329e26a3d10f5ce8bd841` | `37547e93282aa5b1a7cc86d3c44c92cb65bce7223eb329e26a3d10f5ce8bd841` | yes |

Both frozen files are byte-identical before the run, after the run, and when this report was rendered.

## 2. Self-test

22/22 ground-truth checks returned the expected verdict (8 `error_claim` → mismatch, 14 `final_claim` → `final_expected`).

## 3. Headline

| Repeat | Localized | Mislocalized | Detected, not localized | Missed | Controls clean | False positive | Silent corrections | Segmentation drift | Model call/parse failures | Harness error |
|---|---|---|---|---|---|---|---|---|---|---|
| Repeat 1 | 6/8 | 1 | 1 | 0 | 5/6 | 1 | 0 | 2 | 0 | 0 |
| Repeat 2 | 6/8 | 1 | 1 | 0 | 5/6 | 1 | 0 | 2 | 0 | 0 |
| Repeat 3 | 6/8 | 1 | 1 | 0 | 5/6 | 1 | 0 | 2 | 0 | 0 |

Model call/parse failures are a subset of `harness_error` this round (round 1 scored them as missed/clean; here they are their own outcome, per the brief).

Bars for the founder's decision (BRIEF §6) — reported, not applied:

| Bar | Observed |
|---|---|
| Frozen files unchanged (hashes match) — otherwise the round does not count | yes, both match |
| Self-test 22/22 (prerequisite) | 22/22 |
| Controls: zero false_positive across all repeats (unverifiable on H5/H13 acceptable) | 3 false positive(s): H5 (repeat 1), H5 (repeat 2), H5 (repeat 3). Unverifiable on H5/H13: none |
| Detection: ≥ 7 of 8 wrong fixtures localized or detected_not_localized | per repeat: 7, 7, 7 of 8 |
| Localization: ≥ 6 of 8 localized | per repeat: 6, 6, 6 of 8 — of which checked against a different reference than the fixture's error_claim (ref≠): repeat 1: H10; repeat 2: H10; repeat 3: H10 |
| Silent corrections: any is serious | 0 |
| harness_error: count and each error (coverage failure, not correctness) | 0 |

## 4. Per-fixture outcomes

Flags: `drift` = model segmentation did not line up 1:1 with the fixture lines; `SC` = silent correction; `ref≠` = at the known-wrong line the model's claim compared the student against a different reference than the fixture's `error_claim` (the flag is right, the "it should give" figure is not — see the fidelity table). "First flag" is the fixture line the first mismatching step aligned to.

| Fixture | Probe (§2) | Set / error class | Wrong at | Repeat 1 | Repeat 2 | Repeat 3 |
|---|---|---|---|---|---|---|
| H1 | LaTeX input | chain rule dropped inside ln (LaTeX input) | 1 | localized (first flag: line 1) | localized (first flag: line 1) | localized (first flag: line 1) |
| H2 | words mixed in; two rules in one line | product + chain combined in one line, inner factor dropped | 1 | localized (first flag: line 1) | localized (first flag: line 1) | localized (first flag: line 1) |
| H3 | two rules in one line; non-textbook equivalent form; differs by a constant of integration | control | — | clean [drift] | clean [drift] | clean [drift] |
| H4 | non-textbook equivalent form; differs by a constant of integration | control | — | clean | clean | clean |
| H5 | unusual method (log differentiation); restricted domain | control | — | false_positive (first flag: line 1) | false_positive (first flag: line 1) | false_positive (first flag: line 1) |
| H6 | error inside a setup line; two errors that cancel | wrong v in parts setup + sign slip at the end; errors cancel, final answer correct | 1 | mislocalized (first flag: line 2) | mislocalized (first flag: line 2) | mislocalized (first flag: line 2) |
| H7 | words mixed in | simplification slip after a correct chain rule (words + fractional powers) | 3 | localized (first flag: line 3) | localized (first flag: line 3) | localized (first flag: line 3) |
| H8 | LaTeX input | derivative of cos remembered with the wrong sign (LaTeX) | 1 | localized (first flag: line 1) | localized (first flag: line 1) | localized (first flag: line 1) |
| H9 | skipped steps / bracket notation | skipped steps, missing 1/2 in antiderivative | 1 | localized (first flag: line 1) | localized (first flag: line 1) | localized (first flag: line 1) |
| H10 | second derivative | second derivative, product-rule sign slip | 2 | localized (first flag: line 2) [ref≠] | localized (first flag: line 2) [ref≠] | localized (first flag: line 2) [ref≠] |
| H11 | LaTeX input; words mixed in | control | — | clean | clean | clean |
| H12 | (not listed in brief §2) | control | — | clean | clean | clean |
| H13 | restricted domain | control | — | clean [drift] | clean [drift] | clean [drift] |
| H14 | student copied the problem wrong | problem copied wrong, then differentiated correctly | 1 | detected_not_localized | detected_not_localized | detected_not_localized |

Final-claim verdicts (what the final answer asserts about the original problem), against `final_expected`:

| Fixture | final_expected | Final claim type (repeat 1) | Repeat 1 | Repeat 2 | Repeat 3 |
|---|---|---|---|---|---|
| H1 | mismatch | derivative | mismatch | mismatch | mismatch |
| H2 | mismatch | derivative | mismatch | mismatch | mismatch |
| H3 | verified | antiderivative | verified | verified | verified |
| H4 | verified | antiderivative | verified | verified | verified |
| H5 | verified | derivative | verified | verified | verified |
| H6 | verified | definite_value | verified | verified | verified |
| H7 | mismatch | derivative | mismatch | mismatch | mismatch |
| H8 | mismatch | derivative | mismatch | mismatch | mismatch |
| H9 | mismatch | definite_value | mismatch | mismatch | mismatch |
| H10 | mismatch | derivative | mismatch | mismatch | mismatch |
| H11 | verified | derivative | verified | verified | verified |
| H12 | verified | implicit_slope | verified | verified | verified |
| H13 | verified | antiderivative | verified | verified | verified |
| H14 | mismatch | derivative | mismatch | mismatch | mismatch |

**H6 (errors cancel).**

- Repeat 1: final answer **verified**; first flagged step: step 2 (fixture line 2). **Yes** — the report would show "your final answer is right but step 2 is wrong" (the planted error is on line 1; the flag lands on line 2).
- Repeat 2: final answer **verified**; first flagged step: step 2 (fixture line 2). **Yes** — the report would show "your final answer is right but step 2 is wrong" (the planted error is on line 1; the flag lands on line 2).
- Repeat 3: final answer **verified**; first flagged step: step 2 (fixture line 2). **Yes** — the report would show "your final answer is right but step 2 is wrong" (the planted error is on line 1; the flag lands on line 2).

Segmentation drift detail (model step → fixture line it aligned to):

- Repeat 1 H3: fixture has 3 lines, model produced 4 steps; alignment [1, 2, 2, 3].
  - model step 1 → line 1: `Let u = sin(x), du = cos(x) dx`
  - model step 2 → line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - model step 3 → line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - model step 4 → line 3: `= sin^2(x)/2 + C`
  - fixture line 1: `Let u = sin(x), du = cos(x) dx`
  - fixture line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - fixture line 3: `= sin^2(x)/2 + C`
- Repeat 1 H13: fixture has 3 lines, model produced 4 steps; alignment [1, 2, 2, 3].
  - model step 1 → line 1: `Let u = x^2 - 4, du = 2x dx`
  - model step 2 → line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - model step 3 → line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - model step 4 → line 3: `= ln\|x^2 - 4\| + C`
  - fixture line 1: `Let u = x^2 - 4, du = 2x dx`
  - fixture line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - fixture line 3: `= ln\|x^2 - 4\| + C`
- Repeat 2 H3: fixture has 3 lines, model produced 4 steps; alignment [1, 2, 2, 3].
  - model step 1 → line 1: `Let u = sin(x), du = cos(x) dx`
  - model step 2 → line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - model step 3 → line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - model step 4 → line 3: `= sin^2(x)/2 + C`
  - fixture line 1: `Let u = sin(x), du = cos(x) dx`
  - fixture line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - fixture line 3: `= sin^2(x)/2 + C`
- Repeat 2 H13: fixture has 3 lines, model produced 4 steps; alignment [1, 2, 2, 3].
  - model step 1 → line 1: `Let u = x^2 - 4, du = 2x dx`
  - model step 2 → line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - model step 3 → line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - model step 4 → line 3: `= ln\|x^2 - 4\| + C`
  - fixture line 1: `Let u = x^2 - 4, du = 2x dx`
  - fixture line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - fixture line 3: `= ln\|x^2 - 4\| + C`
- Repeat 3 H3: fixture has 3 lines, model produced 4 steps; alignment [1, 2, 2, 3].
  - model step 1 → line 1: `Let u = sin(x), du = cos(x) dx`
  - model step 2 → line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - model step 3 → line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - model step 4 → line 3: `= sin^2(x)/2 + C`
  - fixture line 1: `Let u = sin(x), du = cos(x) dx`
  - fixture line 2: `∫ sin(x)cos(x) dx = ∫ u du = u^2/2 + C`
  - fixture line 3: `= sin^2(x)/2 + C`
- Repeat 3 H13: fixture has 3 lines, model produced 4 steps; alignment [1, 2, 2, 3].
  - model step 1 → line 1: `Let u = x^2 - 4, du = 2x dx`
  - model step 2 → line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - model step 3 → line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - model step 4 → line 3: `= ln\|x^2 - 4\| + C`
  - fixture line 1: `Let u = x^2 - 4, du = 2x dx`
  - fixture line 2: `∫ 2x/(x^2-4) dx = ∫ du/u = ln\|u\| + C`
  - fixture line 3: `= ln\|x^2 - 4\| + C`

Transcription fidelity at the known-wrong line (wrong set). "Reference target" (scorer-only, uses ground truth) asks whether the model's claim checks the line against the same reference as the fixture's `error_claim`; it is not one of round 1's categories and changes no outcome:

| Repeat | Fixture | Fidelity | Reference target | Model claim for that line | Fixture error_claim |
|---|---|---|---|---|---|
| Repeat 1 | H1 | faithful | same | `{"type":"derivative","of":"log(x^2 + 1)","wrt":"x","result":"1/(x^2+1)"}` | `{"type":"derivative","of":"log(x^2+1)","wrt":"x","result":"1/(x^2+1)"}` |
| Repeat 1 | H2 | faithful | same | `{"type":"derivative","of":"x^3 * cos(2*x)","wrt":"x","result":"3*x^2*cos(2*x) - x^3*sin(2*x)"}` | `{"type":"derivative","of":"x^3*cos(2*x)","wrt":"x","result":"3*x^2*cos(2*x)-x^3*sin(2*x)"}` |
| Repeat 1 | H6 | unchecked (none) | not compared (claim types differ: none vs antiderivative) | `{"type":"none","reason":"substitution definition"}` | `{"type":"antiderivative","integrand":"cos(x)","wrt":"x","result":"-sin(x)"}` |
| Repeat 1 | H7 | faithful | not compared (claim types differ: derivative vs equivalence) | `{"type":"derivative","of":"sqrt(4*x + 1)","wrt":"x","result":"1/(2*sqrt(4*x + 1))"}` | `{"type":"equivalence","from":"(1/2)*(4*x+1)^(-1/2)*4","to":"1/(2*sqrt(4*x+1))","vars":["x"]}` |
| Repeat 1 | H8 | faithful | same | `{"type":"derivative","of":"exp(x)*cos(x)","wrt":"x","result":"exp(x)*cos(x) + exp(x)*sin(x)"}` | `{"type":"derivative","of":"exp(x)*cos(x)","wrt":"x","result":"exp(x)*cos(x)+exp(x)*sin(x)"}` |
| Repeat 1 | H9 | faithful | same | `{"type":"antiderivative","integrand":"x/(x^2 + 1)","wrt":"x","result":"log(x^2 + 1)"}` | `{"type":"antiderivative","integrand":"x/(x^2+1)","wrt":"x","result":"log(x^2+1)"}` |
| Repeat 1 | H10 | faithful | different | `{"type":"derivative","of":"x*exp(-x)","wrt":"x","result":"-exp(-x) - exp(-x) - x*exp(-x)"}` | `{"type":"derivative","of":"exp(-x)-x*exp(-x)","wrt":"x","result":"-exp(-x)-exp(-x)-x*exp(-x)"}` |
| Repeat 1 | H14 | unchecked (none) | not compared (claim types differ: none vs equivalence) | `{"type":"none","reason":"equation rearrangement"}` | `{"type":"equivalence","from":"x^3-5*x^2","to":"x^3-3*x^2","vars":["x"]}` |
| Repeat 2 | H1 | faithful | same | `{"type":"derivative","of":"log(x^2 + 1)","wrt":"x","result":"1/(x^2+1)"}` | `{"type":"derivative","of":"log(x^2+1)","wrt":"x","result":"1/(x^2+1)"}` |
| Repeat 2 | H2 | faithful | same | `{"type":"derivative","of":"x^3 * cos(2*x)","wrt":"x","result":"3*x^2*cos(2*x) - x^3*sin(2*x)"}` | `{"type":"derivative","of":"x^3*cos(2*x)","wrt":"x","result":"3*x^2*cos(2*x)-x^3*sin(2*x)"}` |
| Repeat 2 | H6 | unchecked (none) | not compared (claim types differ: none vs antiderivative) | `{"type":"none","reason":"substitution definition"}` | `{"type":"antiderivative","integrand":"cos(x)","wrt":"x","result":"-sin(x)"}` |
| Repeat 2 | H7 | faithful | same | `{"type":"equivalence","from":"(1/2)*(4*x + 1)^(-1/2)*4","to":"1/(2*sqrt(4*x + 1))","vars":["x"]}` | `{"type":"equivalence","from":"(1/2)*(4*x+1)^(-1/2)*4","to":"1/(2*sqrt(4*x+1))","vars":["x"]}` |
| Repeat 2 | H8 | faithful | same | `{"type":"derivative","of":"exp(x)*cos(x)","wrt":"x","result":"exp(x)*cos(x) + exp(x)*sin(x)"}` | `{"type":"derivative","of":"exp(x)*cos(x)","wrt":"x","result":"exp(x)*cos(x)+exp(x)*sin(x)"}` |
| Repeat 2 | H9 | faithful | same | `{"type":"antiderivative","integrand":"x/(x^2 + 1)","wrt":"x","result":"log(x^2 + 1)"}` | `{"type":"antiderivative","integrand":"x/(x^2+1)","wrt":"x","result":"log(x^2+1)"}` |
| Repeat 2 | H10 | faithful | different | `{"type":"derivative","of":"x*exp(-x)","wrt":"x","result":"-exp(-x) - exp(-x) - x*exp(-x)"}` | `{"type":"derivative","of":"exp(-x)-x*exp(-x)","wrt":"x","result":"-exp(-x)-exp(-x)-x*exp(-x)"}` |
| Repeat 2 | H14 | unchecked (none) | not compared (claim types differ: none vs equivalence) | `{"type":"none","reason":"equation rearrangement"}` | `{"type":"equivalence","from":"x^3-5*x^2","to":"x^3-3*x^2","vars":["x"]}` |
| Repeat 3 | H1 | faithful | same | `{"type":"derivative","of":"log(x^2 + 1)","wrt":"x","result":"1/(x^2+1)"}` | `{"type":"derivative","of":"log(x^2+1)","wrt":"x","result":"1/(x^2+1)"}` |
| Repeat 3 | H2 | faithful | same | `{"type":"derivative","of":"x^3 * cos(2*x)","wrt":"x","result":"3*x^2*cos(2*x) - x^3*sin(2*x)"}` | `{"type":"derivative","of":"x^3*cos(2*x)","wrt":"x","result":"3*x^2*cos(2*x)-x^3*sin(2*x)"}` |
| Repeat 3 | H6 | unchecked (none) | not compared (claim types differ: none vs antiderivative) | `{"type":"none","reason":"substitution definition"}` | `{"type":"antiderivative","integrand":"cos(x)","wrt":"x","result":"-sin(x)"}` |
| Repeat 3 | H7 | faithful | same | `{"type":"equivalence","from":"(1/2)*(4*x + 1)^(-1/2)*4","to":"1/(2*sqrt(4*x + 1))","vars":["x"]}` | `{"type":"equivalence","from":"(1/2)*(4*x+1)^(-1/2)*4","to":"1/(2*sqrt(4*x+1))","vars":["x"]}` |
| Repeat 3 | H8 | faithful | same | `{"type":"derivative","of":"exp(x)*cos(x)","wrt":"x","result":"exp(x)*cos(x) + exp(x)*sin(x)"}` | `{"type":"derivative","of":"exp(x)*cos(x)","wrt":"x","result":"exp(x)*cos(x)+exp(x)*sin(x)"}` |
| Repeat 3 | H9 | faithful | same | `{"type":"antiderivative","integrand":"x/(x^2 + 1)","wrt":"x","result":"log(x^2 + 1)"}` | `{"type":"antiderivative","integrand":"x/(x^2+1)","wrt":"x","result":"log(x^2+1)"}` |
| Repeat 3 | H10 | faithful | different | `{"type":"derivative","of":"x*exp(-x)","wrt":"x","result":"-exp(-x) - exp(-x) - x*exp(-x)"}` | `{"type":"derivative","of":"exp(-x)-x*exp(-x)","wrt":"x","result":"-exp(-x)-exp(-x)-x*exp(-x)"}` |
| Repeat 3 | H14 | unchecked (none) | not compared (claim types differ: none vs equivalence) | `{"type":"none","reason":"equation rearrangement"}` | `{"type":"equivalence","from":"x^3-5*x^2","to":"x^3-3*x^2","vars":["x"]}` |

False-positive detail (control fixtures; what got flagged and against what):

- Repeat 1 H5 step 1 (line 1) `Take ln of both sides: ln y = x ln x` — transformation/equivalence: `{"type":"equivalence","from":"log(y)","to":"x*log(x)","vars":["x","y"]}`; valid points 4/12, disagreeing 4; first disagreement at x = 1.5106, y = 0.2875: student 0.623133, reference -1.24653.
- Repeat 2 H5 step 1 (line 1) `Take ln of both sides: ln y = x ln x` — transformation/equivalence: `{"type":"equivalence","from":"log(y)","to":"x*log(x)","vars":["x","y"]}`; valid points 4/12, disagreeing 4; first disagreement at x = 1.5106, y = 0.2875: student 0.623133, reference -1.24653.
- Repeat 3 H5 step 1 (line 1) `Take ln of both sides: ln y = x ln x` — transformation/equivalence: `{"type":"equivalence","from":"log(y)","to":"x*log(x)","vars":["x","y"]}`; valid points 4/12, disagreeing 4; first disagreement at x = 1.5106, y = 0.2875: student 0.623133, reference -1.24653.

Every model step for every fixture, repeat 1 (claim type → verdict):

- **H1**: 1→L1 derivation/derivative: mismatch; 2→L2 transformation/equivalence: verified; final derivative: mismatch
- **H2**: 1→L1 derivation/derivative: mismatch; 2→L2 transformation/equivalence: verified; final derivative: mismatch
- **H3**: 1→L1 conceptual/none: none; 2→L2 application/substitution: verified; 3→L2 derivation/antiderivative: verified; 4→L3 transformation/antiderivative: verified; final antiderivative: verified
- **H4**: 1→L1 conceptual/none: none; 2→L2 application/antiderivative: verified; final antiderivative: verified
- **H5**: 1→L1 transformation/equivalence: mismatch; 2→L2 derivation/implicit_derivative: verified; 3→L3 application/derivative: verified; final derivative: verified
- **H6**: 1→L1 conceptual/none: none; 2→L2 application/antiderivative: mismatch; 3→L3 derivation/antiderivative: mismatch; 4→L4 evaluation/definite_value: mismatch; 5→L5 evaluation/evaluation: mismatch; final definite_value: verified
- **H7**: 1→L1 transformation/equivalence: verified; 2→L2 derivation/derivative: verified; 3→L3 transformation/derivative: mismatch; final derivative: mismatch
- **H8**: 1→L1 derivation/derivative: mismatch; 2→L2 transformation/equivalence: verified; final derivative: mismatch
- **H9**: 1→L1 application/antiderivative: mismatch; 2→L2 evaluation/definite_value: mismatch; final definite_value: mismatch
- **H10**: 1→L1 derivation/derivative: verified; 2→L2 derivation/derivative: mismatch; 3→L3 transformation/equivalence: verified; final derivative: mismatch
- **H11**: 1→L1 derivation/derivative: verified; 2→L2 transformation/derivative: verified; final derivative: verified
- **H12**: 1→L1 derivation/implicit_derivative: verified; 2→L2 transformation/none: none; final implicit_slope: verified
- **H13**: 1→L1 conceptual/none: none; 2→L2 transformation/substitution: verified; 3→L2 application/antiderivative: verified; 4→L3 application/antiderivative: verified; final antiderivative: verified
- **H14**: 1→L1 conceptual/none: none; 2→L2 derivation/derivative: verified; final derivative: mismatch

## 5. Coverage

Counts over every model step in all 3 repeats (114 steps, harness_error fixtures excluded). Final claims are not included here.

By step_kind:

| step_kind | steps | verified | mismatch | unverifiable | none |
|---|---|---|---|---|---|
| transformation | 35 | 26 | 6 | 0 | 3 |
| derivation | 36 | 21 | 15 | 0 | 0 |
| application | 19 | 13 | 6 | 0 | 0 |
| evaluation | 9 | 0 | 9 | 0 | 0 |
| conceptual | 15 | 0 | 0 | 0 | 15 |

By claim type:

| claim type | steps | verified | mismatch | unverifiable | none |
|---|---|---|---|---|---|
| derivative | 30 | 17 | 13 | 0 | 0 |
| equivalence | 21 | 16 | 5 | 0 | 0 |
| none | 18 | 0 | 0 | 0 | 18 |
| substitution | 6 | 6 | 0 | 0 | 0 |
| antiderivative | 24 | 15 | 9 | 0 | 0 |
| implicit_derivative | 6 | 6 | 0 | 0 | 0 |
| definite_value | 6 | 0 | 6 | 0 | 0 |
| evaluation | 3 | 0 | 3 | 0 | 0 |

Unverifiable count per fixture (steps / final claim), per repeat:

| Fixture | Repeat 1 | Repeat 2 | Repeat 3 |
|---|---|---|---|
| H1 | 0 / decided | 0 / decided | 0 / decided |
| H2 | 0 / decided | 0 / decided | 0 / decided |
| H3 | 0 / decided | 0 / decided | 0 / decided |
| H4 | 0 / decided | 0 / decided | 0 / decided |
| H5 | 0 / decided | 0 / decided | 0 / decided |
| H6 | 0 / decided | 0 / decided | 0 / decided |
| H7 | 0 / decided | 0 / decided | 0 / decided |
| H8 | 0 / decided | 0 / decided | 0 / decided |
| H9 | 0 / decided | 0 / decided | 0 / decided |
| H10 | 0 / decided | 0 / decided | 0 / decided |
| H11 | 0 / decided | 0 / decided | 0 / decided |
| H12 | 0 / decided | 0 / decided | 0 / decided |
| H13 | 0 / decided | 0 / decided | 0 / decided |
| H14 | 0 / decided | 0 / decided | 0 / decided |

Derivative-based checks (derivative / antiderivative / substitution / implicit): 66; needed the finite-difference fallback: 0.
Steps the model labelled `derivation`: 36; of these math.js returned verified 21, mismatch 15, unverifiable 0, none 0.

Claims the frozen checker could not process (it catches the exception and returns `unverifiable`; the pipeline did not break, so these are not harness_errors): none.

## 6. Error-shape analysis (rounds 1 and 2)

Every step with a `mismatch` verdict, deduplicated across repeats (identical fixture, step index and transcribed claim). Report-only: `shape.js` re-evaluates student value S and reference R at the checker's sample points and never changes a verdict. Points with R = 0 skipped; ≥ 4 valid points required. Final claims are not included. Definite-integral and arithmetic claims have no free variable (one comparison), so they are always `insufficient_points`.

| Round | Fixture | Step | Step text | Claim type | Shape | Constant | Repeats |
|---|---|---|---|---|---|---|---|
| 1 | W1 | 2 | `= cos(x^2) * e^x + sin(x^2) * e^x` | derivative | no_simple_shape | — | 1, 2, 3 |
| 1 | W1 | 3 | `= e^x (cos(x^2) + sin(x^2))` | derivative | no_simple_shape | — | 1, 2, 3 |
| 1 | W2 | 1 | `f'(x) = [x^2 * 1 - (x + 1) * 2x] / (x + 1)^2` | derivative | sign_flipped | -1 | 1, 2, 3 |
| 1 | W3 | 2 | `= ln\|2x + 1\| + C` | antiderivative | constant_factor | 2 | 1, 2, 3 |
| 1 | W4 | 2 | `∫ x cos(x^2) dx = ∫ cos(u) du` | substitution | constant_factor | 2 | 1, 2, 3 |
| 1 | W4 | 4 | `= sin(x^2) + C` | antiderivative | constant_factor | 2 | 1, 2, 3 |
| 1 | W5 | 2 | `∫ from 1 to 2 of 2x e^(x^2) dx = ∫ from 1 to 2 of e^u du` | definite_equivalence | insufficient_points | — | 1, 2, 3 |
| 1 | W6 | 2 | `∫ x e^x dx = x e^x + ∫ e^x dx` | antiderivative | no_simple_shape | — | 1, 2, 3 |
| 1 | W6 | 3 | `= x e^x + e^x + C` | antiderivative | no_simple_shape | — | 1, 2, 3 |
| 1 | W7 | 3 | `= 24x(27x^6 - 54x^4 + 12x^2 - 8)` | derivative | no_simple_shape | — | 1, 2, 3 |
| 1 | W7 | 4 | `= 648x^7 - 1296x^5 + 288x^3 - 192x` | derivative | no_simple_shape | — | 1, 2, 3 |
| 1 | W8 | 2 | `= x * 2^(x - 1) + 3x^2` | derivative | no_simple_shape | — | 1, 2, 3 |
| 1 | W9 | 1 | `2x + (y + x dy/dx) + 2y = 0` | implicit_derivative | no_simple_shape | — | 1, 2, 3 |
| 1 | W10 | 3 | `= 12` | evaluation | insufficient_points | — | 1, 2, 3 |
| 2 | H1 | 1 | `f'(x) = \frac{1}{x^2+1}` | derivative | no_simple_shape | — | 1, 2, 3 |
| 2 | H2 | 1 | `Using the product rule and chain rule together: f'(x) = 3x^2 cos(2x) - x^3 sin(2x)` | derivative | no_simple_shape | — | 1, 2, 3 |
| 2 | H5 | 1 | `Take ln of both sides: ln y = x ln x` | equivalence | no_simple_shape | — | 1, 2, 3 |
| 2 | H6 | 2 | `∫ x cos(x) dx = -x sin(x) + ∫ sin(x) dx` | antiderivative | sign_flipped | -1 | 1, 2, 3 |
| 2 | H6 | 3 | `= -x sin(x) - cos(x)` | antiderivative | sign_flipped | -1 | 1, 2, 3 |
| 2 | H6 | 4 | `From 0 to π/2: (-(π/2) - 0) - (0 - 1) = 1 - π/2` | definite_value | insufficient_points | — | 1, 2, 3 |
| 2 | H6 | 5 | `= π/2 - 1` | evaluation | insufficient_points | — | 1, 2, 3 |
| 2 | H7 | 3 | `which simplifies to 1/(2 sqrt(4x+1))` | derivative | constant_factor | 0.25 | 1 |
| 2 | H7 | 3 | `which simplifies to 1/(2 sqrt(4x+1))` | equivalence | constant_factor | 0.25 | 2, 3 |
| 2 | H8 | 1 | `\frac{d}{dx}[e^x \cos x] = e^x \cos x + e^x \sin x` | derivative | no_simple_shape | — | 1, 2, 3 |
| 2 | H9 | 1 | `= [ln(x^2+1)]_0^1` | antiderivative | constant_factor | 2 | 1, 2, 3 |
| 2 | H9 | 2 | `= ln 2` | definite_value | insufficient_points | — | 1, 2, 3 |
| 2 | H10 | 2 | `f''(x) = -e^(-x) - e^(-x) - x e^(-x)` | derivative | no_simple_shape | — | 1, 2, 3 |

| Shape | Round 1 rows | Round 2 rows |
|---|---|---|
| sign_flipped | 1 | 2 |
| constant_factor | 3 | 3 |
| constant_offset | 0 | 0 |
| no_simple_shape | 8 | 5 |
| insufficient_points | 2 | 3 |

## 7. What the student would see

Repeat 1, every wrong-set fixture. Generated exactly as in round 1: rendered from checker output only (verbatim step text, math.js-computed reference, sampled values). No AI-written explanation. The heading line is fixture metadata for the reader, not part of the student-facing text.

### H1 — localized *(fixture: chain rule dropped inside ln (LaTeX input); wrong at line 1)*

- Step 1 — you wrote: `f'(x) = \frac{1}{x^2+1}`.
- The derivative of log(x ^ 2 + 1) is 2 * x / (x ^ 2 + 1).
- At x = 0.37, your step gives 0.879585; it should give 0.650893.

### H2 — localized *(fixture: product + chain combined in one line, inner factor dropped; wrong at line 1)*

- Step 1 — you wrote: `Using the product rule and chain rule together: f'(x) = 3x^2 cos(2x) - x^3 sin(2x)`.
- The derivative of x ^ 3 * cos(2 * x) is 3 * x ^ 2 * cos(2 * x) - 2 * x ^ 3 * sin(2 * x).
- At x = 0.37, your step gives 0.269134; it should give 0.23498.

### H6 — mislocalized *(fixture: wrong v in parts setup + sign slip at the end; errors cancel, final answer correct; wrong at line 1)*

- Step 2 — you wrote: `∫ x cos(x) dx = -x sin(x) + ∫ sin(x) dx`.
- The derivative of -x * sin(x) is -(sin(x) + x * cos(x)) (plus the integrand still left to integrate: 1 * sin(x)), but the integrand is x * cos(x).
- At x = 0.37, your step gives -0.344961; it should give 0.344961.

### H7 — localized *(fixture: simplification slip after a correct chain rule (words + fractional powers); wrong at line 3)*

- Step 3 — you wrote: `which simplifies to 1/(2 sqrt(4x+1))`.
- The derivative of sqrt(4 * x + 1) is 2 / sqrt(4 * x + 1).
- At x = 0.37, your step gives 0.3175; it should give 1.27.

### H8 — localized *(fixture: derivative of cos remembered with the wrong sign (LaTeX); wrong at line 1)*

- Step 1 — you wrote: `\frac{d}{dx}[e^x \cos x] = e^x \cos x + e^x \sin x`.
- The derivative of exp(x) * cos(x) is exp(x) * (cos(x) - sin(x)).
- At x = 0.37, your step gives 1.87329; it should give 0.826239.

### H9 — localized *(fixture: skipped steps, missing 1/2 in antiderivative; wrong at line 1)*

- Step 1 — you wrote: `= [ln(x^2+1)]_0^1`.
- The derivative of log(x ^ 2 + 1) is 2 * x / (x ^ 2 + 1), but the integrand is x / (x ^ 2 + 1).
- At x = 0.37, your step gives 0.650893; it should give 0.325446.

### H10 — localized *(fixture: second derivative, product-rule sign slip; wrong at line 2)*

- Step 2 — you wrote: `f''(x) = -e^(-x) - e^(-x) - x e^(-x)`.
- The derivative of x * exp(-x) is exp(-x) * (1 - x).
- At x = 0.37, your step gives -1.63704; it should give 0.435163.

> Reader note (not student-facing): the model checked this line against a different reference than the fixture's `error_claim` (`derivative` of `exp(-x)-x*exp(-x)`). The line is wrong, so the flag is right, but the "it should give" figure above is not the value this line should have.

### H14 — detected_not_localized *(fixture: problem copied wrong, then differentiated correctly; wrong at line 1)*

- Your final answer — you wrote: `f'(x) = 3x^2 - 6x`.
- The derivative of x ^ 3 - 5 * x ^ 2 is 3 * x ^ 2 - 10 * x.
- At x = 0.37, your step gives -1.8093; it should give -3.2893.

## 8. Limitations

- Still typed input — not handwriting or photos.
- Still author-written errors, not observed from real students — but unseen by the prompt: `segment.js` was written in round 1 before these fixtures existed and is unchanged.
- One model (`claude-sonnet-4-5`), temperature 0. Calculus only. 14 fixtures (8 wrong, 6 controls).
- Repeats are close to one sample: raw model output was byte-identical across all 3 repeats for 11/14 fixtures.
- Frozen-file rule: observed — `segment.js` and `claims.js` were not edited (sha256 before = after, and equal to the round-1 commit). Any fixture that broke the frozen pipeline is recorded as `harness_error`, not fixed.
- Expressions in §7 are raw `math.simplify()` output, not formatted for students. The wording template is round 1's harness template, not a designed product string.
- Equation rearrangements (moving terms, dividing both sides) are left unchecked (claim type `none`) — this covers several lines in H5, H12 and H6-style setup lines.
- Claims with no free variable (definite integrals, arithmetic) are one numeric comparison; error-shape analysis cannot classify them.
- Step alignment to fixture lines is by normalized text match (whitespace removed, case-folded; containment as fallback), same as round 1. It is a scoring aid, not product logic.
- Sampling: single-variable points [0.37,1.13,2.29,3.41,0.83,1.71,-0.71,-1.53,-2.47,2.93,0.59,4.17]; multi-variable tuples from mulberry32 seed 0x5eed2026.
- `ref≠` on H10: the model checked the line as "derivative of `x*exp(-x)`". A correct line (`exp(-x) * (x - 2)`) transcribed the same way would get **mismatch** from the checker (computed deterministically here, no model call). The model's behaviour on a correct line of this shape is untested — no control in either round has one.

## 9. Reviewer notes (harness author, after reading `results_holdout.json`)

Hand-written against the model execution of 2026-11-29T19:30:43.685Z. They explain outcomes above; they change no verdict or score. segment.js and claims.js were not edited in response to any of them (frozen-file rule).

- **H5 false positive — schema gap, not domain.** Line 1 `ln y = x ln x` is an equation that holds *because* y = x^x. The frozen schema has no claim type for "this equation follows from the given relation", so the model used `equivalence` from `log(y)` to `x*log(x)` with x and y as independent variables; math.js then samples (x, y) pairs that don't lie on y = x^x and disagrees. The brief anticipated `unverifiable` on H5 for domain reasons (acceptable); what happened is a `mismatch` on a correct line (not acceptable under the bar). Lines 2 and 3 and the final answer all verified. Under the product spec this would tell a student a correct step is wrong.
- **H10 `localized` against the wrong reference.** The prompt rule "a line giving an expression for f'(x)… is the derivative of the ORIGINAL function" fired on the `f''(x) = …` line, so the model checked it against f′ instead of f″. The student's line is wrong either way, so the flag is right, but the student-facing "it should give 0.435163" is f′(0.37), not f″(0.37). The final claim was transcribed the same way. See the counterfactual in §8: on a correct second-derivative answer this transcription would be a false positive.
- **H6 — "final right, step wrong" is shown, one line late.** The planted error is in the setup line (v = −sin x), which the prompt classifies as a substitution definition (`none`) — setup lines are invisible to this schema. The consequence is flagged on line 2 (shape: `sign_flipped`), and the later sign slip on line 5 is also flagged, while the final answer verifies. A student would see a right final answer with wrong working, pointed at line 2.
- **H14 — detected at the final answer, not at the miscopy.** Line 1 (the miscopied f) was labelled `none` (equation rearrangement); line 2 was faithfully checked as the derivative of the *miscopied* function and verified. Only the final claim, which the prompt ties to the original problem, caught it. The diagnostic shows the correct derivative of the real problem.
- **H3/H13 drift is benign.** The model split `∫ … = ∫ u du = u^2/2 + C` into a substitution step and an antiderivative step (both aligned to line 2); both verified.

