# Proof Details Panel — Notes for the Design Pass

Input for the upcoming mockup-first redesign of this surface. Revised after a
founder correction: the first pass of this brief treated the CAS/audit data
gap below as a design-pass item to log. It wasn't — the data existed and
simply wasn't being read, which is a bug. It's fixed now (see bottom
section). Information hierarchy, vocabulary, and visual redesign are still
deferred to the design pass.

## What it currently shows

Toggled by the "Proof details" action-cluster link
(`frontend/src/app/page.tsx`, `showProofDetails` state). Renders one row per
non-empty field via `getVerificationDetails()`, reading from
`(advancedVerifResult ?? artifact)` — the same live-result-first precedence
used elsewhere on the page:

- **Method** — always present (e.g. "Substitution", "System Substitution",
  "Wolfram Cas", "Cross Method Audit"). Falls back to the literal string
  "Verification" when `verification.method` is `null`.
- **Check type** — `meta.type` (e.g. "system", "inequality-mvp",
  "numeric-expression") when present — Tier-1 (math.js) diagnostics.
- **Max residual**, **Residuals** — numeric error magnitude(s) from the
  Tier-1 check.
- **Inside/Outside test point**, **Problem/Answer operator** — inequality-MVP
  diagnostic fields.
- **Evaluated values** — the variable scope extracted from the model's
  answer (e.g. `x = 2.5, y = -3.33`).
- **CAS verdict, Expression checked, Wolfram result** — when Advanced
  Verification (math) has run. Previously missing entirely (see below).
- **Audit verdict, Audited answer, Audit method, Confidence, Dimensional
  analysis** — when Cross-Method Audit (physics) has run. Previously
  missing entirely.

Every row is plain text (JetBrains Mono), no KaTeX/LaTeX rendering happens in
this panel — the equations themselves live in the always-visible solution
sections above it, not here.

## What's structurally weak about it

- **The "Method" row is unconditional**, so `verificationDetails` is never
  actually empty — the "Detailed verification metadata is not available for
  this result" fallback text is dead code. For a `checked`/`not_verified`
  result with no Tier-1 or CAS/audit data, the panel still opens and shows a
  lone "Method: Verification" row — a diagnostic-looking box with nothing
  diagnostic in it.
- **Field selection is a raw dump of whatever data happens to be
  available**, not a designed vocabulary. The label set is an accretion of
  whatever each verification path (six-plus independent Tier-1 functions,
  plus CAS, plus audit) happened to produce. There is no single "this is
  what proof means" narrative — it reads as a debug dump, not evidence built
  for a student, even now that the CAS/audit rows are populated.
- **No connection back to the solution steps.** The panel is a flat list
  next to the answer, not tied to *which* step it's validating. Step-level
  verification (`step_kind` classification, per CLAUDE.md §6, not yet built)
  is the natural fix — proof detail belongs next to the step it proves, not
  in a separate unstructured drawer.
- **Raw variable names as labels** ("x = 2.5") assume the reader already
  knows what `x` refers to in this problem — no unit, no restatement of what
  was solved for.
- **CAS/audit results now duplicate the confirmed/discrepancy split** on the
  answer card above — that split already shows the Wolfram result / audit
  answer visually (two-column comparison). The Proof Details panel now shows
  the same facts again as plain text rows. Not wrong, but redundant — worth
  the design pass asking whether these should be one surface, not two.

## What the design pass should reconsider

- Whether this panel should exist as a separate drawer at all, or whether
  proof detail belongs inline per-step (this is the direction step-level
  verification already points).
- A real vocabulary for what "proof" means per check type, instead of a
  field-list accretion — now spanning Tier-1 *and* CAS/audit data, the
  inconsistency is more visible, not less.
- Suppressing the panel entirely (or replacing it with an honest
  "nothing to show" state) when there is no real diagnostic of any kind —
  currently it always renders at least the Method row.
- Whether the CAS/audit rows here and the confirmed/discrepancy split above
  should be unified into one proof surface instead of two separate
  renderings of the same underlying facts.
- Whether raw variable names need any framing/labeling to be legible to a
  first-time viewer.

## What this brief fixed (functional only, not redesign)

- **`getVerificationDetails()` now reads `artifact.cas`/`artifact.audit`.**
  This was the real bug behind "nearly empty after CAS ran": Advanced
  Verification's result (`wolfram_result`, `expression_checked`,
  `audit_answer`, `confidence`, dimensional analysis) was always computed
  and already displayed elsewhere on the page (the confirmed/discrepancy
  split), but `getVerificationDetails()` only ever read
  `artifact.verification.meta` — which `applyAdvancedVerification()` never
  populates, since it only updates badge/certainty/reason_code/method/
  user_reason. Live-confirmed: a differentiation problem's panel went from
  one row (`Method: Wolfram Cas`) to four (`Method`, `CAS verdict`,
  `Expression checked`, `Wolfram result`) with real data, no overflow.
  Mechanical extension of the panel's existing row-per-fact pattern — no new
  component, no hierarchy decision.
- Call site changed to read `(advancedVerifResult ?? artifact)` instead of
  `artifact` alone, so a just-completed CAS/audit run reaches the panel in
  the same session, not only after a reload.
- `formatValue()`: flat objects (the variable `scope`) render as
  `x = 2.5, y = -3.33` instead of raw `{"x":2.5,"y":-3.33}` JSON. Long
  unbroken strings get `break-words` on the value container so they wrap
  inside their box instead of overflowing/clipping.
- `formatMethodLabel()`: guarded against non-string `method` values
  (defensive — protects against malformed/historical data crashing the
  panel with a `.replace` call on a non-string).
- No field selection *vocabulary*, hierarchy, or visual redesign — the
  CAS/audit rows use the exact same generic label/value shape the Tier-1
  rows already used. No new components.
