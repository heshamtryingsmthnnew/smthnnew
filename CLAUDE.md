# CLAUDE.md — Ergo: Persistent Project Context

This file is loaded automatically by Claude Code on every session.
It encodes the full product philosophy, architecture, locked decisions, current code state,
implementation priorities, business model, and all pivots made during development.
Do not drift from these principles without explicit founder approval.

---

## 1. What This Product Is

**Ergo.** is an AI-powered math and physics solver.
The period in "Ergo." is intentional and must always be present.

It is **NOT**:
- A chat UI or ChatGPT wrapper
- A homework solver or study app
- A split-panel dashboard
- An "engineering only" tool (this was an earlier positioning, now abandoned)

It **IS**:
- A trust-first, accuracy-first solver for anyone who needs a correct answer they can rely on
- A product whose core differentiator is **visible correctness / visible validation / legible trust**
- A focused solving surface: type problem → see answer → trust state visible immediately → follow the work → inspect deeper only if needed
- Broad audience: engineers, grad students, researchers, advanced students, professionals — anyone who has been burned by a confident wrong AI answer
- Built for students in technical programs — advanced undergrad, grad students, anyone
  working through math-heavy coursework who needs a correct verifiable answer.
  Not a homework helper. Not a tutor. A precision instrument with a student audience.
The product should feel **engineered, minimal, precise, trustworthy without noise, powerful without clutter.**
It should feel like an environment, not a webpage.

---

## 2. Product Name & Brand

**Name:** Ergo.
**Slogan:** The answer, and the proof.
**Why Ergo:** "Ergo" means "therefore" — the word at the conclusion of every proof. The period signals finality. The answer is delivered and the case is closed.

### Font system (locked)
- **DM Serif Display** — ONLY for the `Ergo.` wordmark and the slogan "The answer, and the proof." in the empty state. Nothing else.
- **Geist Sans** — all UI: body, labels, buttons, badges, input, placeholders, section titles, nav, everything else
- **JetBrains Mono** — ONLY for verification proof detail values: residuals, evaluated values, method labels, numeric proof metadata
- KaTeX handles equation rendering fonts independently — do not touch

### Color system (locked)
Monochrome cool. Zero blue anywhere except functional badge colors.
```
Page background:     bg-zinc-950
Surfaces/cards:      bg-white/[0.04] to bg-white/[0.06]
Borders/dividers:    border-white/[0.06] to border-white/[0.10]
Primary text:        text-white
Secondary text:      text-zinc-400
Meta text:           text-zinc-500
Placeholder:         text-zinc-600
Primary button:      bg-white text-zinc-950 hover:bg-zinc-100
Secondary buttons:   bg-white/[0.08] text-zinc-200 border border-white/[0.10]
```

Verification badge colors — functional signals, never change:
```
Verified:            border-emerald-500/30 bg-emerald-500/10 text-emerald-300
Checked:             border-white/20 bg-white/[0.06] text-zinc-300
Discrepancy:         border-amber-500/30 bg-amber-500/10 text-amber-300
Not verified:        border-white/10 bg-white/[0.04] text-zinc-400
```

---

## 3. Core Product Philosophy (Locked)

- **Trust must be visible.** Verification state and one-line proof summary always shown without any click
- **Depth is optional.** Proof details, concept explanations, graph, advanced verification are on-demand only
- **One place per idea.** No duplication of controls, no repeated text, no competing focal areas
- **Task completion first, learning second.** Procedural solve flow always fully visible. Conceptual explanations behind optional expansion
- **Minimalism ≠ hiding everything.** It means no wasted elements and no friction
- **The interface should feel like an environment, not a webpage.** Every element earns its place

### Always Visible (No Click Required)
- Input, Final answer, Verification badge, One-line verification summary (user_reason), Overview, Procedural solution sections

### On-Demand Only
- Proof details (drawer), "Why this works" toggle, Graph (modal), Advanced verification, Suggestions (failure states only)

---

## 4. Product Direction Pivots (Important History)

### Pivot 1: "Engineering only" → Broad accuracy-first positioning
Originally "Engineering Solver" for engineers specifically.
**Changed:** Target is now anyone needing a correct verifiable answer.
The engineering-grade standard (accuracy, verification, no hand-holding) is kept.
The exclusive "engineers only" label is dropped.
Reason: it was a distribution constraint, not a product advantage.

### Pivot 2: Right rail removed
Had a persistent right rail with graph and verification panels.
**Changed:** Removed entirely. Action cluster under answer + overlays on demand.
Reason: linear interaction model, rail split attention and duplicated controls.

### Pivot 3: Name change
"Engineering Solver" → **Ergo.**
Reason: generic name limited perceived audience. Ergo. signals rigor and finality.

### Pivot 4: Study mode → Interactive mode
**Changed:** "Study mode" reframed as **Interactive mode**.
Reason: "study" carried student/homework connotations.
Interactive mode is a persistent user preference (never resets between solves).
Will eventually enable conversational, concept-driven interaction.
Currently UI-scaffolded only — full behavior is a future phase.

### Pivot 5: Separate normalization call → Embedded in solution call
Originally planned as a separate Haiku API call for Tier 2 normalization.
**Changed:** Normalization is embedded in the solution generation prompt.
The same Sonnet call returns a `normalized_expression` field alongside the solution.
Reason: zero extra cost, zero extra latency, simpler architecture.

### Pivot 6: OpenAI → Anthropic (Claude) ✅ COMPLETE
Migrated entirely to Anthropic SDK (@anthropic-ai/sdk v0.88.0).
Solution generation: claude-sonnet-4-5
Normalization embedded in solution call — no separate model needed.
OpenAI fully removed from codebase.

### Pivot 7: Per-user data layer added
Phase 4 introduces Supabase as the data backbone. Auth, history, and the
library all live in Postgres. Anonymous solves still work fully — auth is
optional, surfaces history. The library accumulates regardless of auth state.

### Pivot 9: Batch as workflow tool, not answer dump
Phase 5 adds batch solve. Design discipline locked: click-through-only-
for-answers, no bulk export, discrepancy-first navigation. Batch must
make verification more visible per problem, not less, even though more
problems are processed at once. This is the line that keeps Ergo aligned
with trust-first identity rather than drifting toward homework-dump.

### Pivot 8: Deployment re-sequenced after feature build
Original plan was to deploy a single-solve product first (old Phase 4),
then add auth and features. Re-sequenced so that History + Auth + Batch
ship before deployment. Rationale: the public's first exposure to Ergo
should be the workflow product, not a single-feature version that would
generate "neat, never came back" reactions. Deployment becomes Phase 6.

### Pivot 10: Sessions promoted to first-class entities
Phase 5a originally specced sessions as derived from a session_id column on
the solves table, with no sessions table. **Changed:** sessions are now a
real `sessions` table with id, owner, name, source, created_at, last_solve_at.
Reason: the derived-from-solves model could not hold a persisted rename, an
explicit batch-session name, and auto-naming at the same time without
contradiction. An entity table resolves all three cleanly and is the natural
model for future session sharing/export. The 4-hour clustering rule still
decides which session a new solve attaches to — it now runs in an atomic
Postgres function rather than a JS-layer query. Full reasoning in
STRATEGIC_DECISIONS.md.

---

## 5. Layout Blueprint (Implemented)

### Header
- Left: `Ergo.` in DM Serif Display
- Right: profile avatar circle + plain three-line menu icon (no circle on menu)
- `bg-zinc-950` solid — dot pattern does not show through
- `border-b border-white/[0.06]`
- NO subtitle, NO mode toggles, NO history in header

### Empty State
- Dot pattern background: fades around input center, disappears on solve
- Slogan centered at ~42% viewport, DM Serif Display, text-2xl, text-zinc-300
- Input composer centered at ~62% viewport, ~680–700px wide, compact height
- Nothing else

### Input Composer
- **Idle:** centered, ~680–700px wide, ~62% viewport
- **Active:** bottom-anchored, full content width, 380ms ease-out
- Triggers active on `loading || !!artifact`
- Floating, no outer panel/border
- Math/Physics tabs: left, flush with input box left edge
- Interactive bookmark tab: right, partially overlaps top edge of input, behind input (z-index) when inactive, lifts forward when active, dot indicator (dim → white)
- Enter submits, Shift+Enter newline
- Image upload icon (visual only, backend future)
- Σ math keyboard, Solve → button

### Workspace Controls
- History icon: top-left of workspace, quiet, placeholder
- Interactive mode: bookmark tab on input composer

### Session Tab (Phase 5a)
- Fixed top-0, h-9, centered in content area.
  left: calc(50% + sidebarWidth/2), transform: translateX(-50%).
  Responsive to sidebar collapse state via sidebarWidth computed var.
  z-[26] — sits above sticky answer bar (z-[25]), below left panel (z-30).
- Notch shape: opaque container attached flush to the top edge — no top
  border, no gap above. Bottom corners rounded only, top corners square.
  Border on visible (bottom + sides) edges only, white/[0.08] family.
  Fill matches the answer-card material family (opaque zinc step, e.g.
  bg-zinc-900) — reads as the same surface as the answer card it caps,
  not contrasting chrome.
- Empty state: DM Serif Display "Ergo." renders at full opacity inside
  the notch — legible identity, not a watermark.
- After first solve: wordmark crossfades to session title (Geist Sans).
  200–300ms content swap inside the same opaque notch. Notch width eases
  between the two content widths.
- After 2+ solves in session: forward/back arrows render OUTSIDE the
  notch, as independent frame elements flanking its left/right edges —
  decoupled from the notch's content-crossfade/width animation. Arrows
  mount/unmount on their own without causing layout jump.
- Click title: inline rename (contentEditable or input swap).
- Sticky answer bar shifts from top-0 to top-9 to sit directly below
  session tab. Both are always-present strips; sticky bar still uses
  IntersectionObserver to slide in only when answer box scrolls out of view.
- Solution view: pt-20 to accommodate both strips stacked at the top.

### Solve Surface
- Final Answer: `bg-white/[0.04] border border-white/[0.08]`, no glow
- Badge + user_reason: always visible
- Action cluster: `Proof details` | `Advanced verification` | `View graph`
- FlowDividers between sections
- Overview, Solution sections (always visible), "Why this works" toggle

---

## Product Identity — Checking

- **Checking is the product identity. Solving is the free-tier discovery
  surface.** The core interaction: a student arrives holding a candidate
  answer they don't trust — their own work, an AI's output, a peer's
  solution — and Ergo renders a verdict with step-level proof. This
  inverts the original solve-first framing.
- **Why:** verification is invisible to a user who can't already solve the
  problem ("Verified" is decoration on a solve). It becomes fully legible
  the moment the user brings an answer they're unsure about. Checking
  makes the trust architecture the product instead of a badge on the
  product.
- **The step-level diagnostic is the conversion engine.** "Your answer is
  wrong, and here is the exact step where it broke, with both evaluated
  forms" — pointed at the student's work, not just model output — is the
  Pro feature worth paying for before an exam. Its quality is the top
  product priority. Bar: good enough that one student tells another about
  the moment it caught their mistake.
- **The environment emerges; it is never announced.** Sessions/collections
  are the destination, not the launch message. Build the substrate
  functional and quiet; invest nothing past functional; let students
  discover organized checked coursework at exam time. "Ergo is an
  environment" is a category, not a hook.
- **Verification engine freeze — precise scope:** Tier 1/2/3 *coverage and
  accuracy* receive no further investment beyond what the check flow
  strictly requires. This freeze does NOT cover applying the existing
  step-verification architecture (step_kind classification + deterministic
  equivalence) to user-submitted work — that application is the top
  priority, not an exception. The frozen thing is engine breadth; the
  prioritized thing is engine aim.
- **The one-sentence definition is open** — see STRATEGIC_DECISIONS.md,
  "The sentence."

---

## 6. Validation Architecture (Locked)

### Tier 1 — Deterministic (Default)
math.js: equations, systems, inequalities, numeric expressions. Free, instant.

### Tier 2 — Normalization (Embedded, Zero Extra Cost)
NOT a separate API call. The solution generation call also returns `normalized_expression`.
Stored in artifact, used for deterministic validation retry if raw input fails parsing.

### Tier 3 — CAS / Advanced Verification (User-Invoked, Paid)
Triggered by "Advanced verification" button. Gated behind Pro tier.

### Step-Level Verification (locked)

Pre-Deployment Phase 5b feature. Architecture is final.

**What it does:** Each solution section is classified by step kind.
Only deterministically-checkable steps are verified. All others are
labeled honestly. No AI correctness judgment anywhere in this path.

**Model output change — one new field per section:**
`step_kind: 'transformation' | 'derivation' | 'application' | 'evaluation' | 'conceptual'`
No new LaTeX fields. Zero additional equation output. Negligible token cost.

**Server verification logic (deterministic only, no AI):**
- `transformation` — equivalence check: compare this section's
  `summary_latex` against the previous section's `summary_latex`
  using existing numeric sampling (math.js). Verdict: verified |
  mismatch | unverifiable. Never false-positive — inconclusive
  sampling falls through to unverifiable, never mismatch.
- `evaluation` — numeric equality check on both sides if evaluable.
- `derivation`, `application`, `conceptual` — not equivalence-checkable.
  No badge. Labeled honestly in UI. Never faked as verified.

**Free vs Pro gating:**
- Free: step badges visible on transformation/evaluation sections
  (verified / mismatch / unverifiable / method-applied labels)
- Pro: step diagnostic on mismatch — which step failed, evaluated
  forms on both sides. Diagnostic is informational only. Never
  overrides the final answer badge.

**Hard rule:** The model classifies step_kind only. It never assesses,
confirms, or checks correctness of any step. Classification is a
labeling task. Deterministic math.js is the sole correctness authority
for transformation steps. Fully consistent with the no-AI-checks-AI rule.

**Bridge to future proprietary CAS:**
The step_kind taxonomy is permanent infrastructure. When a proprietary
CAS ships (logged in STRATEGIC_DECISIONS.md), derivation and application
steps gain verification coverage without any refactor. The UI and
architecture are unchanged — more step kinds earn badges over time.

**Strategic note (checking repositioning):** the diagnostic must work on
**user-submitted work** — not just model output — and its quality on real
wrong answers is the make-or-break product priority. The architecture here
(step_kind labeling by the model, deterministic equivalence as sole
correctness authority) is unchanged; extension to user-submitted input is
specced in the forthcoming check-mode decision sheet, not here.

### Hard Rule — "No AI Checks AI" Scope

This prohibition applies specifically to math correctness verification.
AI must never be used to confirm whether a math answer is correct —
deterministic validation (Tier 1 math.js, Tier 3 CAS) is the only
correctness authority for math.

Physics is exempt from this rule for the following reason: the physics
problem space is too broad for deterministic validation. For physics,
a second AI call solving via a genuinely different method (different
physical framework or approach) constitutes a legitimate audit — not
a correctness check. The two calls are independent. Disagreement
between them is a real signal. Agreement is weak confirmation, not proof.
The audit result is always labeled as an audit, never as verification.

---

## 7. AI Model Architecture (Locked)

- Solution generation: claude-sonnet-4-5
- Physics audit: claude-sonnet-4-5 (physicsAudit.js)
- Normalization: embedded in solution call — no separate model
- CAS future: claude-sonnet-4-5
- OpenAI: fully removed
- Haiku evaluated on 8-problem test matrix (MODEL_COMPARISON.md) — scored 100% of Sonnet quality, but reverted to Sonnet by founder decision.

---

## 8. Business Model

### Tiers
- **Free:** 15 queries/day AND 120/month (calendar-month window, whichever
  hits first), single-solve only, no CAS, no advanced verification,
  no batch, no collections, no export. 3 free Advanced Verification /
  Cross-method audit "taste" checks per calendar month, plus one uncounted
  auto-fire check on the very first solve for a given identity, ever (not
  page-session-scoped — see Phase 6b below).
- **Pro:** $12/month — unlimited single-solve (both quotas lifted), unlimited
  CAS/advanced verification, full history, batch (up to 50/batch),
  collections, export

### Billing state (Phase 6b — locked)
`billing_profiles` (Supabase table, keyed by `user_id`) is the sole source of
truth for Pro status — never a client-supplied claim. Columns: `user_id`,
`stripe_customer_id`, `stripe_subscription_id`, `status`, `current_period_end`,
`updated_at`. Written only by the Stripe webhook handler (`POST
/billing/webhook`), from the authoritative Stripe Subscription object, never
inferred from event type. **isPro rule:** `status IN ('active', 'trialing')`
AND `current_period_end` is in the future (1-day clock-skew grace). `past_due`
is not Pro. Read (with a ≤60s in-process cache) by `backend/billing.js`'s
`requirePro` middleware and every quota/taste check — see Section 10 for the
full implementation and Section 9's Phase 6b entry for what shipped.

### Unit Economics
- Cost per query: ~$0.004–0.005 (one Sonnet call, normalization embedded)
- Free user monthly cost: ~$1.00
- Pro user monthly cost: ~$3.75
- Gross margin per Pro user: ~$8.25 (~69%)
- Fixed costs: ~$50/month (hosting)

### Targets
| Pro Users | Net/Month |
|---|---|
| 20 | +$115 |
| 100 | +$775 |
| 300 | +$2,425 |

$2,000+/month net requires ~250–300 paying Pro users.
At 4% free-to-paid conversion: need ~7,500 active free users.

### Deployment + Monetization
Phase 6 combines deployment and Stripe, split into two shipped sub-phases:
6a (production deployment, ✅ live) and 6b (Stripe + server-side tier
enforcement, ✅ complete — test mode; live-mode keys are a founder-only,
founder-executed switch, see Phase 6b's go-live checklist in Section 9).
No free-only launch period. Rationale: free-only launch generates API costs
with no revenue signal and no conversion data to optimize against.

### Pro Tier Value (locked)
Pro is not limit removal only. The following are Pro-exclusive:
- CAS / Advanced verification
- Step diagnostics (mismatch detail)
- Collections (create, organize, auto-organize)
- Export: PDF, LaTeX, Anki — single solve and collections
- Batch solve (up to 50 problems per batch). Free tier: single-solve only,
  batch UI absent entirely. Reasoning: batch verification depends on CAS to
  produce a workflow product; without CAS, batch produces mostly unverifiable
  badges on the problem types the audience actually solves — a worse
  experience than single-solve. See STRATEGIC_DECISIONS.md for full reasoning.
- Full solve history

### Growth strategy
Four channels, in priority order:
1. **Share permalinks / public verified-solve pages** (§14 system, unchanged)
   — the strongest structural asset; quality-gated, viral by construction.
2. **The "it caught the AI's wrong answer" story** — the retellable content
   angle for social/word-of-mouth.
3. **Campus presence (NYUAD, from August 2026)** — genuine accelerant:
   embedded access, exam-season urgency, zero CAC. First proving ground for
   a repeatable playbook — never the product's identity or ceiling.
4. **SEO canonical pages** — slow compounding layer underneath. Never the
   primary bet; a zero-authority domain doing programmatic solver pages
   loses that game in 2026.

Distribution is the binding constraint: weekly progress is judged on
whether check quality and distribution readiness moved, not build volume.

Free tier is the discovery and conversion engine.

---

## Section 9 — Implementation Phases (replace entire section)

```
9. Implementation Phases

Current priorities (direction reset 2026-11-29, see STRATEGIC_DECISIONS.md):
1. Check feasibility spike, run on calculus. Gates everything below. Must
   answer whether calculus derivation steps can be checked
   deterministically with math.js.
2. Check mode (mockup-first, check-mode decision sheet) built together
   with share permalinks + server-rendered public pages (§14). Custom
   domain is a prerequisite for any indexable page.
3. Collections — after check mode, target before spring midterms.
   Mockup-first, per DECISION_SHEET_grouping_model.md.
4. Export — after collections. PDF and LaTeX first; Anki after.
Held: Interactive Mode (design question open). Absorbed into check mode:
proof-panel redesign. Physics: no new investment until the calculus check
is proven. Stripe live keys: deferred, target before first spring midterm.

Everything else in the 5b/6 backlog (Export, extended Collections,
Interactive Mode) waits unless it directly serves the check launch.

✅ Completed

Phase 1: Right rail removal, action cluster, header cleanup
Phase 1b: Full-width layout, empty state, floating input, slogan
Phase 1c: Ergo. rename, font system, zinc colors, animated input, dot pattern,
          Interactive mode tab, header restructure (identity + account only),
          header solid background over dots, header micro-fixes (menu icon, tab alignment)

Phase 2a: OpenAI → Claude + Normalization Embedding ✅ COMPLETE
  - Replaced OpenAI SDK with @anthropic-ai/sdk (v0.88.0)
  - Solution generation on claude-sonnet-4-5
  - normalized_expression embedded in structured solution schema
  - normalized_expression used for deterministic validation retry
  - BUILD_VERSION set to "v2.0.0-claude-migration"
  - All OpenAI references removed from codebase
  - cost_meta.model reflects claude-sonnet-4-5

UI Pass 1 (UI_PASS_BRIEF_1.md) ✅ COMPLETE
  - Answer card visibility tier system: action cluster (Proof details | Advanced
    verification | View graph) converted from pill buttons to footnote-weight
    text links at text-zinc-600, reveal on hover. Badge + user_reason unchanged
    at full prominence (Tier 1). Suggestion chips confirmed gated behind
    artifact.suggestions.length > 0.
  - Empty state capability cues: example chips row added below composer in idle
    state, fading with isActive. 8 chips, clicking populates textarea via
    existing setQuestion. "Try an example" label in zinc-600.
    NOTE: Chips were superseded and removed in UI Pass 2 (see below).

UI Pass 2 (UI_FIXES_BRIEF.md) ✅ COMPLETE
  - Ghost text: after solve, submitted question shows as dimmed placeholder;
    textarea clears. ghostQuestion state set in doSolve finally block. User
    types to replace — no deletion required.
  - Input locked during generation: textarea, Math/Physics tabs, and Interactive
    bookmark all get disabled={loading} with disabled:opacity-50 cursor styling.
  - Study mode removed: studyMode state, workspace button, and study flow
    conditional render block all deleted. Solution sections always render.
  - Bookmark hitbox fixed: z-index raised from 5/15 to 22/25, ensuring full
    visual area is above the mode tabs (z-20) and registers clicks correctly.
  - Example chips replaced with rotating placeholder: EXAMPLE_CHIPS constant
    removed, chips div removed. MATH_EXAMPLES and PHYSICS_EXAMPLES updated to
    full problem strings (5 math, 4 physics). Placeholder rotates through them
    via existing exampleIndex/useEffect cycle. ghostQuestion takes priority.

Phase 2b (PHASE_2B_BRIEF.md) ✅ COMPLETE
  - Math symbol keyboard: SYMBOL_MAP + KEYBOARD_ROWS constants, mathKeyboardOpen
    state, insertSymbol() inserts at cursor position. Renders as absolute panel
    above composer, animates in (kbFadeIn 200ms). Σ button toggles it.
    OPEN_MATH_KEYBOARD suggestion opens keyboard fully.
  - Format hint: showFormatHint state, mode-aware before/after examples panel
    (math: equation notation; physics: include units + what to solve for).
    Renders above composer alongside keyboard. Resets in doSolve.
    SHOW_FORMAT_EXAMPLE suggestion shows it.
  - Advanced verification taste gate: 3 uses/month free (resets on page reload —
    intentional, Phase 5 enforces server-side). handleAdvancedVerification()
    checks counter, either runs check or shows Pro gate.
    runAdvancedVerification() calls /solve with advanced:true, shows secondary
    badge + method + match/differ result. Emerald = confirmed, amber = differs.
    Pro upsell gate: emerald CTA button (href="#" placeholder for Phase 5 Stripe).
    Both action cluster button and RUN_ADVANCED_VERIFICATION suggestion wired.
  - Backend: /solve reads advanced flag, passes advancedVerificationUsed to
    buildProblemArtifact, reflected in cost_meta.advanced_verification_used.
  - artifact.js: structuredSolution now used for both math AND physics (removed
    mode === "math" guard); advancedVerificationUsed param wired through.
  - BUILD_VERSION: "v2.2.0-suggestion-wiring"

Phase 2c (PHASE_2C_BRIEF.md) ✅ COMPLETE
  - Math system prompt rewritten for student audience: explains reasoning not
    just mechanics, concept field explicitly instructed to explain *why* in
    plain language (2–3 sentences), step titles must be descriptive.
  - Math user prompt: concept field description updated to student-facing
    instruction.
  - Physics path migrated from legacy raw-text to structured JSON (mirrors
    math path): physicsSystemPrompt + physicsUserPrompt defined inline,
    model call returns JSON parsed into structuredSolution + normalizedExpression.
    concept field now live for physics. "Why this works" works for both modes.
  - detailLevel switch deleted entirely (dead code, never wired in frontend).
  - Physics verification unchanged: still { status: 'unavailable',
    reason: 'physics_not_supported' }.
  - BUILD_VERSION: "v2.1.0-prompt-overhaul"

UI Fixes 2 (UI_FIXES_2_BRIEF.md) ✅ COMPLETE
  - Typo sanitizer: sanitizeCommonTypos() collapses repeated connector words
    (and/or/with only — math terms untouched). Applied before all processing
    in /solve. hadTypos flag drives 'input_may_have_typos' reason → PARSER_FAILED.
  - Prose detection: detectMixedProseInput() flags prose+math mixing. Sets
    'mixed_prose_input' reason → PARSER_AMBIGUOUS → surfaces OPEN_MATH_KEYBOARD
    + SHOW_FORMAT_EXAMPLE chips. Does not block solve.
  - artifact.js: mapVerificationToReasonCode handles 'input_may_have_typos'
    and 'mixed_prose_input' reason codes (checked before normalizedKind unknown).
  - Logo click: Ergo. wordmark wrapped in button; onClick resets all state to
    idle (artifact, question, ghostQuestion, panels, keyboard). No page reload.
  - KaTeX scaling: final answer at [&_.katex]:text-[1.4em]; section equations
    at [&_.katex]:text-[1.1em] with left-aligned overflow-x-auto wrapper.
  - Section titles demoted to label style: text-[13px] font-medium uppercase
    tracking-[0.12em] text-zinc-400 (was bold 17px heading).
  - Explanation text: text-[14px] leading-7 text-zinc-300 (was 15px leading-8).
  - "Why this works" button: state-aware colors (zinc-500 closed / zinc-300
    open), mt-3 (was mt-4). Concept panel: left-border treatment
    (border-l border-white/[0.08] bg-white/[0.02]), leading-7 text-zinc-400.
  - BUILD_VERSION: "v2.5.0-fixes"

✅ Phase 3 — Graph ✅ COMPLETE
  - Math and physics system/user prompts extended: model now returns `graphable: boolean`
    and `graph_expression: string` (Desmos-ready) alongside the solution JSON.
  - `artifact.js`: extracts `graphable`/`graph_expression` from `structuredSolution`,
    applies guard (if expression empty but graphable true → force false), writes
    `graph: { graphable, expression }` to the artifact.
  - Frontend: `Artifact` type updated with `graph?: { graphable, expression }`.
  - `showGraph` state added (boolean, false); reset in `doSolve` and logo click.
  - "View graph" in action cluster renders only when `artifact.graph?.graphable === true`;
    completely hidden otherwise.
  - Graph modal: fixed `z-50 bg-zinc-950/90 backdrop-blur-sm` overlay, centered
    `max-w-2xl` container, close on backdrop click or × button, "Graph" zinc-500 label,
    Desmos embed at `h-[480px]`, "Open in Desmos ↗" text link bottom-right.
  - Desmos embed API loaded via script tag (apiKey: dcb31709b452b1cf9dc26972add0fae6).
    Calculator initialized on modal open with `expressions: false, keypad: false,
    settingsMenu: false, zoomButtons: true`. Expression set via `setExpression`.
  - BUILD_VERSION: "v3.0.0-graph"

✅ Phase 3b — CAS Verification + Physics Audit ✅ COMPLETE
  - CLAUDE.md Section 6 Hard Rule clarified: "no AI checks AI" scoped to math
    correctness only; physics AI audit explicitly permitted as independent method.
  - backend/wolfram.js: queries Wolfram Full Results API with the expression,
    extracts Result pod plaintext, returns { success, result, raw }. Uses native
    fetch. No new dependencies.
  - backend/physicsAudit.js: second Claude call (claude-sonnet-4-5, temp 0.3)
    instructed to solve via different physical method. Returns { agrees,
    audit_answer, method, confidence, note, dimensional }. Lightweight unit-presence
    regex check on final_answer_latex for dimensional analysis.
  - backend/index.js: when advanced:true — math path calls wolfram.js, loose
    string comparison determines verdict (confirmed/discrepancy/unavailable);
    physics path calls physicsAudit.js. Results passed to buildProblemArtifact
    under casResult / auditResult.
  - artifact.js: buildProblemArtifact accepts casResult + auditResult. Writes
    cas: { verdict, wolfram_result, expression_checked, used } and audit:
    { verdict, audit_answer, method, confidence, note, dimensional, used }.
    cost_meta now includes cas_used and audit_used booleans.
  - Frontend: Artifact type updated with cas and audit fields. advancedVerifResult
    state now holds full Artifact (not just verification). Math advanced panel
    shows Wolfram verdict: emerald "Confirmed by Wolfram Alpha", amber
    "Wolfram Alpha returned a different result" + result in JetBrains Mono,
    zinc "Wolfram Alpha could not evaluate this expression". Physics advanced
    panel labeled "AUDIT" (not "ADVANCED CHECK"), shows consistent/inconsistent
    + method + dimensional analysis line. Never uses "Verified" for physics.
  - BUILD_VERSION: "v3.1.0-cas"

✅ Prompt Rewrite (PROMPT_REWRITE.md) ✅ COMPLETE
  - Math system prompt: audience reframed to technically literate grad/advanced
    undergrad — "justify the move, don't describe it." explanation 2–3 sentences
    dense; concept 1–2 sentences naming the principle and applying it directly,
    no definitions, no scaffolding. overview shortened to one sentence.
  - Math user prompt: JSON field descriptions updated to match new register.
    graphable/graph_expression defaults now shown as false/"" in schema.
  - Physics system prompt: same audience reframe. explanation "justify the
    approach, don't walk through it." concept "name the law, state why it
    applies to this specific configuration." overview one sentence.
  - Physics user prompt: JSON field descriptions updated to match. Same
    structural defaults as math.
  - No logic, variable names, JSON parsing, or verification code changed.
  - BUILD_VERSION: "v3.2.0-prompts"

✅ Fix Brief 01 — 7 post-Phase-3b bug fixes ✅ COMPLETE
  - FIX 1: normalizeQuestionForModel() rewritten to strip ONLY conversational
    filler (please, can you, could you, help me, i need, what is, tell me,
    give me). All math operation verbs (differentiate, integrate, factor,
    expand, simplify, etc.) pass through unchanged. "differentiate x^3 * ln(x)"
    now reaches the model with the verb intact.
  - FIX 2: wolfram.js — stripLatexForWolfram() added. Converts \frac, \sqrt,
    removes \text{}, \left, \right, \quad, \implies, converts \cdot → *.
    Applied to final_answer_latex before every Wolfram API call. Logs both
    raw and stripped expression in dev mode.
  - FIX 3: Desmos setExpression now called with 100ms delay after
    GraphingCalculator init, ensuring Desmos internal state is ready before
    the expression is set.
  - FIX 4: artifact.js — physics badge overridden post-audit: when
    auditResult.used === true, badge → "checked", method → "cross_method_audit",
    user_reason reflects agrees/disagrees. Without audit: user_reason →
    "Use Cross-Method Audit for an independent check." Old "not available for
    physics" string removed entirely.
  - FIX 5: Frontend — certainty dot suppressed when badge === "checked".
    Only shown for "verified" and "discrepancy". checked badge user_reason →
    "Deterministic verification not available for this problem type. Use
    Advanced Verification for a deeper check."
  - FIX 6: detectMixedProseInput() — MATH_INSTRUCTION_PHRASES exemption list
    added (find the eigenvalues, differentiate, integrate, factor, etc.).
    Inputs starting with recognized math instruction phrases never flagged as
    mixed prose.
  - FIX 7: verifyDirectEquality() added — for single-equation inputs where
    both sides are fully numeric (no free variables), evaluates both sides with
    math.js and compares with 1e-10 tolerance. Called as fast path in
    verifyMathAnswer(). Covers sin(pi/4) = sqrt(2)/2, cos(0) = 1, 2^8 = 256,
    and all pure trig/numeric evaluations previously returning VALIDATION_INCONCLUSIVE.
  - BUILD_VERSION: "v3.2.2-fixes"

✅ Fix Brief 02 — CAS stripping + physics badge ✅ COMPLETE
  - FIX 2 (completed): wolfram.js — stripLatexForWolfram() rewritten.
    Named functions (\ln, \log, \sin, \cos, \tan, \exp) now converted to
    plain text before catch-all strips remaining LaTeX commands. Implicit
    multiplication inserted post-cleanup: 3x → 3*x, x(x+1) → x*(x+1).
    Equation-type answers (final_answer_latex contains "var =") now route
    to Wolfram as "original equation, candidate values" for substitution
    verification rather than sending the answer string directly.
  - FIX 4 (completed): index.js — runPhysicsAudit() result spread with
    { used: true } at call site. artifact.js condition
    (auditResult.used === true) now evaluates correctly. Physics badge
    overrides to "checked" post-audit with method and audit outcome in
    user_reason. Static "not available for physics" string already removed
    in Fix Brief 01 — no further changes to artifact.js required.
  - BUILD_VERSION: "v3.2.2-fixes"

✅ Model Switch — Haiku tested, reverted to Sonnet ✅ COMPLETE
  - claude-haiku-4-5 tested for primary /solve call. Passed quality bar:
    69/80 Haiku vs 69/80 Sonnet (100%) on 8-problem test matrix (MODEL_COMPARISON.md).
  - Reverted to claude-sonnet-4-5 by founder decision. Haiku not in production.
  - physicsAudit.js stays on claude-sonnet-4-5.
  - SOLUTION_MODEL env var allows override. artifact.js cost_meta.model reads from env.
  - BUILD_VERSION: "v3.2.3-haiku"

✅ Phase 3c — Left Panel + Graph Popover ✅ COMPLETE
  - Left panel: 240px fixed, always-visible. Renders Ergo. logo (top, DM Serif
    Display 22px), Home button, Sessions section with sign-in CTA (pre-auth
    no-op), Settings/Help at bottom. bg-zinc-950 with border-r white/[0.04]
    separator. Main content shifted right by ml-60.
  - handleReset() extracted — called by both the panel Ergo. logo, the panel
    Home button, and the header Ergo. button. Resets artifact, question,
    ghostQuestion, panels, keyboard, graphOpen.
  - Sign in button is no-op pre-Phase 5.
  - Graph popover replaces graph modal: fixed top-20 right-6, w-[500px]
    h-[400px], floats over solution content (does not push). Header strip with
    "GRAPH" label and × close button (SVG X icon). Desmos embed (h-[360px])
    fills body. "Open in Desmos ↗" URL-parameter link at bottom-right of embed.
    100ms setExpression delay preserved (Fix 3).
  - State: graphOpen replaces old showGraph. Resets to false on new solve,
    handleReset, or × click. Framer Motion AnimatePresence: opacity 0→1,
    scale 0.95→1, 200ms ease-out on open; reverse on close.
  - Dot pattern left edge pinned to 240px so it only covers the content area.
  - Input composer positioning updated: left: calc(50%+120px) centers in
    content area; width: calc(100%-240px) when active fills content area only.
  - Right rail removed entirely. No vestigial right-side panel code remains.
  - Post-3c polish: hamburger menu removed; profile icon wired to sign-in
    handler; left panel logo removed then restored; border white/[0.08].
  - Top header removed entirely. Left panel is the sole navigation surface:
    Ergo. logo at top (DM Serif Display 22px, resets state on click), Home
    button, Sessions CTA, then Profile / Settings / Help anchored at bottom.
    Profile click is same no-op handler as Sign in (Phase 5 wires both).
    Main canvas extends from viewport top — no header eating vertical space.
  - History icon (workspace top-left placeholder) removed entirely.
  - BUILD_VERSION: "v3.3.3-layout"

✅ Phase 3d — Performance + Animations ✅ COMPLETE
  - Sequential progress indicator: 4 stages (Parsing → Generating solution
    → Running verification → Building proof). Client-side timing with 600ms /
    2400ms / 3600ms transitions. SolveStage type + solveStageRef tracks current
    stage. On API response: clears scheduled timers, snaps remaining stages at
    100ms intervals, sets 'complete' (fade), then 'idle' after 300ms. On error:
    clears timers, resets to idle immediately. handleReset also clears all
    timers. Renders as SolveProgress component below content, hidden when idle.
  - Streaming investigation: Option A — streaming is viable and worth it now.
    Model response dominates at median ~12,990ms, P95 ~17,345ms. Backend
    processing (verification + artifact) is negligible at median <5ms total,
    P95 ~30ms. Streaming would deliver time-to-first-content improvement of
    ~12s median. Architectural plan: swap client.messages.create() for
    client.messages.stream(), emit SSE chunks to client, frontend renders
    partial solution sections as they arrive. Implementation deferred post-launch.
  - Artifact construction profiling: all sub-stages (badge/certainty mapping,
    suggestion building, assembly) complete in <1ms synchronously. No awaits
    in buildProblemArtifact — it is entirely synchronous. No unnecessary
    sequential operations identified. No refactoring needed.
  - Performance baseline (v3.4.0-perf, 12 solves, Sonnet 4.5):

    | Stage              | Median (ms) | P95 (ms) |
    |--------------------|-------------|----------|
    | Model response     | 12,990      | 17,345   |
    | Verification       | 1           | 29       |
    | Artifact construct | <1          | 1        |
    | Total              | 12,992      | 17,346   |

    | Artifact sub-stage | Median (ms) |
    |--------------------|-------------|
    | Badge/certainty    | <1          |
    | Suggestion build   | <1          |
    | Assembly           | <1          |

  - Profiling logs removed from backend after measurement.
  - BUILD_VERSION: "v3.4.0-perf"

✅ CAS Refactor — Wolfram architecture rebuild ✅ COMPLETE
  - Root cause: previous architecture sent Claude's answer to Wolfram (a
    question-answering engine). Wolfram returned null for all problem types
    because it expected questions, not answers.
  - Three confirmed failure modes (diagnostic v3.4.0-perf):
    (1) Equations: comma syntax interpreted as simultaneous conditions →
        NoSolutionsFromReduce pod, never a Result pod
    (2) Differentiation/integration: bare answer expression sent → Wolfram
        returned analysis pods (Plots, Derivative, Integral) with no Result
    (3) Integration constant C treated as free variable → 3D plot pods only
  - Fix 1: buildWolframQuery() in wolfram.js — constructs correct query from
    original question by problem kind:
      differentiation → d/dx[expr]
      integration     → integrate expr (constant C stripped)
      simplification  → bare expression (Wolfram handles natively)
      equation        → solve expr (only when Tier 1 unavailable)
      system/inequality/unknown → skip Wolfram (Tier 1 covers or unsupported)
  - Fix 2: queryWolfram() now accepts kind parameter, searches pod titles
    appropriate to the query kind (Derivative pod for differentiation,
    Indefinite integral pod for integration, etc.)
  - Fix 3: compareWithWolfram() replaces broken .includes() comparison.
    Three-tier: numeric sampling at 3 points (1e-6 tolerance) → normalized
    string compare → unavailable (never false-positive as discrepancy).
    Extracts RHS from Wolfram's "d/dx(...)=result" prefix for calc kinds.
    Converts ln()→log() for math.js compatibility (math.js natural log is log()).
  - Fix 4: stripLatexForWolfram implicit mult block — three new rules:
    (a) letter→known function: xsin(→x*sin(, xcos(→x*cos(
    (b) negative lookbehind (?<!\^) protects ^2( (power notation) from
        becoming ^2*(
    (c) ^digit→letter rule: x^2ln→x^2*ln (power followed by function name)
  - Fix 5: detectOperationKind() in index.js — detects differentiation,
    integration, simplification from question verb before falling back to
    normalized.kind (which only returns equation/system/inequality/expression)
  - Fix 6: CAS routing in index.js — equations skip Wolfram when Tier 1
    validates; unknown/expression kinds skip entirely; all skips log reason
  - All 5 verification tests confirmed:
    Test 1 (differentiation): d/dx[x^3*ln(x)] → confirmed
    Test 2 (integration): integrate x^2*sin(x) → confirmed
    Test 3 (equation/Tier1): x^2-5x+6=0 → skipped (Tier 1 handled)
    Test 4 (simplification): simplify sin^2(x)+cos^2(x) → confirmed
    Test 5 (unknown): → skipped cleanly
  - BUILD_VERSION: "v3.5.1-cas"

✅ Task 3e-1 — Auto-fire advanced verification on first solve ✅ COMPLETE
  - hasSeenAdvancedVerification: boolean state (default false). First solve
    sends advanced:true automatically. setHasSeenAdvancedVerification(true)
    after first solve completes. advancedVerifUsed counter not incremented.
  - Bug fix: doSolve was storing CAS result in artifact but advancedVerifResult
    was left null (reset at solve start). Added setAdvancedVerifResult(artifact)
    in the shouldAutoFire branch so the panel populates on auto-fire.

✅ Task 3e-2 fixes — In-place discrepancy split layout corrections ✅ COMPLETE
  - Fix 1: Split moved inside Final Answer box, replacing centered BlockMath.
    Header strip (amber) + two-column row + subtitle row render in-place.
    No second panel appended below. Box transforms internally.
  - Fix 2: Right column uses KaTeXBoundary error boundary. Attempts BlockMath;
    falls back to JetBrains Mono plaintext if KaTeX parse error. key prop on
    boundary ensures reset when wolfram_result changes.
  - Fix 3: displayedSuggestions filters RUN_ADVANCED_VERIFICATION chip when
    advancedVerifResult is populated. Used in render instead of artifact.suggestions.
  - Fix 4: Advanced verification button disabled={!!advancedVerifResult} with
    text-zinc-700 cursor-not-allowed pointer-events-none when used.
  - Problem 4: Removed border border-amber-500/40 from symbol circle (old
    appended-panel version). New in-box symbol is bare glyph (≠/!/=) with
    no border, no circle, no line — just centered amber text.
  - BUILD_VERSION: "v3.5.2-3e2-fix"

✅ Post-3e-2 polish — split extended to confirmed state + UX fixes ✅ COMPLETE
  - splitKind replaces showDiscrepancySplit (binary → 3-value:
    'discrepancy' | 'confirmed' | null). Confirmed verdict now renders the
    same two-column split layout with emerald colors instead of amber:
    emerald header strip "✓ Confirmed", = symbol, emerald text.
    Discrepancy keeps amber header "⚠ Discrepancy Detected", ≠/! symbol.
  - user_reason (one-line verification summary) hidden once advancedVerifResult
    is populated. "Deterministic verification not available..." no longer
    persists after advanced verification runs.
  - Single-column panel now only renders when splitKind === null (unavailable
    verdict). confirmed and consistent cases fully handled by the split.
  - Column headers "Primary solution" and "Wolfram Alpha" / "Alternate method"
    centered above their respective columns (text-center added).

✅ Phase 3e Polish — Verification split + UI hierarchy fixes ✅ COMPLETE
  - Right column in confirmed/discrepancy split: switched from KaTeXBoundary to
    direct JetBrains Mono rendering (Wolfram returns plaintext, not valid LaTeX).
    Null/empty fallback: italic "Result unavailable" in zinc-500.
  - Unavailable state: replaced single-column info panel with one-line note
    (text-[12px] text-zinc-500 mt-2). Badge remains visible.
  - Progress indicator timing: dwell times extended — parsing→generating 1200ms
    (was 600ms), generating→verifying 4500ms (was 2400ms), verifying→building
    7000ms (was 3600ms). Snap interval on early completion: 300ms (was 100ms).
    Fade delay: delay+400ms (was delay+300ms). Stages feel earned, not rushed.
  - Composer z-index: changed from fixed z-50 class to dynamic inline style
    (zIndex: isActive ? 20 : 10). Active state at 20 sits above solution content
    but below graph popover (z-40) and left panel (z-30).
  - Solution content bottom padding: pb-[220px] → pb-[280px] to prevent tab
    strip from overlapping the last section on scroll.
  - Mode tabs dim during loading: opacity 0.4 when loading, 1 otherwise
    (transition-opacity duration-200). Soft visual cue matching disabled state.
  - Action cluster ghost visibility: opacity-0 by default, group-hover:opacity-100
    on Final Answer card hover (200ms transition). Stays opacity-100 when
    showProofDetails is true — Hide proof button remains visible while reading.
  - BUILD_VERSION: "v3.5.2-polish"

✅ Phase 3e-3 — Wedge Animation Sequence ✅ COMPLETE
  - Two animation paths:
    Path A (auto-fire, first solve): data parks in pendingAdvancedResult ref,
      advancedResultReady set true, ~2350ms pure choreography sequence.
    Path B (manual click): animation starts on button click, real API request
      runs in parallel, 50ms poll loop in reveal check waits for response.
  - startWedgeSequence(): line draw (CSS scaleY 0→1, 300ms, 50ms initial delay),
    answer slides via Framer Motion layout prop (300ms simultaneous), 4 loading
    messages at 600ms intervals starting at 350ms.
  - triggerReveal(): commits advancedVerifResult via setAdvancedVerifResult,
    branches on kind. Discrepancy: header slides in (200ms), result fades (300ms).
    Confirmed: line retracts (300ms), snaps back with header+result (400ms).
    Unavailable: line retracts, done at 400ms.
  - artifactRef tracks current artifact to avoid stale closures in triggerReveal.
  - wedgeActive (wedgePhase !== idle && !!artifact) gates which JSX path renders.
  - Badge hidden while wedgeActive; reappears only when done + splitKind null.
  - Line: amber during loading, transitions to white/8 after reveal.
  - BUILD_VERSION: "v3.5.3-wedge-anim"

✅ Wolfram Query Normalization ✅ COMPLETE
  - Root cause of ~90% Wolfram unavailable/could-not-evaluate results:
    buildWolframQuery() received raw user question and used regex to construct
    Wolfram queries. Failed for typos, all-caps, unusual phrasing, LaTeX input.
  - Fix: model generates wolfram_query field in same solution call (zero extra
    cost, zero extra latency). Model handles all normalization: typos, caps,
    unusual phrasing, LaTeX — produces clean Wolfram Alpha query syntax.
  - Critical distinction preserved: wolfram_query targets Wolfram syntax
    (d/dx[...], ln(x), natural language) — different from normalized_expression
    which targets math.js syntax (explicit operators, log() for natural log).
    These cannot share the same normalized form.
  - wolfram_query field added to math system prompt and user prompt JSON schema.
    Equations/systems always return null (Tier 1 handles those). All other
    problem types return Wolfram-ready query string.
  - inferKindFromQuery() added to wolfram.js — reads the query the model wrote
    to determine pod lookup kind. Replaces detectOperationKind() in CAS path.
    detectOperationKind() left in codebase but no longer called in CAS routing.
  - CAS routing block in index.js fully replaced: uses wolframQuery from
    structuredSolution.wolfram_query. If null: skips Wolfram, verdict unavailable.
    If present: calls queryWolfram(wolframQuery, inferKindFromQuery(wolframQuery)),
    then compareWithWolfram().
  - BUILD_VERSION: "v3.5.3-wolfram-query"

✅ compareWithWolfram Accuracy Fixes ✅ COMPLETE
  - Bug 1: Claude's final_answer_latex sometimes written as "A = B"
    (simplification chain). math.js cannot evaluate an equation — all sample
    points threw, verdict fell to unavailable. Fix: toMathjs() now extracts
    RHS via split('=').pop() after stripLatexForWolfram runs. Applied to
    both Claude's answer and Wolfram's result universally (replaces the old
    extractRhs parameter that only fired for calc kinds).
  - Bug 2: Wolfram uses sec(), csc(), cot() — math.js has no these functions.
    evaluate() threw "Undefined function sec", sample points silently skipped,
    attemptCount === 0, tryNumericSample returned null → unavailable.
    Fix: expandTrigShorthands() added at module level in wolfram.js. Expands
    sec(x)→(1/cos(x)), csc(x)→(1/sin(x)), cot(x)→(cos(x)/sin(x)) before
    math.js evaluation. Called inside toMathjs() after = extraction.
    Known limitation: regex only handles single-depth parens — nested args
    like sec(cos(x)) fall through to unavailable (acceptable, uncommon).
  - Confirmed fix: "diferentiate ln(x^3)/cos(x)" now returns
    cas.verdict: "confirmed" where previously it returned "unavailable"
    despite Wolfram successfully returning a result.
  - BUILD_VERSION: "v3.5.4-compare-fix"

✅ Polish Brief 01 ✅ COMPLETE
  - wolfram.js: added .replace(/\)\s+\(/, ')*(') before the existing ')(' rule
    in stripLatexForWolfram. Handles Wolfram's space-separated implicit mult
    (") (" with space) that the adjacent ")(" rule missed. Fixes remaining
    cas.verdict: "unavailable" for trig results with sec/csc/cot + space terms.
  - Action cluster visibility: ghosts (opacity-0, group-hover:opacity-100)
    only when splitKind !== null (split is showing). When splitKind === null:
    always opacity-100 at text-zinc-500. Proof-open exception preserved.
  - Advanced verification loading messages: "Querying external solver...",
    "Parsing result...", "Comparing answers...", "Finalising verdict...".
    Dwell time increased to 1500ms per message (was 600ms). Messages stack
    and persist until result arrives, then fade together.
  - Math/Physics tabs: opacity-40 when artifact !== null (solution displayed),
    full opacity on hover via onMouseEnter/Leave. Full opacity when no artifact.
    Interactive bookmark tab unaffected.
  - Solution sections: replaced card borders + FlowDivider with vertical
    connector line (absolute left-0 w-px bg-white/[0.08]) and step dots
    (7px rounded-full bg-zinc-700 ring-1 ring-zinc-900). Steps feel
    continuous and proof-like. FlowDivider component and all instances removed.
    "Why this works" toggle preserved (renamed "Hide concept" when open).
  - BUILD_VERSION: "v3.5.5-polish"

✅ Polish Brief 02 — Solution Presentation Pass ✅ COMPLETE
  - Math + physics system prompts: overview rule updated to require specific
    expression/values, not just problem type. Examples added to both prompts
    showing expected specificity ("differentiate sin(x²) using the chain rule"
    not "differentiation of composite function").
  - Overview demoted to subtitle: no longer a labeled section. Renders as
    single text-[12px] text-zinc-600 line directly below answer box (mt-3,
    no container, no label). Conditional on non-empty string.
  - Section titles: text-[15px] text-zinc-100 font-medium leading-snug (was
    text-[13px] text-zinc-200). One step up in size and brightness.
  - Partial right-side step separators: absolute bottom-0 right-0, h-px,
    bg-white/[0.04], width calc(100%/6). Between all steps except last.
  - Compact answer box: outer card py-4 (was py-5). Split columns use
    min-h-[140px] flex-col items-center justify-center px-5 py-4 (was
    flex-1 pr-2/pl-2 with no explicit height). items-center on flex row.
  - Sticky answer bar: IntersectionObserver on answerBoxRef. Fixed bar at
    left:240px right:0 height:40px z-[25], bg-zinc-950/90 backdrop-blur-sm,
    border-b white/[0.06]. Contains: 2px color indicator (emerald/amber/
    zinc-600), InlineMath at 0.85em, split symbol in matching color.
    translate-y + opacity transition 300ms. Resets on new solve/handleReset.
  - BUILD_VERSION: "v3.5.8-polish-03b"

✅ Polish Brief 03a — Four Small Fixes ✅ COMPLETE
  - Explanation text: text-[14px] text-zinc-300 (was text-[13px] text-zinc-400).
  - Step separators: bg-white/[0.07] (was bg-white/[0.04]). Visible as
    intentional line rather than invisible artifact.
  - Overview text: text-[13px] text-zinc-400 (was text-[12px] text-zinc-600).
  - Concept field prompts (math + physics): updated to instruct explicit
    component mapping for composition/substitution/multi-part rules. Direct
    standard derivatives exempt from forced tracing. 2–3 sentence target.
    Never restate summary_latex. Physics version names specific quantities.
  - BUILD_VERSION: "v3.5.8-polish-03b"

✅ Polish Brief 03b — Sticky Answer Bar Rethink ✅ COMPLETE
  - Previous bar (Polish Brief 02) deleted entirely — was visually heavy
    (backdrop-blur, border-bottom, 40px height, oversized KaTeX).
  - Rebuilt: h-9 (36px), fixed top-0 left-[240px] right-0, z-[25],
    bg-zinc-950/75 (no blur, no border), shadow-sm only.
  - Content: 2px color bar (emerald/amber/zinc-700) → "SOLUTION" label
    (10px uppercase tracking-widest zinc-500) → separator dot (zinc-700)
    → InlineMath at 0.82em with display-mode inline overrides → badge pill
    (10px rounded-full, color-matched). Long answers truncate via
    overflow-hidden whitespace-nowrap.
  - Badge pill: "Confirmed" (emerald), "Discrepancy" (amber), "Checked"/
    "Not verified" (zinc). Derived from splitKind + verification.badge.
  - State/ref/observer logic (showStickyBar, answerBoxRef,
    IntersectionObserver) unchanged from Polish Brief 02.
  - BUILD_VERSION: "v3.5.8-polish-03b"

✅ CAS Observability — Phase 1 of comparison-layer rebuild ✅ COMPLETE
  - Root motivation: compareWithWolfram has accreted six fix passes of regex
    rules. Cases do not converge. Real production failure data required before
    any further redesign. Test harness deferred to Phase 2.
  - backend/casLogger.js: new module. logCasEvent(event) appends JSONL to
    backend/logs/cas-events.jsonl. Directory created on module load via
    mkdirSync recursive. Synchronous appendFileSync. Write failures logged
    to console, never thrown — CAS path unaffected by logger failures.
  - backend/index.js: logCasEvent called at end of math-mode CAS branch,
    both success and skip paths. Skip path logged with wolfram_success:false,
    wolfram_result:null, verdict:unavailable (intentional — measures model
    null-query rate).
  - Event schema: timestamp, build_version, question, mode, wolfram_query,
    wolfram_kind, wolfram_success, wolfram_result, claude_answer, verdict,
    numeric_attempts (null — Phase 2), numeric_matches (null — Phase 2).
  - backend/scripts/read-cas-log.js: utility reader. Total count, verdict
    breakdown, kind breakdown, last N events with truncated fields.
    Node stdlib only. Skips malformed lines without crashing.
  - backend/logs/ added to backend/.gitignore.
  - compareWithWolfram, prompts, schema, model calls, frontend: all unchanged.
  - Phase 2 (regression harness) blocked on real captured data.
  - BUILD_VERSION: "v3.6.0-cas-compare-rebuild"

✅ CAS Comparison Rebuild — Phase 2: harness + model equivalence tier ✅ COMPLETE
  - Harness: backend/wolfram_compare_test.js — 10 test cases covering WORKING,
    B1 (inverse trig), B2 (log as ln), B3 (nested trig), CORRECT_DISCREPANCY,
    CORRECT_UNAVAILABLE. Loads dotenv for API key. Run with
    node backend/wolfram_compare_test.js.
  - Baseline before changes: 6/10 (B1: 0/2, B2: 0/2).
  - compareWithWolfram: now async. Two fixes beyond the brief:
    (a) Markdown fence stripping — model wraps JSON in ```json``` blocks,
        stripped before JSON.parse.
    (b) Space-separated implicit mult in toMathjs() — Wolfram outputs
        "x^2 log(x)" with space; three targeted replace rules added for
        ^N-space-letter, digit-space-func(), letter-space-func() patterns.
  - String normalization tier (old Tier B) removed entirely.
  - Model equivalence tier: checkEquivalenceWithModel() calls
    claude-haiku-4-5-20251001, temperature 0, 8s timeout, strict JSON.
    Handles B1, B2, B3, algebraic equivalence. All failures degrade to unavailable.
  - Sample points expanded from 3 to 5 in tryNumericSample.
  - Final harness: 10/10 (all categories passing).
  - index.js: compareWithWolfram call updated to await.
  - casLogger.js: verdict_tier: null placeholder added for Phase 3.
  - BUILD_VERSION: "v3.6.0-cas-compare-rebuild"

✅ UI Polish Brief 04 — Identity Pass ✅ COMPLETE
  - Section layout: reordered to title → explanation → equation. Equation
    container gets pl-4 border-l border-white/[0.06] indent treatment —
    reads as derived result rather than preamble. Same border-l language
    as step connector line.
  - Answer box: min-h confirmed absent from single-answer path. Card height
    is content-sized. Split view min-h-[140px] on columns preserved.
  - Overview: text-[14px] leading-6 text-zinc-200 font-medium. Reads at
    same visual tier as section titles.
  - Logo: pl-3 added to wordmark button — aligns left edge with sidebar
    nav items (Home, Profile, etc.).
  - Grain texture: fixed inset-0 z-0 SVG feTurbulence overlay at opacity
    0.028. Always present. fractalNoise baseFrequency 0.65, 3 octaves,
    saturate 0. Adds material depth without adding color or pattern.
  - Line motif extended to three locations:
    (1) Input focus accent: absolute left-0 1px amber line inside composer
        container, opacity-40 on focus via inputFocused state. onFocus/onBlur
        wired to textarea. Matches wedge line visual language.
    (2) Slogan underline: 1px w-8 centered horizontal line below "The answer,
        and the proof." at bg-white/20. Marks slogan as unit.
    (3) Sidebar bottom section: border-t border-white/[0.06] on the mt-auto
        container div, pt-3 for spacing. Separate border div removed.
  - BUILD_VERSION: "v3.7.0-identity"

✅ UI Polish Brief 05 — Split Fix + Rail Pattern ✅ COMPLETE
  - Split height alignment: items-start → items-center on two-column container.
    Both columns now vertically center their content. Divider line and =/≠
    symbol align with midpoint of both expressions.
  - Wolfram result display: RHS extraction — raw pod plaintext for diff/integral
    included d/dx(...) = prefix. Now splits on '=' and takes last segment for
    display. wolframDisplay computed inline before return. Applied to both
    static split path and wedge path. KaTeXBoundary wraps right column in
    both paths: attempts BlockMath at 1.1em, falls back to JetBrains Mono
    text-sm on parse failure.
  - Amber input accent removed: inputFocused state, onFocus/onBlur handlers,
    and absolute amber line element all removed from composer.
  - Grain opacity: 0.028 → 0.055. Visible as material texture.
  - Left rail pattern: vertical stripe SVG data URI on sidebar aside element.
    1px white stripe every 12px, rgba(255,255,255,0.03). backgroundRepeat
    repeat-x, backgroundSize 12px 100%. h-full replaces h-screen.
    border-white/[0.06] (was 0.08).
  - Slogan underline (from Polish Brief 04) preserved.
  - BUILD_VERSION: "v3.7.2-polish-05"

✅ Performance + Wolfram Coverage Brief ✅ COMPLETE
  - max_tokens: 2048 → 1200 on both math and physics solve calls. Eliminates
    tail latency from reserving unused token window.
  - CAS decoupled from /solve: isAdvanced block removed entirely. New POST
    /verify endpoint accepts { mode, wolfram_query, final_answer_latex,
    question, structured_solution } and runs CAS (math) or audit (physics)
    independently. casLogger call moved to /verify.
  - artifact.js: wolfram_query added to solution object in artifact output.
    Frontend reads this to pass to /verify without re-running the model.
  - Frontend: /solve always called without advanced flag — { question, mode }
    only. After solve returns and artifact renders, shouldAutoFire triggers
    background /verify call (not awaited — answer visible immediately).
    mergedArtifact constructed from solveArtifact + verifyData, parked in
    pendingAdvancedResult.current. advancedResultReady set on response or
    catch (no-op result on failure). Manual advanced verify button updated
    to call /verify instead of /solve+advanced:true, same merge logic.
  - Artifact TypeScript type: wolfram_query: string | null added to solution.
  - /solve call uses NEXT_PUBLIC_API_URL env var (with localhost fallback).
  - Wolfram limit support: inferKindFromQuery detects lim/limit queries →
    returns 'limit'. podTargets.limit: ['Limit', 'Value', 'Limit result'].
  - Wolfram implicit differentiation: math system prompt updated with carve-out
    and two examples. inferKindFromQuery detects implicit/implicitly/dy/dx+= →
    returns 'differentiation' (Derivative pod). Before equation check.
  - compareWithWolfram toMathjs(): ∞ and 'infinity' → 'Infinity' added
    immediately after integration constant stripping.
  - BUILD_VERSION: "v3.8.0-perf-wolfram"

✅ Polish Brief 06 — Fixes + Sidebar Collapse ✅ COMPLETE
  - Wolfram implicit_differentiation: new kind in inferKindFromQuery (detects
    'implicit'/'implicitly'/dy/dx+eq). podTargets.implicit_differentiation:
    ['Result', 'Derivative', 'Derivative of input']. Targets Result pod first
    (where Wolfram places implicit diff answer). Check added before plain
    differentiation check.
  - Graph prompt tightened: graphable:true restricted to explicit y=f(x),
    parametric, or direct inequalities only. Explicit false for derivatives,
    implicit expressions, piecewise. Same restriction applied to physics prompt.
    artifact.js guard added for dy/dx and unresolved implicit expressions
    (expression contains dy/dx, or dy, or = with both x and y and doesn't
    start with y=). graphExpression changed from const to let.
  - Answer box height: outer card py-4 → py-5. min-h-[140px] already isolated
    inside splitKind !== null conditional (no further change needed).
  - Sidebar collapse: sidebarCollapsed state. Width 240→56px on toggle via
    inline style (transition-all duration-200). Ergo.→E. when collapsed. Nav
    labels hidden, icons centered (justify-center px-0 vs gap-3 px-3).
    Sessions section hidden when collapsed. Chevron toggle button top-right of
    sidebar header row. sidebarWidth + contentOffset computed vars update
    sticky bar left, slogan left, main content marginLeft, dot pattern left,
    and composer left/width dynamically.
  - Advanced verification: RUN_ADVANCED_VERIFICATION chip now highlights the
    Advanced verification button (ring-1 ring-white/20, text-zinc-100, 2s
    pulse via setTimeout) instead of firing separately. advancedVerifFired
    state — button disabled+opacity-40 after firing, resets on new solve.
    Disabled condition changed from !!advancedVerifResult to advancedVerifFired.
  - Scrollbar: scrollbar-width:none + -ms-overflow-style:none +
    ::-webkit-scrollbar {display:none} in globals.css. Scroll still works.
  - Dot matrix: rgba opacity 0.08→0.28, radius 1px→1.5px. Perceptibly
    visible in idle state.
  - Sidebar corner accent: absolute bottom-0 left-0 h-20 w-20 div with SVG
    diagonal crosshatch data URI at rgba(255,255,255,0.07). maskImage radial
    gradient fades from corner. Replaces full-width vertical stripe from
    Polish Brief 04/05 — backgroundImage on aside element removed.
  - BUILD_VERSION: "v3.9.0-polish-06"

✅ Polish Brief 07 — Sidebar Hover-Peek + Display Fixes ✅ COMPLETE
  - Sidebar hover-peek: sidebarCollapsed + sidebarPeeking states.
    sidebarOpen = !sidebarCollapsed || sidebarPeeking. Toggle button (panel
    icon SVG — rect+line) visible only when !sidebarCollapsed. Collapsed →
    button gone, no expand button shown. onMouseEnter when collapsed:
    sidebarPeeking=true (expands visually to w-60). onMouseLeave: resets to
    false. Click while peeking: setSidebarCollapsed(false) + setSidebarPeeking(false)
    → locks open. cursor-pointer on aside when peeking. stopPropagation on
    all inner buttons to avoid triggering aside onClick. Logo E./Ergo., nav
    labels, sessions section, bottom labels all conditioned on sidebarOpen.
    sidebarWidth = sidebarOpen ? 240 : 56. All dependent elements (sticky bar
    left, slogan, main content marginLeft, dot pattern left, composer left/width)
    track sidebarWidth dynamically.
  - Dot matrix: rgba(255,255,255,0.28) 1.5px → rgba(255,255,255,0.18) 1px.
    Ambient texture, not foreground pattern.
  - advancedVerifFired: set true only in handleAdvancedVerification (manual
    click path). Auto-fire background /verify path confirmed not setting it.
    Button greys only after explicit user action.
  - Bottom frame: mb-1 added to answer card outer div. Creates 4px gap below
    card so bottom border reads as frame below the split view.
  - Overview separator: h-px bg-white/[0.05] mt-4 mb-2 div between overview
    and sections. Conditional on both overview and sections being non-empty.
    mt-4 on section container reduced to mt-2 (separator provides spacing).
  - Wolfram log→ln: wolframDisplay adds .replace(/\blog\(/g, 'ln(') after RHS
    extraction. Display-only — compareWithWolfram logic unchanged.
  - BUILD_VERSION: "v3.9.1-polish-07"

✅ Image Upload — Single Problem Extraction ✅ COMPLETE
  - POST /extract-problem: multer memory storage, 10MB limit, image/* only.
    Calls claude-haiku-4-5-20251001 with vision. Extracts problems as JSON
    array. Returns mode: single/multiple/none. multer added to package.json.
  - Single: drops directly into question state. Multiple: disambiguation UI
    replaces textarea — user picks one, drops into question state. None:
    inline error auto-clears after 4s.
  - Disambiguation prompt: "Found N problems — which one would you like to
    solve?" with one button per problem. Cancel returns to normal composer.
  - Upload icon button wired to hidden file input (accept image/jpeg,png,gif,webp).
    imageExtracting drives spinner animation. extractedProblems drives
    disambiguation view. extractError drives inline error text below composer.
  - attachedFile state removed entirely — replaced by extraction flow.
  - Image never stored — memory only for duration of extraction call.
  - Solve flow, verification, and all existing logic unchanged.
  - BUILD_VERSION: "v3.9.2-image-upload"

✅ Polish Brief 08 — Frame, Ghost Fix, Image Drop/Paste ✅ COMPLETE
  - shouldGhost: wedgePhase === 'done' && splitKind !== null. Replaces all
    previous splitKind !== null ghost conditions. Correct semantic gate —
    framing and ghosting only active after full wedge sequence completes.
  - Split bottom frame: border-b border-white/[0.06] pb-3 on split columns
    container (gated on shouldGhost). border-t border-white/[0.06] pt-3 mt-0
    on action cluster (gated on shouldGhost). Split reads as framed unit.
  - Ghost fix: wedgePhase resets to 'idle' in doSolve. Subsequent solves
    never ghost until a new verification sequence runs to completion.
  - handleImageFile(file): extracted from handleImageUpload. Shared by file
    input onChange, onPaste, and onDrop handlers. Type validation added
    (unsupported type surfaces extractError). No logic duplication.
  - Paste: onPaste on textarea. Checks clipboardData.items for image/*.
    Calls handleImageFile on first match. Non-image paste passes through.
  - Drag-drop: onDragOver/onDragLeave/onDrop on composer container div.
    isDraggingOver state. onDragLeave uses relatedTarget containment check.
    border-white/[0.10] → border-white/[0.20] during drag (150ms transition).
  - Overlay: absolute inset-0 z-10 pointer-events-none, shown when
    isDraggingOver. Upload icon + "Drop image here" + extraction subtitle.
    bg-zinc-950/95 — textarea faintly visible underneath.
  - BUILD_VERSION: "v3.9.3-polish-08"

✅ Phase 4 — History + Library + Auth ✅ COMPLETE
  - Supabase Auth (magic link only) wired into frontend and backend.
    Redirect URL configured for localhost:3000 — production URL added
    during Phase 6 deployment.
  - solves table in Supabase Postgres logs every solve, anonymous or
    authenticated. Library asset accumulates passively. Internal use only.
  - Anonymous session ID via sessionStorage (NOT localStorage); rotates per
    tab session; 24-hour merge window on sign-in to prevent shared-device
    contamination.
  - /history/list and /history/get/:id endpoints. RLS enforces user-owned
    reads. Backend uses service_role for inserts.
  - Lazy revalidation on history load: stale solves re-run Tier 1 (math.js)
    only. Tier 3 never auto-runs. Badge changes surface as a zinc-500 line
    under the badge: "Re-verified [date] under engine [build_version]."
  - Sidebar Sessions list: signed-out / signed-in-empty / signed-in-populated
    states. Click-to-load hydrates artifact into main workspace.
  - Fire-and-forget DB writes — solve responses never blocked on logging.
  - /auth/merge-session: anonymous solves merged into user account on sign-in
    (24hr window cap). Session ID cleared from sessionStorage post-merge.
  - Sign-in modal: email input + magic link. Profile button shows email +
    sign out when authenticated.
  - BUILD_VERSION: "v4.0.0-history"

✅ Phase 5 — Batch Solve ✅ COMPLETE
  - "Batch solve" entry in main workspace, opens 3-stage modal:
    Input (paste or upload) → Review (editable extracted problems) → Processing.
  - /batch/extract: text or document (PDF/DOCX/image) → JSON array of problems.
    One Sonnet call regardless of input size. Cap 50 problems.
  - /batch/solve: SSE stream, 3-parallel processing chunks. Each problem
    goes through solveOne() (model + normalization + verification + DB log).
    Per-problem events streamed: started / completed / failed.
  - Server-authoritative cap: 50 problems/batch. Batch is Pro-only — all /batch/*
    endpoints return 403 unless the gate passes. Gate is env-driven (BATCH_DEV_ALLOW)
    until Phase 6 ships Stripe and replaces it with a real Pro flag check.
    Per-problem quota accounting against daily 15/day limit.
  - In-session async: tab close ends the job. beforeunload warning when
    batch is mid-flight.
  - Persistent sidebar progress indicator while batch runs.
  - Result view: summary opens with discrepant problem focused if any exist.
    Click-through-only-for-answers: final answers ONLY visible when a problem
    is individually expanded. No bulk export, copy, download, or share.
  - solveOne() extracted as standalone function — /batch/solve reuses exact
    same model call, verification, and artifact construction path as /solve.
  - cancel-on-disconnect: req.on('close') aborts remaining processing.
  - BUILD_VERSION: "v4.1.0-batch"

✅ Pre-5a — Event Log Infrastructure ✅ COMPLETE
  - Supabase migration: events table (id, created_at, kind, severity, correlation_id,
    user_id, session_id, build_version, payload jsonb, message) with indexes on
    (kind, created_at), (correlation_id), (user_id, created_at), (severity, created_at).
    RLS enabled, service_role only.
  - backend/eventKinds.js: locked vocabulary of 17 kinds (16 structured + debug.observation).
    Runtime-enforced via assertValidKind() — unknown kinds throw.
  - backend/eventLog.js: logEvent() fire-and-forget, newCorrelationId() utility.
    Failures fall back to backend/logs/events-fallback.jsonl (sync append).
  - backend/scripts/read-events.js: query utility with kind/severity/correlation_id/
    time-range filters and aggregations.
  - LOGGING_OBSERVATIONS.md created at repo root — tracks every debug.observation
    call site for pre-Phase-6 cleanup.
  - backend/.gitignore: logs/ and *.jsonl excluded.
  - Imports wired in backend/index.js but no instrumentation yet (deferred to Commit 2).
  - BUILD_VERSION: "v4.2.0-events"

✅ Pre-5a — Backend Instrumentation ✅ COMPLETE
  - logEvent wired into all known failure points across /solve, /verify, /extract-problem,
    /batch/solve, /batch/extract, /auth/merge-session, /history/get/:id revalidation.
  - 16 structured event kinds instrumented. debug.observation reserved for ad-hoc use.
  - newCorrelationId() generated at /solve entry. Threaded into /verify via request body.
    Frontend captures correlation_id from /solve response and passes back on /verify calls.
  - /solve response shape extended with { correlation_id, solve_id, session_id }.
    Foundation for Phase 5a optimistic insert (option C). Older clients ignore new fields.
  - insertSolve() now returns inserted row { id, session_id, user_id, created_at }.
    /solve awaits insertSolve before responding (~50–100ms added latency). Failure path
    logs solve.exception and degrades to null solve_id/session_id in response.
  - solveOne() (used by /batch/solve) deliberately NOT modified — batch events fire at
    batch handler layer via batch.problem_failed.
  - No solve correctness, prompt, verification, or UI behavior changed.
  - BUILD_VERSION: "v4.2.1-instrumented"

✅ Pre-5a — JPEG Bug Diagnostic Instrumentation ✅ COMPLETE
  - Five debug.observation call sites added inside /extract-problem handler:
    entry, pre-API, model_response, post_parse, outer_catch.
  - All tagged with _diag_session: "jpeg_bug_2026_05" for filtered querying.
  - correlationId generated at handler entry, threaded through all observation
    events and the existing structured kinds (extract.unsupported_mimetype,
    extract.no_problems_found, extract.exception).
  - LOGGING_OBSERVATIONS.md updated with five active entries.
  - No fix attempted. Pure evidence-gathering. Root cause identification and
    surgical fix ship as a separate brief after evidence is captured from a
    failing JPEG upload.
  - BUILD_VERSION: "v4.2.2-jpeg-diag"

✅ Pre-5a — Batch Gating Correction ✅ COMPLETE
  - Batch reclassified from quota-gated to Pro-only feature.
  - Removed FREE_BATCH_CAP from both backend and frontend.
  - Backend: isBatchAllowed() helper added. /batch/extract and /batch/solve
    return 403 with "Batch solve requires Pro." unless BATCH_DEV_ALLOW=true.
  - Frontend: BATCH_UI_ENABLED build-time constant
    (NEXT_PUBLIC_SHOW_BATCH_UI === 'true'). Batch entry in mode-tabs row,
    sidebar indicator, batch modal, and batch result view all wrapped in
    the gate. Hidden entirely when gate is closed — not disabled, not
    tooltipped, simply absent (same treatment as Export).
  - .env.local and backend/.env updated with dev flags for local testing.
  - Phase 6 will replace env gates with real Pro flag check on user record.
  - BUILD_VERSION: "v4.3.0-batch-pro"

✅ Phase 5a — Quick Wins ✅ COMPLETE
  - Shared image-file acquisition/validation helper: main composer and batch
    modal Input stage now share one source of truth for file acquisition +
    type validation. Batch modal gained paste + drag-drop (previously file
    input only). Endpoints unchanged — composer → /extract-problem,
    batch → /batch/extract. Accepted types parameterized (composer: image;
    batch: PDF/DOCX/image). acquireFile() helper extracted as a module-level
    function; handleImageFile() type-check removed (validation now in acquireFile).
    Full refactor path taken — composer's onPaste, onDrop, and handleImageUpload
    all route through acquireFile.
  - Batch modal centered both axes, max-w-[640px], max-h-[85vh], Review-stage
    list scrolls internally (flex-1 min-h-0 overflow-y-auto). 3-stage flow
    unchanged.
  - "Batch solve" entry removed from input composer mode-tabs row; added as a
    top-level sidebar nav item below Home (stacked-layers icon), gated on
    BATCH_UI_ENABLED, icon-only when sidebar collapsed. Opens the same 3-stage
    modal. Batch progress indicator and result view untouched (Brief #6).
  - Frontend only. No backend/session/prompt/verification changes.
  - BUILD_VERSION: "v4.4.0-quick-wins"
  - Fix (v4.4.1-batch-image-fix): BATCH_ACCEPTED_TYPES was rejecting image/png
    (matching-semantics mismatch with the composer list); aligned batch image
    matching to the composer's approach. acquireFile now supports prefix entries
    (types ending in '/') for robust image/* matching. PNG/JPEG/GIF/WEBP + PDF +
    DOCX now accepted on the batch surface.
  - Fix (v4.4.2-batch-image-transport): batch file upload switched from
    base64-in-JSON to multipart/form-data via multer (10MB), matching
    /extract-problem. Root cause of the PNG failures was payload size, not format
    — base64-in-JSON exceeded body-parser limits for larger files (large PNGs);
    small JPEGs slipped under. Client-side base64 (btoa loop) removed. Text and
    PDF/DOCX batch paths preserved. Transport now unified with the composer.

✅ Phase 5a — Session Data Model ✅ COMPLETE
  - sessions first-class table: id, user_id, anon_session_id, name, source
    ('auto'|'renamed'|'batch'), created_at, last_solve_at. Indexes on both
    owner key + last_solve_at for efficient history reads.
  - solves.session_id renamed to anon_session_id (collision resolution);
    solves.cluster_session_id FK → sessions.id added.
  - get_or_create_active_session() Postgres function: advisory-locked via
    pg_advisory_xact_lock (keyed on owner string) to close the create-create
    race that FOR UPDATE alone cannot close when no row exists yet. Finds
    in-window session and bumps last_solve_at; or creates a new session row
    and returns created=true, boundary_crossed=true/false.
  - SESSION_CLUSTER_HOURS = 4 in backend/sessionConfig.js — passed as
    p_cluster_hours parameter to the function, never inlined.
  - insertSolve() extended: calls RPC, inserts with both anon_session_id +
    cluster_session_id, then recomputeSessionName() updates sessions.name
    (dominant problem_kind + date, source='auto' only, never overwrites
    'renamed' or 'batch'). session.cluster_boundary and
    session.cross_kind_first_problem events fire-and-forget.
  - /solve response: session_id field renamed to cluster_session_id.
    Shape: { correlation_id, solve_id, cluster_session_id }.
  - GET /sessions: returns owner's sessions with nested solves + metadata
    (id, name, source, created_at, last_solve_at, solve_count, solves[]).
    Scoped to authenticated user_id or anon X-Session-Id.
  - PATCH /sessions/:id/rename: sets name + source='renamed'. Subsequent
    auto-name recomputes never touch renamed sessions. Fires session.renamed.
  - /auth/merge-session: now re-owns sessions rows (user_id + anon_session_id)
    in addition to solves, so merged history reads correctly by user_id.
  - events.session_id populated with cluster_session_id on all new events.
  - Three session.* kinds instrumented: session.cluster_boundary,
    session.cross_kind_first_problem, session.renamed.
    session.loaded_without_new_solve deferred to frontend (Brief #4/#5).
  - BUILD_VERSION: "v4.5.0-session-model"

✅ Phase 5a — Sidebar Restructure + Optimistic Insert ✅ COMPLETE
  - frontend/src/app/state/sessionReducer.ts: single source of truth for
    sidebar + history + session navigation. Replaces 7 useState vars
    (sidebarCollapsed, historyList, historyLoading + session pointers).
    Two-pointer model: activeSessionId (server-authoritative, new solves only)
    vs displayedSessionId (view-only, changed by loading old work).
    activeSessionId is ONLY mutated by SOLVE_RECONCILED — never by DISPLAY_SOLVE.
    Normalized store: sessionsById + solvesById (flat byId maps, derived selectors).
    Derived: getBucketedSessions, getSessionSolves, isSessionExpanded selectors.
    Today bucket auto-expanded; Today's sessions auto-expanded; all others collapsed.
    Explicit TOGGLE_BUCKET / TOGGLE_SESSION override the defaults.
    pendingSolves map keyed by nonce for optimistic insert/remove.
    Batch slice (panelOpen, job) reserved for Brief #6; tab microcopy reserved for Brief #5.
  - /solve response extended with session: { name, created_at, is_new } — returned
    from insertSolve after dominant-kind recompute; additive only.
    recomputeSessionName() now returns { name, created_at } (was void).
  - History source switched from /history/list to GET /sessions. No refetch after
    solves — optimistic reconcile inserts locally. /history/list left in place (dead).
  - Optimistic insert in doSolve: SOLVE_INITIATED on solve fire (pending row visible
    instantly), SOLVE_RECONCILED on success (swaps pending for real solve, sets pointers,
    bumps session solve_count, updates session name to post-recompute value),
    SOLVE_FAILED on error (removes pending row, existing error UI fires).
  - Sidebar rebuilt as three-level hierarchy: time bucket → session → problem.
    Full-height scroll fixed: sessions region is flex-1 min-h-0 overflow-y-auto
    (was max-h-[320px] cutoff). Top nav and bottom cluster are flex-shrink-0.
    Session rows: batch sessions distinguished by stacked-layers icon.
    Context-menu rename on session rows (hover-revealed ···): inline input →
    PATCH /sessions/:id/rename → dispatch SESSION_RENAMED.
    Pending rows: "solving…" with pulse animation. Real solve rows: badge dot + timestamp.
    Currently displayed solve gets bg-white/[0.05] active treatment.
    Sign-in prompt shown for anon users who have local sessions.
  - session.loaded_without_new_solve event instrumented (frontend → POST /events):
    fires in loadHistoricalSolve when viewing a non-active session
    (displayed solve's cluster_session_id !== activeSessionId).
    Payload: { session_id, displayed_solve_id, was_active: false }.
  - POST /events backend endpoint added to index.js — receives frontend-originated
    events, calls logEvent fire-and-forget. Auth optional (Bearer or X-Session-Id).
  - BUILD_VERSION: "v4.6.0-sidebar-optimistic"

✅ Phase 5a — Polish 01 ✅ COMPLETE
  - Fixed double "solving…" pending row: removed the redundant bucket-level
    pending render (pendingInBucket). Each pending solve now renders in
    exactly one place — nested under its session when optimisticSessionId
    is set, or as a standalone row when null (no active session yet).
  - Sidebar default expansion changed: all time buckets
    (today/yesterday/week/older) expanded on launch; sessions default to
    collapsed (dropped the "Today's sessions auto-expand" rule). User drills
    in on demand. TOGGLE_BUCKET/TOGGLE_SESSION still work both ways.
  - Rename affordance: kebab (three-dot) icon replaced with a pencil icon
    that directly triggers inline rename. Same PATCH /sessions/:id/rename +
    SESSION_RENAMED flow, unchanged. Delete action deferred to a future brief.
  - Solution-view action cluster (Proof details | Advanced verification |
    View graph) no longer ghosts on hover — always opacity-100, always
    present. Split framing (border-t on action cluster, border-b on split
    columns) gates on splitKind !== null — present on both live and reloaded
    splits. shouldGhost removed.
  - Suppressed the `checked` one-line message flicker during the first-solve
    CAS auto-fire: user_reason now hidden while advancedVerifResult is null
    AND wedgeActive is true (in addition to the existing
    !advancedVerifResult gate), so it never flashes before the CAS result lands.
  - Removed the redundant "highlight Advanced Verification button" CTA
    (highlightAdvancedBtn state + ring/pulse treatment). RUN_ADVANCED_VERIFICATION
    suggestion now calls handleAdvancedVerification() directly instead of
    drawing attention to an always-visible button.
  - backend/artifact.js buildUserReason(): `checked`/unavailable copy reframed
    (Option B) from "Deterministic verification not available for this problem
    type. Use Advanced Verification for a deeper check." to "Step-by-step proof
    shown. Independent symbolic verification available." verified/
    discrepancy_detected/physics reasons untouched.
  - STRATEGIC_DECISIONS.md: logged the first-solve CAS auto-fire as a deliberate,
    scoped exception to the locked "Tier 3 CAS never auto-fires" rule (RESOLVED
    — First-solve CAS auto-fire).
  - BUILD_VERSION: "v4.6.1-polish"

✅ Phase 5a — Polish 02 ✅ COMPLETE
  - Suggestion chips deduped against the always-visible Advanced verification
    toolbar button (v4.6.1): no chip anywhere emits RUN_ADVANCED_VERIFICATION.
    backend/artifact.js buildSuggestions() confirmed already at the target
    state — VALIDATION_INCONCLUSIVE returns [] (commented to explain why:
    the `checked` state is covered by the one-line reason + toolbar button),
    VALIDATION_FAILED returns only "Check the problem formatting",
    PARSER_FAILED/PARSER_AMBIGUOUS return "Use the math keyboard" +
    "See formatting tips", DOMAIN_AMBIGUITY rewords to "Specify the domain
    or constraints" (confirmed UNREACHABLE — no path in
    mapVerificationToReasonCode returns it; case left in place, harmless).
  - Dead RUN_ADVANCED_VERIFICATION code removed from frontend: the
    handleSuggestion('RUN_ADVANCED_VERIFICATION') case and the
    displayedSuggestions filter that special-cased it (backend never emitted
    this action — both were unreachable dead code, removed rather than kept).
  - Chips restyled distinct from the `checked` status badge: rounded-md
    (badge stays rounded-full), leading monochrome line icon per action via
    new getSuggestionIcon(action) helper (keyboard glyph for
    OPEN_MATH_KEYBOARD, document/format glyph for SHOW_FORMAT_EXAMPLE,
    chevron fallback for others), border-white/[0.10] bg-white/[0.05]
    text-zinc-300 → hover bg-white/[0.07] border-white/[0.18] text-zinc-100,
    px-3 py-1.5 text-xs. Badge styling untouched.
  - BUILD_VERSION: "v4.6.2-suggestion-cleanup"

✅ Phase 5a — Top-Center Session Tab (Brief #5) ✅ COMPLETE
  - TAB_NAV_SOLVE wired in sessionReducer.ts: index math over getSessionSolves
    (newest-first). prev = i+1 (older), next = i-1 (newer). No-op at both
    boundaries. activeSessionId never mutated — invariant enforced in reducer.
  - handleTabNav() in page.tsx: computes target solve id, dispatches
    CLEAR_TAB_MICROCOPY, calls loadHistoricalSolve(targetSolveId) — mirrors
    sidebar click path exactly, no duplicate fetch logic.
  - Session tab JSX: fixed top-0 z-[26], centered in content area via
    left: calc(50% + contentOffset), translateX(-50%). Always in DOM.
    Empty state: DM Serif Display "Ergo." at 10% opacity inside a subtle
    border-white/[0.06] frame. After first solve: AnimatePresence 200ms
    content swap to session name in Geist Sans zinc-400.
    Arrows (prev/next SVG chevrons) render only when displayed session
    has ≥2 solves. Disabled (opacity-25 + cursor-not-allowed) at boundaries.
    Label source = displayedSessionId (not activeSessionId) — tab reads what
    the workspace is showing, not where new solves land.
  - tabMicrocopy 'started_new_session': AnimatePresence annotation below tab
    frame. Auto-dismisses after 4s via useEffect → CLEAR_TAB_MICROCOPY.
    Also cleared by arrow nav (CLEAR_TAB_MICROCOPY before load call) and
    on next DISPLAY_SOLVE (because SOLVE_RECONCILED updates displayedSessionId,
    resetting the microcopy condition). Never re-fires on reload.
  - Sticky answer bar shifted from top-0 to top-9 (sits below session tab).
  - Scrollable content area pt-8 → pt-20 (clears session tab + sticky bar).
  - scripts/verify/sessionTab.test.js: 14 assertions covering AC 1-3
    (index math, boundary no-ops, activeSessionId invariant, tabMicrocopy
    CLEAR and initial null). scripts/verify/run.js: suite runner (14/14 pass).
  - BUILD_VERSION: "v4.7.0-session-tab"

✅ Phase 5a — Session Tab Notch (Brief #5.1) ✅ COMPLETE
  - Restyled the session tab container into an opaque "notch": no top
    border, rounded-b-lg only (top corners square, flush to viewport top,
    no gap above), border-x border-b border-white/[0.08], bg-zinc-900 fill
    (same material family as the answer card, raised to a solid zinc step
    for opacity-against-the-void in the empty state).
  - Empty-state "Ergo." wordmark changed from text-white/[0.10] (8-12%
    ghost watermark) to full-opacity text-white DM Serif Display (14px) —
    reads as legible identity, not a placeholder.
  - Loaded-state session name (Geist Sans, zinc-400) unchanged; wordmark
    ↔ session-name AnimatePresence crossfade (200ms) preserved. Notch
    wrapped in motion.div with layout prop — width eases between the two
    content widths.
  - Prev/next arrows: relocated from inside the tab frame to independent
    motion.button siblings flanking the notch, each wrapped in its own
    AnimatePresence (opacity/scale, 150ms) so they mount/unmount without
    a layout jump. Visibility rule (≥2 solves, disabled at boundary),
    handleTabNav wiring, and TAB_NAV_SOLVE index math untouched.
  - Session-switcher chevron/dots affordance: never built, and the
    corresponding CLAUDE.md Section 5 line describing it is removed —
    sidebar remains the only cross-session nav surface.
  - scripts/verify/sessionNotch.test.js: 11 assertions — no switcher
    trigger in the session-tab block, exactly one prev/one next arrow,
    notch opacity/border classes present, old ghost-opacity/all-around
    border classes absent. Wired into scripts/verify/run.js (25/25 pass).
  - BUILD_VERSION: "v4.7.1-notch"

✅ Phase 5a — Durable Sessions (Step 1: Activation + Validated Attach) ✅ COMPLETE
  - get_or_create_active_session() gains a 5th param, p_active_session_id
    (DEFAULT NULL). New branch (inside the existing advisory lock): when
    non-null, validates the id belongs to the requesting owner and attaches
    directly (bumps last_solve_at, returns via_activation: true). On any miss
    (null, not found, foreign owner) falls through to the unchanged 4-hour
    clustering logic — never errors, never attaches cross-owner. Captured as
    backend/migrations/002_durable_session_activation.sql.
  - backend/supabase.js insertSolve(): accepts activeSessionId, forwarded as
    p_active_session_id. via_activation read from the RPC result and guards
    the session.cluster_boundary log (a manual attach is not a boundary event).
  - backend/index.js /solve: reads active_session_id from the request body,
    forwards to insertSolve. No server-side validation here — the Postgres
    function is the sole authority (defense-in-depth at the DB layer only).
  - frontend: /solve request body includes active_session_id: sState.activeSessionId.
    sessionReducer.ts gains ACTIVATE_SESSION (sets activeSessionId +
    displayedSessionId to the chosen session, nulls displayedSolveId — empty
    composer per §6b, clears tabMicrocopy) and DEACTIVATE_SESSION (clears all
    three pointers + tabMicrocopy).
  - page.tsx: handleReset's local-state reset extracted into clearWorkspace()
    (shared, no reducer dispatch). handleReset = clearWorkspace() +
    dispatch(DEACTIVATE_SESSION) — Home is now the deactivation gesture and
    also fixes the shipped bug where the notch retained the session name on
    an empty Home screen. handleActivateSession(sessionId) = clearWorkspace()
    + dispatch(ACTIVATE_SESSION, sessionId) — wired to the sidebar session
    name/label click.
    CAUTION: handleReset deactivates (Home gesture only) — use clearWorkspace
    for any visual-only clear that must preserve session pointers (e.g.
    loadHistoricalSolve, see Brief 07.1 below).
  - Sidebar session row: gained a chevron disclosure button (mirrors the
    bucket header pattern) for TOGGLE_SESSION (expand/collapse). The session
    name/label click now activates the session via handleActivateSession.
    Active session gets a subtle bg-white/[0.04] row highlight. Solve-row
    clicks underneath are unchanged (DISPLAY_SOLVE).
  - Durable sessions (v4.8.0): sessions are activatable/reopenable; new
    solves attach to the active session, validated server-side; Home
    deactivates and reverts the notch to the Ergo. watermark.
  - scripts/verify/durableSessions.test.js: 16 assertions — ACTIVATE_SESSION
    (sets active+displayed, nulls displayed solve, no-ops on unknown id),
    DEACTIVATE_SESSION (clears all pointers + tabMicrocopy), and regressions
    confirming DISPLAY_SOLVE and SOLVE_RECONCILED still honor the
    activeSessionId invariants. Wired into scripts/verify/run.js (41/41 pass).
  - BUILD_VERSION: "v4.8.0-durable-sessions"

  JPEG Extraction Bug — RESOLVED (no recurrence):
  - events table queried for debug.observation tagged jpeg_bug_2026_05:
    zero rows. Bug did not recur during testing. No fix needed.
  - Diagnostic instrumentation retained for passive monitoring; resolved
    (promoted/kept/deleted) in the pre-Phase-6 debug.observation sweep.

  Batch Entry + Result Panel Refactor (Brief #6):
  - All batch UI inherits the Pro-only gate from Pre-5a Batch Gating Correction.
  - Batch result view: full-screen overlay (Phase 5) is deleted entirely.
    Replaced by a secondary expanding panel sliding out from the sidebar.
  - Trigger: click the batch progress indicator in the sidebar.
  - Panel contents: queue list. Click any item → loads artifact into workspace.
    Discrepancy-first: auto-expand first discrepant item on batch complete.
  - Batch session: each batch job is its own session. Auto-named from
    extraction source. Does not merge into the surrounding time-cluster session.
  - Reducer slices reserved: batch.panelOpen, batch.job, BATCH_PANEL_TOGGLE,
    BATCH_JOB_SET, BATCH_QUEUE_UPDATED.

✅ Checking Repositioning — Docs Fold-In ✅ COMPLETE
  - CLAUDE.md: new "Product Identity — Checking" section (before §6), §13
    rewritten around the checking-first framing, §8 growth strategy replaced
    with the four-channel priority order, Step-Level Verification section
    annotated (locked mechanism text unchanged), five drift guards added to
    §11a, Open Items updated with four check-mode decision-sheet questions,
    Autonomy convention gained a Tier-A batching rule and a weekly
    constraint-measure rule, §9 gained a current-priorities note above the
    phase list.
  - STRATEGIC_DECISIONS.md: OPEN QUESTION 1 annotated with a dated update
    (original text preserved beneath it), plus three new entries —
    verification engine freeze (locked), distribution strategy + business
    ceiling honesty (locked), and "the sentence" (open, decision rule locked).
  - Docs-only brief — zero code, schema, or prompt changes. The check flow
    itself remains unspecified pending the forthcoming check-mode decision
    sheet.
  - BUILD_VERSION: "v4.8.1-docs-checking-repositioning"

🔲 Phase 5b — Pre-Deployment Features

  Step-Level Verification:
  - Add `step_kind` enum to solution JSON schema in math and physics
    system prompts. Values: transformation | derivation | application |
    evaluation | conceptual. No other schema changes.
  - Server logic in artifact.js or index.js:
    transformation → numeric equivalence check on consecutive
    summary_latex values via existing math.js sampling.
    evaluation → numeric equality check.
    All other kinds → not checked, no badge.
  - step_verification array added to artifact output:
    [{ section_index, step_kind, status: 'verified' | 'mismatch' |
    'unverifiable' | 'not_checked', evaluated_a, evaluated_b }]
    evaluated_a/b populated only on mismatch (Pro diagnostic data).
  - Frontend: per-section step badge renders beneath section title.
    Free: badge label only. Pro: mismatch expands inline diagnostic
    showing evaluated forms. Badge colors: emerald verified,
    amber mismatch, zinc unverifiable/not_checked.

  ⚠ REFORM PENDING (DECISION_SHEET_grouping_model.md): collections will group
    SESSIONS, not solves, and live on a separate page (not a solve-area tab). Do
    not build against the solve-based spec below. Rewritten with Section 15 in the
    collections brief.

  Collections (Pro-only):
  - Schema: `collections` table (id, user_id, name, created_at) +
    `collection_solves` join table (collection_id, solve_id).
    Many-to-many. No default collection.
  - Auto-organize: POST /collections/auto-organize clusters user's
    existing solves by problem_kind and question text server-side.
    No AI call. Returns suggested collection names + solve lists.
    User accepts, renames, or dismisses. Partial acceptance allowed.
    Never overwrites existing collections.
  - Manual multi-select: checkbox on hover over history items.
    Bulk action bar on selection. Assign to existing or new collection.
  - Endpoints: POST /collections, DELETE /collections/:id,
    POST /collections/:id/solves (single or array),
    DELETE /collections/:id/solves/:solve_id,
    GET /collections (list with solve counts),
    POST /collections/auto-organize.
  - UI: Collections opens as a tab in the solve area.
    Default: grid of collection cards (name, solve count, top 3
    problem_kind badges, last updated). Toggle to list view.
    View preference persists in localStorage.
    Click collection → solve list inside (same toggle).
    Click solve → loads artifact into workspace.
  - Free tier: Collections tab shows Pro upsell. No CRUD.
  - No collection sharing. Export covers that use case.
  - Collection delete does not delete constituent solves.

  Share Permalinks + Public Solve Pages (same system):
  - See Section 14 for full spec.
  - Schema additions to solves table: share_hash varchar(8) unique,
    is_public boolean default false, canonical_slug text nullable.
  - POST /share: generates share_hash, sets is_public if quality gate
    passes, claims canonical_slug if available for that problem.
  - DELETE /share/:hash: sets is_public false. Hash returns 410 Gone.
    canonical_slug and SEO page unaffected if already promoted.

  Export (Pro-only):
  - See Section 16 for full spec.
  - Formats: PDF, LaTeX, Anki — all three for single solve and collection.
  - POST /export/solve/:id and POST /export/collection/:id.
    Body: { format: 'pdf' | 'latex' | 'anki' }. Pro JWT required.
  - Free tier: Export entry point absent from UI entirely. Not hidden,
    not disabled — not rendered for free users.

✅ Phase 6a — Production Deployment ✅ LIVE (§2/§3 actual platform deploy completed
   after founder supplied Vercel + Railway account access mid-brief)
  - §0 cleanup: debug.observation sweep (jpeg_bug_2026_05 call sites deleted,
    kind unregistered), dead /history/list endpoint removed.
  - §1 POST /events hardening (Tier-B gated, implemented + curl-verified against
    both localhost and the deployed instance, reviewed before commit per the
    Autonomy convention): FRONTEND_EMITTABLE_KINDS allowlist in eventKinds.js
    (400 on any other kind); identity derived only from the auth JWT /
    X-Session-Id header, never the request body (curl-demonstrated: a spoofed
    body session_id/user_id is ignored, the header value is what gets stored);
    8KB payload cap (413); 60/min per-identity in-memory rate limit (429),
    single-instance assumption documented in code.
  - §2 Backend: deployed to **Railway** (chosen over Render — Render's
    free/starter tier spins down after 15 min idle, adding a 30-50s cold start
    on top of the ~13s median solve latency; Railway's always-on hobby tier
    avoids that). Service `ergo-backend`, domain
    https://ergo-backend-production.up.railway.app (Railway-provided subdomain;
    no custom domain — founder chose to launch on platform defaults). Env vars
    set via `railway variable set --stdin` (values piped directly from the
    local .env file, never typed into a command or printed to any transcript):
    ANTHROPIC_API_KEY, WOLFRAM_APP_ID, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
    FRONTEND_ORIGIN. BATCH_DEV_ALLOW explicitly set to `false` (not copied from
    the local dev value) — batch must stay gated off until Phase 6b ships a
    real Pro check, per the locked "batch is Pro-only" rule. `/health` live,
    returns build_version + timestamp. CORS: explicit allowlist via
    FRONTEND_ORIGIN (fails closed if unset) + localhost for dev.
  - §3 Frontend: deployed to **Vercel**. Project `hesham7/ergo-frontend`,
    production URL https://ergo-frontend-mu.vercel.app (default *.vercel.app —
    no custom domain per founder's choice). Env vars set via `vercel env add`
    (Production environment): NEXT_PUBLIC_API_URL (-> the Railway URL),
    NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (public/publishable
    by design — safe in client bundle), NEXT_PUBLIC_DESMOS_API_KEY (same),
    NEXT_PUBLIC_SITE_URL (-> the Vercel URL, for OG metadataBase).
    NEXT_PUBLIC_SHOW_BATCH_UI intentionally NOT set — its local-dev value is
    `true` (commented "Do not set in production" in the file itself); omitting
    it makes the code's own `=== 'true'` check default to false/absent, same
    as BATCH_DEV_ALLOW above. layout.tsx: metadataBase + openGraph.images wired
    to a placeholder SVG (frontend/public/og-image.svg) — not a designed asset,
    replace when the share-permalinks brief ships public solve pages.
  - Deploy blocker found and fixed: Vercel refused to build 16.0.3 ("Vulnerable
    version of Next.js detected"). Bumped to the latest stable 16.2.10 (same
    major version, no source changes) — tsc clean, local `next build` clean,
    then deployed clean. eslint-config-next bumped to match.
  - CORS loop closed: FRONTEND_ORIGIN (Railway) <-> NEXT_PUBLIC_API_URL /
    NEXT_PUBLIC_SITE_URL (Vercel) cross-wired after both first deploys, each
    redeployed once to pick up the other's URL.
  - §4 Production Supabase Auth redirect (Tier-B gated) — PROPOSED, NOT
    APPLIED: frontend calls `signInWithOtp({ options: { emailRedirectTo:
    window.location.origin } })`, so Supabase's Auth -> URL Configuration must
    allow `https://ergo-frontend-mu.vercel.app` (Site URL) and
    `https://ergo-frontend-mu.vercel.app/**` (Redirect URLs), in addition to
    the existing `http://localhost:3000/**` for local dev. No Supabase
    dashboard access in the assistant's environment — this requires the
    founder to apply it directly.
  - §5 Production smoke run — run against the live URLs, curl transcripts in
    the Phase 6a session report:
    - ✅ Anonymous solve: badge renders (verified/confirmed on a clean
      example), solve row persisted to Supabase with solve_id +
      cluster_session_id + an auto-named session.
    - ✅ CORS: disallowed origin gets no Access-Control-Allow-Origin header;
      the real frontend origin does.
    - ✅ Events: non-allowlisted kind -> 400; spoofed body identity ignored,
      header identity used (verified via the same logEvent()/Supabase insert
      path already proven live by the solve persistence test — the events
      table itself was not directly queried, to avoid handling the
      service_role key outside the deploy scripts).
    - ✅ Wolfram advanced verification: /verify on a differentiation problem
      returned cas.verdict "confirmed", badge upgraded to "verified".
    - ⚠️ NOT independently verified: magic-link sign-in end-to-end (needs a
      real inbox + browser click-through) and sidebar recency UI behavior —
      no browser automation tool is available in this environment. Founder
      should spot-check both manually once §4's redirect URL is applied.
  - Mid-run finding (NOT fixed here — out of scope, "no feature work"):
    a longer differentiation problem's model response hit the
    `max_tokens: 1200` cap mid-generation, produced unparseable JSON, and
    degraded to badge "checked" / VALIDATION_INCONCLUSIVE rather than
    crashing — the graceful-degradation path worked as designed, but the
    token budget itself may be too tight for longer solutions. Logged as an
    open item for a follow-up brief.
  - BUILD_VERSION bumped v4.10.1-newsession-placement -> v5.0.0-production —
    confirmed live via `/health` after redeploy.

✅ Phase 6b — Stripe + Server-Side Tier Enforcement ✅ COMPLETE (test mode)
  - §1 Schema (B — gated, applied and verified in 3 passes):
    006_billing_profiles.sql (table + RLS, "select own row" policy for
    authenticated, all writes via service_role), 007_billing_profiles_grants.sql
    (GRANT SELECT/INSERT/UPDATE/DELETE to service_role, GRANT SELECT to
    authenticated — 006 created the table but never granted base table-level
    privileges; RLS and GRANTs are separate Postgres layers, discovered live
    when the webhook's first write hit "permission denied for table
    billing_profiles" despite correct RLS), 008_events_select_grant.sql
    (GRANT SELECT, INSERT on events to service_role — see the events-table
    finding below; unrelated to billing_profiles but discovered via the same
    testing pass and fixed under the same gated-migration convention).
  - backend/stripeClient.js: Stripe SDK singleton, no explicit apiVersion pin
    (uses the SDK's own pinned default). Test-mode keys throughout; live-mode
    switch is founder-only (see go-live checklist below).
  - backend/billing.js: computeIsPro() (the locked isPro rule), getBillingProfile()
    (≤60s in-process cache), upsertBillingProfileFromSubscription() (idempotent —
    keyed on event.created written into updated_at; replaying an event or
    receiving a genuinely older out-of-order one is a no-op against a newer
    row), ensureBillingProfileCustomer() (customer_id written on first
    /billing/checkout, before any subscription exists), requirePro middleware
    (attaches req.billingUser), getDailyUsage()/getMonthlyUsage() (solves-table
    counts, 15/day + 120/month), and a **generic per-feature monthly taste
    meter** (FEATURE_LIMITS registry + checkFeatureTaste()/consumeFeatureTaste(),
    keyed by featureKey — not CAS-specific; a future metered feature, e.g. a
    check diagnostic, adds one FEATURE_LIMITS entry and reuses both functions
    with zero meter changes). Usage counted via one generic event kind
    (billing.feature_taste_used, feature_key in payload) rather than a kind per
    feature, since eventKinds.js's vocabulary is fixed and pre-registered.
  - Auto-fire redesigned from page-session-scoped to **once per identity, ever**:
    hasUsedAutoFire() reuses solves.verified_via = 'auto_cas' as its own
    permanent marker (no new column) — a solve's verified_via can only ever be
    set to 'auto_cas' once per identity, so "has this identity had their free
    auto-fire" and "mark it used" are the same write. /solve returns
    should_auto_fire_verification (computed from prior solves only); /verify
    independently re-derives eligibility server-side rather than trusting the
    client's `trigger` field (closes a bypass: a client always claiming
    trigger:'auto' can no longer dodge the taste meter). For an anonymous
    identity this necessarily degrades to per-session (anon_session_id is
    sessionStorage-based and rotates per tab, same as every other free-tier
    counter in this codebase) — a fresh session grants a fresh auto-fire.
    Signing in after an anonymous auto-fire correctly carries the marker
    forward via the existing merge-session re-own, so signing up is never a
    way to get a bonus.
  - POST /billing/checkout, POST /billing/portal, GET /billing/status
    (returns isPro, status, current_period_end, solves.daily/monthly,
    features.cas_taste, auto_fire_available — the single source the frontend
    reads for every gate point). POST /billing/webhook mounted with
    express.raw() between cors() and express.json() (git-diff-confirmed:
    the raw-body route is registered first, so express.json() never runs for
    that path) — verifies STRIPE_WEBHOOK_SECRET, handles checkout.session.completed
    / customer.subscription.created|updated|deleted / invoice.payment_failed,
    always re-fetches or uses the authoritative Subscription object (never
    infers status from event type — invoice.payment_failed re-fetches the
    subscription rather than hardcoding past_due), 200-and-ignores unhandled
    event types, 500s on genuine processing exceptions (so Stripe retries).
  - requirePro applied to /batch/extract (before multer parses the upload) and
    /batch/solve, replacing isBatchAllowed()/BATCH_DEV_ALLOW entirely. The old
    daily-quota-vs-batch-size check in /batch/solve was removed — batch is
    Pro-only and Pro has unlimited daily solves, so it was moot; only the
    50-problems-per-job PRO_BATCH_CAP remains. /solve gained a daily+monthly
    quota check (Promise.all, both queried before the Claude call so a
    rejected request never pays for a generation) and returns
    should_auto_fire_verification. /verify gained the CAS-taste gate
    (skipped entirely for Pro and for each identity's one free auto-fire).
  - getUserFromToken() (backend/supabase.js) rewritten from an unverified
    local JWT payload decode to supabase.auth.getUser(token) — a real
    signature verification. Found and fixed before requirePro was built on
    top of it: an unverified 'sub' claim would have let anyone forge a token
    claiming to be any user_id and read/spoof another user's Pro status,
    which would have made every Pro gate in this brief spoofable. All 9
    call sites (now async) updated, including /events which wasn't even an
    async handler before.
  - Frontend (frontend/src/app/page.tsx): BillingStatus type + billingStatus
    state, fetched via fetchBillingStatus() on mount/auth-change and refreshed
    after every /solve and /verify call. NEXT_PUBLIC_SHOW_BATCH_UI env flag
    removed — showBatchUI is now `billingStatus?.isPro === true` (component
    state, defaults to hidden while loading — same "absent, not hidden" rule,
    now server-driven). hasSeenAdvancedVerification state removed entirely —
    the auto-fire decision is read fresh from res.data.should_auto_fire_verification
    after every /solve response, with zero client-side memory to disagree with
    the server. advancedVerifUsed/ADVANCED_VERIF_FREE_LIMIT (client-side CAS
    counter) removed — handleAdvancedVerification no longer pre-checks
    anything; the server's 403 cas_taste_exceeded is what shows the upsell
    gate. /solve's 429 (daily or monthly) surfaces a clean inline message
    with an "Upgrade to Pro" link instead of the prior silent generic-error
    path. "Upgrade to Pro" / "Manage billing" wired to real POST
    /billing/checkout / POST /billing/portal with redirect; anonymous users
    hitting a Pro gate are sent to sign in first (Checkout requires a JWT).
  - **A pre-existing, project-wide finding surfaced by this brief's testing,
    not caused by it:** the events table has never had a working GRANT for
    service_role — neither SELECT nor INSERT — since it was built
    (2026-06-05, v4.4.0-quick-wins). Every logEvent() call in this project's
    history has been silently falling back to a local JSONL file
    (backend/logs/events-fallback.jsonl, 262 entries as of this brief, every
    one tagged "permission denied for table events") instead of reaching
    Supabase. In production (Railway) that file lives in the container's
    ephemeral filesystem and is wiped on redeploy — that historical data is
    very likely unrecoverable. Fixed going forward by 008 (see above). A
    second, related bug in this brief's own billing.js code (getDailyUsage/
    getMonthlyUsage/getMonthlyFeatureUsage/hasUsedAutoFire not checking the
    `error` field on their count queries) had been silently masking the same
    class of failure as "0 used" / "not yet used" instead of surfacing it —
    fixed in the same pass (see Principles & Learnings). eventLog.js's
    writeFallback() now console.error's on every Supabase-write failure, not
    only when the fallback file write itself also fails — the fallback path
    is still fully non-blocking, just never invisible again.
  - Test matrix (§5, all against real Stripe test-mode objects + a live
    backend, not mocked): real checkout → active → isPro:true; real
    cancellation → canceled → isPro:false, /batch/solve re-blocks the same
    user, /sessions (history) still loads; invoice.payment_failed → past_due
    → isPro:false, via a Stripe test clock (pm_card_chargeDeclined errors on
    .attach() itself rather than at charge time — switched to removing the
    default payment method before the renewal instead); bad signature → 400,
    row unchanged; replaying a real event (including one made stale by real
    intervening state changes) → rejected, row identical; daily quota seeded
    to 14, 15th real solve succeeds, 16th → 429; monthly seeded to 119
    (backdated >24h so the daily gate doesn't interfere), 120th succeeds,
    121st → 429; auto-fire fires once (uncounted), a second solve for the
    same identity confirms should_auto_fire_verification is now false (the
    "reload" proof — no client state involved), 3 manual CAS-taste uses
    succeed, 4th → 403, confirmed against the events table directly (exactly
    3 billing.feature_taste_used rows, not 4).
  - Two scenarios need a real browser and could not be run headless — added
    to the founder's manual verification pass (already tracked from Phase 6a
    for the magic-link click-through): (1) completing a Stripe Checkout /
    Customer Portal hosted page end-to-end (both have no API to submit
    programmatically; substituted with the equivalent API-driven Stripe
    calls — pm_card_visa + subscriptions.create/.cancel — for automated
    testing, which exercise the identical downstream webhook code path); (2)
    startWedgeSequence's animation timing when auto-fire actually triggers —
    timing was tuned assuming auto-fire fired once per page load; it's now
    once per identity ever, and whether the animation still *feels* right on
    a real trigger is a UI judgment call, not something verifiable headless.
  - BUILD_VERSION bumped v5.0.0-production -> v5.1.0-stripe.
  - Go-live checklist (founder-only, founder-executed — Claude Code prepares,
    never touches live keys): swap to live-mode keys in platform env, create
    the live-mode Product/Price, register the live webhook endpoint + secret,
    run one real $12 checkout and immediately cancel it.

✅ Pre-Term Bug Pass — Auto-Fire Grey-Out, View Graph, Proof Panel Triage ✅ COMPLETE
  - Functional-only pass (Autonomy A) — no visual redesign, no verification
    logic/copy changes, no billing changes. First pass (code-trace only) was
    rejected by founder review for items 2 and 3 — both were re-diagnosed
    with LIVE reproduction (a real Chrome instance driven via a temporary
    Puppeteer harness against the actual running dev servers, plus direct
    `/solve` and `/verify` calls) and re-fixed for real. Findings and fixes
    below reflect the corrected pass.
  - **Item 1 — auto-fire grey-out (fixed, code-trace was sufficient here):**
    the auto-fire branch in `doSolve` (`frontend/src/app/page.tsx`,
    `should_auto_fire_verification` block) started the wedge/verification
    sequence but never set `advancedVerifFired`/`advancedVerifLoading` — only
    `handleAdvancedVerification` (the manual path) did, so the button stayed
    clickable/undimmed through and after an auto-fire. Fixed by setting both
    at the same point the manual path does, and resetting both to `false` in
    `.finally()`. A second, related gap: `clearWorkspace()` (shared by
    `handleReset`, `handleActivateSession`, `loadHistoricalSolve`) reset
    `advancedVerifResult`/`showAdvancedVerifGate` but not
    `advancedVerifFired`/`advancedVerifLoading` — so navigating to a
    different session or historical solve after an auto-fire left the button
    stuck greyed out for an artifact that had never been verified. Both now
    reset there too.
  - **Item 2 — View graph (root cause found + fixed via live reproduction):**
    the code-trace pass narrowed an over-broad `graphable` guard in
    `backend/artifact.js` (real fix, kept — see below) and closed a
    stale-Desmos-instance race (real fix, kept), but neither was the actual
    "loads but renders nothing" bug the founder reported. Root cause, found
    by patching `Desmos.GraphingCalculator`/`setExpression` in a live browser
    against the real running app and reading `calculator.expressionAnalysis`
    directly: Desmos's `setExpression({latex: ...})` parser treats a bare
    function name like `cos(2x)` as **implicit multiplication of separate
    single-letter variables** (`c*o*s*(2x)`) — confirmed live with
    `isError: true, errorMessage: "Too many variables. Try defining 'c', 'o'
    or 's'."` — nothing plots, no console error, no visual error state, just
    an empty grid. `graph_expression` is model-generated plain notation
    (`"y=cos(2x)"`, `"y=sin(x)"` — the prompt's own examples are plain, not
    LaTeX-escaped), so this fires on essentially every trig/log/sqrt/exp
    graphable case, i.e. most of them — matching "most of the time it's
    clunky and barely works." A live syntax probe against the real Desmos API
    (11+ candidate expressions) established the exact rule: named functions
    (`sin, cos, tan, sec, csc, cot, ln, log, exp, arcsin, arccos, arctan`)
    need a LaTeX backslash (`\cos`); `sqrt` specifically needs brace syntax
    (`\sqrt{x}`, not `\sqrt(x)` — confirmed that's a *different* parse error);
    pure algebra (polynomials, implicit conics, rationals) is unaffected
    either way. Fixed: new `toDesmosLatex()` helper (`page.tsx`) applied at
    both call sites that hand an expression to Desmos — the live
    `setExpression()` call and the "Open in Desmos ↗" external link (same bug
    class, was previously unconverted there too). Live-reconfirmed
    end-to-end after the fix: `setExpression({latex: "y=\\cos(2x)"})` →
    `isError: false`, and a screenshot shows the actual cosine curve plotted
    (was a blank grid before). Both real fixes now in the tree:
    1. `backend/artifact.js`'s implicit-expression guard (added in Polish
       Brief 06) was over-broad: it rejected `graphable` for *any* equation
       containing both `x` and `y` that didn't start with `y=` — which also
       killed legitimate implicit curves the prompt explicitly lists as
       graphable (e.g. `x^2+y^2=25`). Narrowed to reject only genuine
       unresolved-derivative notation (`dy/dx`, `d/dx`, `d/dy`, `y'`). Also
       added a guard rejecting `graphable` outright when
       `normalized.kind === 'system'` — a system's answer is a discrete
       point, not a single plottable curve, and the schema carries only one
       expression string.
    2. `frontend/src/app/page.tsx`'s Desmos lifecycle effect scheduled the
       `setExpression` call in an untracked inner `setTimeout` (100ms after
       calculator init). A fast close→reopen or artifact switch within that
       window left the timeout uncancelled by the effect's cleanup; it could
       later fire against a *different* (newer) calculator instance with a
       *stale* expression. Fixed by capturing the instance in a local
       variable, tracking the inner timeout id, clearing it in cleanup, and
       checking `calculatorRef.current === instance` before calling
       `setExpression`.
    - Historical-solve load path traced and confirmed unaffected: `/history/get/:id`
      returns the full stored `artifact` (including `graph`) unmodified except
      for `verification.badge` during lazy Tier-1 revalidation.
    - Narrow viewport (`w-[500px]` fixed popover) checked and left alone —
      consistent with the rest of the page's non-responsive layout, not a
      regression; belongs to the design pass per the brief.
    - Secondary, lower-severity finding (not fixed, noted): on a cold Desmos
      script load (first "View graph" click in a session) the popover can
      render fully blank — no grid, no axes — for up to a couple seconds with
      no loading indicator, before the existing retry loop (up to 8s) picks
      it up. Live-observed once during reproduction. Worth a loading state in
      the design pass; not the reported bug (which reproduced on a *warm*
      load with a fully-rendered, empty grid).
  - **Item 3 — Proof details panel (root cause found + fixed via live
    reproduction):** the code-trace pass fixed real legibility issues
    (`formatValue`/`formatMethodLabel`, kept — see below) but missed the
    actual "nearly empty after CAS" bug the founder reported, because
    `getVerificationDetails()` was never exercised against a real
    post-CAS artifact. Root cause, found by driving a real solve to
    completion in a live browser and calling `/verify` directly to inspect
    the merged artifact: `applyAdvancedVerification()` (`backend/artifact.js`)
    only ever updates `verification.{badge,certainty,reason_code,method,
    user_reason}` — it never touches `verification.meta`, which stays
    whatever Tier 1 left it as (`null` for problem kinds Tier 1 doesn't
    cover, e.g. differentiation). Meanwhile the real diagnostic data
    (`wolfram_result`, `expression_checked`, `audit_answer`, `confidence`,
    dimensional analysis, etc.) sits on `artifact.cas` / `artifact.audit`
    the whole time — already used to render the confirmed/discrepancy split
    elsewhere on the same page. `getVerificationDetails()`
    (`frontend/src/app/page.tsx`) only ever read `artifact.verification.meta`
    — zero code path looked at `artifact.cas` or `artifact.audit` — so once
    CAS ran, the panel fell back to one row: `Method: Wolfram Cas` (or
    `Verification` before that). Confirmed live end-to-end
    (`differentiate x^3 * ln(x)`, real Wolfram Alpha call via the running
    backend): panel went from `METHOD / Wolfram Cas` (one row) to `METHOD /
    Wolfram Cas`, `CAS VERDICT / Confirmed`, `EXPRESSION CHECKED /
    d/dx[x^3 * ln(x)]`, `WOLFRAM RESULT / d/dx(x^3 log(x)) = x^2 (3 log(x) +
    1)` (four rows, real data, no overflow) — screenshot captured. Fixed:
    `getVerificationDetails()` extended to also read `artifact.cas`/
    `artifact.audit` when `used` is true, using the exact same row shape as
    the existing Tier-1 fields (no new component, no hierarchy change — a
    mechanical extension of the panel's own established pattern). Call site
    changed from `getVerificationDetails(artifact)` to
    `getVerificationDetails(advancedVerifResult ?? artifact)` — the same
    live-result-first precedence used elsewhere on the page (`splitKind`,
    `wolframDisplay`) — so a just-completed CAS run reaches the panel in the
    same session, not only after a reload. This is data-availability, not
    hierarchy/redesign — the panel's existing "one row per available fact"
    pattern was mechanically extended, nothing about what the panel *should*
    communicate was decided.
    Also kept from the first pass (real, still correct fixes):
    `formatValue()` flattened plain key/value objects (the `Evaluated
    values` variable scope) into `x = 2.5, y = -3.33` instead of raw
    `{"x":2.5,"y":-3.33}` JSON; the value container got `break-words` so
    long unbroken diagnostic strings wrap instead of overflowing/clipping;
    `formatMethodLabel()` guarded against a non-string `method` (defensive).
    See `PROOF_PANEL_NOTES.md` (repo root, updated) for what the panel now
    shows and what's still structurally weak — the "Method" row still
    renders unconditionally (dead fallback text), and CAS/audit rows use the
    panel's generic field-list pattern rather than a designed vocabulary;
    both logged as design-pass input, not built here.
  - **Item 3 (separate) — graphable calibration, investigated, NOT changed
    per explicit instruction:** founder reported "View graph" absent far
    more often than expected, specifically flagging limits. Six real
    `/solve` calls (limit, definite integral, indefinite integral,
    derivative, system, circle) plus a direct test of the current guards
    against each real payload established: **the artifact.js guards are not
    the cause.** They only ever turn a model-supplied `graphable:true` into
    `false` — never the reverse — and for limits/definite integrals/systems
    the model itself already returns `graphable:false` with an empty
    `graph_expression` before any guard runs (confirmed by feeding the exact
    real payloads through the current `buildProblemArtifact` and observing
    no guard fires because there's nothing to reject). The actual ceiling is
    the prompt's own scoping: `graphable: true ONLY if the RESULT is an
    explicit function y=f(x)...` (`backend/index.js`, math system prompt,
    ~line 2038/2174). For a limit or definite integral, the *result* is a
    plain number by mathematical definition (e.g. `final_answer_latex: "4"`)
    — it structurally can never satisfy that rule, regardless of how
    plottable the *underlying function in the problem* is. This is very
    likely the dominant driver of the "greys out more than expected"
    complaint, since limits are a common topic and 100% of them hit this
    exclusion, not just ambiguous edge cases. A secondary, smaller gap:
    indefinite integrals return a function-shaped answer (e.g.
    `-x^2\cos(x)+2x\sin(x)+2\cos(x)+C`) that's arguably graphable (with
    `C=0`) but is still marked false, likely because it lacks a `y=` prefix
    and carries an unresolved `+C`. Whether to expand `graphable` to mean
    "graph the function the problem is about" rather than "graph the literal
    final answer" is a real product decision (a prompt change, not a bug
    fix) — logged as an open item below, not decided or built here per
    explicit instruction. Confirmed via the same investigation that a
    prompt-only fix would require no artifact.js guard change: a synthetic
    "model said graphable:true for the limit's underlying function" fixture
    passes through the current guards untouched.
    Aside (unrelated, not investigated further): the derivative test case
    (`find dy/dx if y = x^3 - 2x`) triggered `mixed_prose_input`/
    `PARSER_AMBIGUOUS` and returned a `final_answer_latex` that looked like
    a leaked JSON fragment (`"concept": "Algebraic manipulation..."`) — a
    separate, pre-existing model-response-parsing anomaly, out of this
    brief's scope, flagged for a future look.
  - **Doc-drift correction:** Section 10's Frontend description (dating to
    Task 3e-2, before the auto-fire/fired-state work existed) still read
    `disabled={!!advancedVerifResult}` for the Advanced verification button —
    stale since Phase 6b's gating rework. Corrected below.
  - `scripts/verify/preTermFixes.test.js`: 42 assertions — the original
    code-trace fixes (graphable guard via the real `backend/artifact.js`
    module; `advancedVerifFired`/`advancedVerifLoading` wiring via source
    checks; `formatValue`/`formatMethodLabel`), plus new coverage for both
    live-confirmed bugs: `toDesmosLatex()` against the exact cases verified
    live against the real Desmos API (including the idempotent
    already-escaped case and the `\sqrt{}` vs `\sqrt()` distinction), and
    `getVerificationDetails()` CAS/audit surfacing against the real captured
    `/verify` payload shape, plus a source check confirming the
    `advancedVerifResult ?? artifact` precedence is actually wired at the
    call site. Wired into `scripts/verify/run.js` (all passing).
  - BUILD_VERSION bumped v5.1.0-stripe -> v5.1.1-preterm-fixes.

✅ Public Landing Page (BRIEF_LANDING_PAGE.md v5.2.0) ✅ COMPLETE
  - Root route now branches on client-side Supabase auth state, read-only —
    no changes to auth logic itself. `authChecked` (new state, flips true
    once the existing initial `supabase.auth.getSession()` call resolves)
    gates the branch so neither surface flashes before the session check
    lands: unchecked -> blank zinc-950 shell; checked + no user -> new
    `LandingPage` component; checked + user -> the existing solve surface,
    unmodified. No new route — same `frontend/src/app/page.tsx` file, same
    URL, decision made entirely client-side.
  - `LandingPage`, `HeroPanel`, `TrustStateRow`, `PricingCard` added to
    `page.tsx` (module scope, above `Home()`) — one page, four regions per
    the brief: header, hero (two-column, static illustration panel on the
    right), trust strip (3 columns, honest-states ladder), pricing (Free +
    Pro cards) + closing slogan/CTA/footer. All copy marked [LOCKED] in the
    brief reproduced verbatim (headline, subhead, both slogan placements,
    both trust-01/02 blocks, all four trust-ladder states, both pricing
    cards' bullets/footnotes, the hero panel's caption/footer row). Verified
    programmatically (every locked fragment searched for verbatim in the
    built file) and visually (Puppeteer screenshots at 1440px and 375px
    against the local dev servers).
  - Hero panel is a hand-authored static illustration, not a live-solve
    embed: fixed differentiation example, five plain working rows (no
    per-row badges), a VERIFIED badge reusing the app's real
    `getBadgeClasses('verified')` classes, and three static action-looking
    elements (`<span>`, not `<button>` — no onClick, non-interactive by
    construction, per the brief).
  - Trust-03 honest-states ladder styled per mockup (brief's explicit
    override for this one component): filled dot for Verified/Discrepancy,
    hollow ring for Checked/Not verified; Verified and Checked both render
    in the emerald family, Not verified in zinc, Discrepancy in amber —
    existing tokens only, no new colors, matching the mockup's visual
    treatment for this specific ladder (the live app's `checked` badge
    stays zinc everywhere else; this is a landing-page-only illustrative
    choice, not a change to the locked app badge system in Section 2/6).
  - CAS_FREE_LIMIT resolved from a single source, no duplicated constant:
    `LandingPage` calls the existing (already-shipped, Phase 6b) unauthenticated
    `GET /billing/status` endpoint — with no Authorization header and no
    X-Session-Id, exactly like any other logged-out visitor — and reads
    `features.cas_taste.limit`, which the backend computes live from
    `billing.js`'s `FEATURE_LIMITS.cas_taste` (the exact same registry that
    gates the real meter). No new backend endpoint, no env var, no
    hardcoded fallback number on this surface (deliberately stricter than
    the existing in-app `?? 3` fallback pattern elsewhere — see Principles
    & Learnings #24). While the fetch is in flight the bullet renders a pulsing
    skeleton in place of the digit, never a guessed number.
  - Sign-in modal (magic-link form) extracted from inline JSX into a
    `renderAuthModal()` closure inside `Home()` — same exact JSX (diffed
    byte-for-byte against the pre-brief version), now called from both the
    landing branch and the solve-surface branch. "Try Ergo free" and "Sign
    in" (six CTA instances total: header x2, hero x2, closing x2) all call
    the same `onCTAClick`/modal-open handler — two labels, one destination,
    per the brief's ROUTING section.
  - `frontend/src/app/layout.tsx` metadata updated to the brief's META
    section (title "Ergo — The answer, and the proof.", description = the
    locked subhead text, same values mirrored into `openGraph`). This is
    the one place metadata is set — Next.js metadata is server-rendered
    per-route, not per-visitor, and the landing/solve-surface split is a
    client-side decision, so it isn't (and can't cleanly be) conditional
    per auth state; the existing OG image placeholder is unchanged per the
    brief ("existing OG image placeholder is fine").
  - Verified via a temporary local Puppeteer harness (browser automation is
    otherwise unavailable in this environment, per the existing Open Items
    convention): screenshots at 1440px confirm the composition matches
    `landing_2a_1/2/3` mockups region-for-region; screenshots at 375px
    confirm the hero stacks (text above panel) with zero horizontal
    overflow (`document.documentElement.scrollWidth === window.innerWidth`)
    and no console errors. `curl /billing/status` against the local backend
    confirmed the live value (3) flowing into the rendered "3/month
    independent CAS confirmations" bullet — single-source resolution
    confirmed end-to-end, not just by code inspection.
  - `git diff` confirmed the authenticated (solve-surface) render path is
    byte-identical to pre-brief — the only removal in the whole diff is the
    sign-in modal block that moved into `renderAuthModal()`; every other
    change is additive (new components, `authChecked` state, the routing
    branch itself). Acceptance criterion 2 ("signed in ... pixel-identical
    to today") holds by construction, not just by inspection.
  - Production deploy (git push to `main`, which is wired to auto-deploy on
    both Railway and Vercel per Phase 6a) and the resulting `/health`
    BUILD_VERSION check were deliberately left to the founder rather than
    run autonomously — pushing to the live, monetized production app is
    outside what this brief's Autonomy A grant was read to cover (Tier A
    here covers implement-and-commit; it does not by itself authorize an
    unprompted push to a shared production remote). Locally: backend
    `/health` confirmed `v5.2.0-landing` after restarting the local dev
    server; the production check remains an open item below.
  - BUILD_VERSION bumped v5.1.1-preterm-fixes -> v5.2.0-landing.

🔲 Phase 6 — remaining deployment/monetization items (not in Phase 6b's scope)
  - Production Supabase Auth redirect URL — still proposed, not applied
    (tracked in Open Items, Phase 6a §4).
  - Schema.org structured data + sitemap for public solve pages — deferred to
    the share-permalinks brief (tracked in Open Items, Phase 6a).
  - ToS at deployment (perpetual right to use verified problem statements as
    canonical reference content) — not yet drafted or added.
  - Pricing experiment: test $15/month after 30 days of conversion data —
    explicitly out of this brief's scope ("no pricing experiments").

🔲 Phase 7 — Interactive Mode (Full)
  ⚠ HELD (2026-11-29) — design question open: unverified conversational AI
  math inside a product where every answer carries a verification state.
  No brief until resolved. See STRATEGIC_DECISIONS.md, Direction reset.
  Conversational follow-up on solved problems. UI already scaffolded
  (interactive bookmark tab, interactiveMode state). Full behavior
  post-deployment only. interactiveMode never resets between solves.

🔲 Phase 8 — Analytics
  Verification tier hit rates by problem_kind, step verification
  mismatch rate by step_kind, failure reasons, suggestion usage,
  conversion funnel, cost-per-solve, share/SEO page click-through.
```

---

## Section 10 — Current Code State (replace entire section)

```
10. Current Code State

Backend (/backend)
  - Express + @anthropic-ai/sdk (OpenAI fully removed)
  - Model: claude-sonnet-4-5 for solution generation (SOLUTION_MODEL env var override supported)
  - /solve: working; reads mode, ignores detailLevel (removed)
  - Validation engine: solid (equation substitution, system checks,
    inequality, numeric, MVP fallbacks)
  - artifact.js: badge, certainty, reason_code, user_reason, suggestions
  - Tier 2 normalization: LIVE — normalized_expression embedded in solution
    call, returned alongside solution, used for deterministic validation retry
  - normalizeQuestionForModel(): utility function exists to strip method verbs
    ("factor", "expand", etc.) from question before model call — carry forward
    in all future prompt changes
  - Math prompt: student-audience system prompt, concept field explicitly
    instructed to explain *why* in plain language
  - Physics prompt: structured JSON path, concept field live, mirrors math path.
    detailLevel switch removed. temperature: 0.3.
  - Physics verification: unchanged, returns unavailable/physics_not_supported
  - artifact.js: structuredSolution used for both modes (mode guard removed);
    advancedVerificationUsed param accepted and written to cost_meta
  - Verification input priority: normalized_expression is now primary input to
    verifyMathAnswer; raw input (mathPayload) is fallback only. If model returns
    no normalized_expression, raw input is sole attempt. normalizedUsed flag
    reflects which input actually produced the final result.
  - sanitizeCommonTypos(): collapses repeated connector words (and/or/with) at
    input entry. hadTypos flag → 'input_may_have_typos' reason on unavailable.
  - detectMixedProseInput(): heuristic prose+math flag. MATH_INSTRUCTION_PHRASES
    exemption list prevents false positives on valid math instructions (find the
    eigenvalues, differentiate, integrate, etc.). Does not block solve.
  - artifact.js: 'input_may_have_typos' → PARSER_FAILED;
    'mixed_prose_input' → PARSER_AMBIGUOUS. Both surface correct chips.
  - Math/physics prompts: `graphable` and `graph_expression` fields added to
    JSON schema. Model instructs when to set true and provides Desmos-ready
    expression string.
  - artifact.js: extracts graphable/graph_expression from structuredSolution;
    guard forces graphable:false if expression is empty. Writes
    `graph: { graphable, expression }` to artifact at top level.
  - wolfram.js: four exported functions:
      stripLatexForWolfram(latex) — LaTeX to plain math conversion including
        letter→function implicit mult (xsin(→x*sin(), power→letter rule
        (x^2ln→x^2*ln), negative lookbehind protecting ^2( from ^2*(.
      buildWolframQuery(question, kind) — legacy regex-based query builder.
        Still in codebase, no longer called in CAS path.
      compareWithWolfram(claudeAnswer, wolframResult, kind) — three-tier:
        numeric sampling → string normalize → unavailable. toMathjs() helper:
        strips LaTeX, extracts RHS when expression contains = (handles model
        writing simplification steps as "A = B"), expands trig shorthands
        (sec→1/cos, csc→1/sin, cot→cos/sin) via expandTrigShorthands() for
        math.js compatibility. Converts ln()→log(). Never false-positive.
        Known limit: expandTrigShorthands regex is single-depth paren only.
      inferKindFromQuery(query) — reads model-generated query string to determine
        Wolfram pod lookup kind (differentiation/integration/simplification/equation).
        Replaces detectOperationKind() in CAS routing.
  - wolfram_query: model generates Wolfram Alpha-ready query in same solution
    call (zero extra cost/latency). Targets Wolfram syntax specifically
    (d/dx[...], ln(x)) — distinct from normalized_expression (math.js syntax).
    Equations/systems return null; Tier 1 handles those. Extracted in index.js
    parsing block as wolframQueryFromModel, stored on structuredSolution.
  - physicsAudit.js: LIVE — second Claude call (claude-sonnet-4-5, temp 0.3)
    instructed to use a different physical method. Returns { agrees,
    audit_answer, method, confidence, note, dimensional }. Lightweight unit
    regex for dimensional analysis.
  - CAS routing (index.js): wolframQuery = structuredSolution.wolfram_query.
    If null → skip (log reason), verdict unavailable. If present →
    queryWolfram(wolframQuery, inferKindFromQuery(wolframQuery)) →
    compareWithWolfram(). Physics path unchanged (uses physicsAudit.js).
  - artifact.js: accepts casResult + auditResult. Writes cas: { verdict,
    wolfram_result, expression_checked, used } and audit: { verdict,
    audit_answer, method, confidence, note, dimensional, used }.
    cost_meta includes cas_used and audit_used booleans.
  - Math/physics system prompts: audience reframed to technically literate
    grad students. explanation "justify the move, don't describe it" (2–3
    sentences dense). concept "name the principle, apply it directly" (1–2
    sentences, no definitions). overview one sentence. No logic changes.
  - normalizeQuestionForModel(): strips only conversational filler (please,
    can you, could you, etc.). All math operation verbs preserved intact.
  - verifyDirectEquality(): new fast path in verifyMathAnswer — evaluates
    both sides of single-equation inputs numerically via math.js. Covers
    sin(pi/4)=sqrt(2)/2, cos(0)=1, and all pure trig/numeric evaluations.
    Called before substitution path; falls through if free variables present.
  - artifact.js: physics badge override — when auditResult.used, sets
    badge→"checked", method→"cross_method_audit", user_reason reflects audit
    outcome. Without audit: "Use Cross-Method Audit for an independent check."
  - Solution model reverted to claude-sonnet-4-5 (founder decision).
  - SOLUTION_MODEL env var allows override. artifact.js cost_meta.model reads from env.
  - casLogger.js: logCasEvent() appends JSONL to backend/logs/cas-events.jsonl.
    Directory created on load. Sync write, failures swallowed. Phase 2 fields
    (numeric_attempts, numeric_matches) present as null placeholders.
  - scripts/read-cas-log.js: reads cas-events.jsonl, prints verdict/kind
    breakdowns + last N events. Node stdlib only.
  - BUILD_VERSION: "v3.6.0-cas-compare-rebuild"
  - eventLog.js: logEvent() fire-and-forget event writer; newCorrelationId() generator.
  - eventKinds.js: locked vocabulary (17 kinds), runtime-enforced.
  - scripts/read-events.js: query utility for events table.
  - logEvent + newCorrelationId imported in index.js — no call sites yet (Commit 2).
  - BUILD_VERSION: "v4.2.0-events"
  - All /solve failure points (model parse, verify throw, top-level catch) call logEvent
    with correlation_id from newCorrelationId(). insertSolve is awaited before res.json.
    Response now includes correlation_id, solve_id, session_id.
  - /verify reads correlation_id from request body. Instruments verify.cas_timeout,
    verify.cas_skipped, verify.compare_unavailable, audit.parse_fail.
  - /extract-problem, /batch/solve, /batch/extract, /auth/merge-session,
    /history/get/:id revalidation all instrumented with their respective event kinds.
  - solveOne unchanged. Batch instrumentation lives at handler layer.
  - BUILD_VERSION: "v4.2.1-instrumented"
  - /verify (PHASE_5A_BRIEF_08): now accepts solve_id, trigger ('auto'|'user'), and
    artifact (the current/solve-time artifact) in the request body, plus owner
    identity via Authorization: Bearer JWT or X-Session-Id (same pattern as
    /sessions/:id/access). artifact.js exports applyAdvancedVerification(artifact,
    { casResult, auditResult }) — the same badge/certainty/reason_code/method/
    user_reason override logic previously duplicated client-side, now run
    server-side on every /verify call (math CAS confirmed/discrepancy/unavailable;
    physics audit → checked/cross_method_audit). Response now includes
    artifact: <merged artifact> alongside cas/audit. When solve_id is present and
    the requester owns that solve row, supabase.js persistVerificationResult()
    fire-and-forget writes artifact, badge, verified_via ('auto_cas' | 'user_cas',
    derived from trigger), last_revalidated_at, last_revalidated_build_version.
    No solve_id, no owner match, or row not found → verdict/merged artifact still
    returned (200), persistence silently skipped; owner-mismatch logs
    verify.persist_skipped. /history/get/:id is unchanged but now returns the
    persisted upgraded badge/artifact on reload — no frontend change needed there.
  - /history/get/:id (Brief 08.1): canRevalidate now additionally requires
    !data.verified_via — once a Tier 3 (CAS/audit) result has been persisted
    for a solve, lazy Tier 1 revalidation is skipped entirely, even when
    build_version is stale. Without this guard, the BUILD_VERSION bump in this
    same brief (v4.9.3 -> v4.9.4) would mark every pre-existing verified solve
    as stale on its next load and Tier 1 would overwrite artifact.verification
    (and the badge) back to its solve-time value, clobbering the persisted
    Tier 3 result. The isStale branch (last_revalidated_at/build_version
    stamping) still runs for verified_via rows; only the artifact/badge
    overwrite is skipped.
  - BUILD_VERSION: "v4.9.4-rehydrate-verification"

Frontend (/frontend/src/app/page.tsx)
  - Next.js + Tailwind + KaTeX + Framer Motion
  - Geist Sans base, DM Serif Display for wordmark + slogan,
    JetBrains Mono for proof values
  - Zinc monochrome color system (no blue except badges)
  - Layout structure: [left panel 240px fixed] [main content with ml-60]
  - No top header. Left panel is the sole navigation surface (fixed left-0
    top-0 h-screen w-60 z-30, bg-zinc-950, border-r white/[0.08]):
    Ergo. logo at top (DM Serif Display 22px, calls handleReset()), Home
    button, SESSIONS section (sign-in CTA, no-op pre-Phase 5), then Profile /
    Settings / Help anchored at bottom (mt-auto). Profile click = same no-op
    as Sign in. Main canvas extends from viewport top (pt-8 only).
  - handleReset(): clears artifact, question, ghostQuestion, all panels,
    mathKeyboardOpen, graphOpen. Called by panel logo and panel Home.
  - Animated input (idle centered in content area → active bottom, 380ms ease-out)
    left: calc(50%+120px), transform: translateX(-50%). Width: 700px idle,
    calc(100%-240px) active — fills content area width exactly.
  - Dot pattern background: left edge pinned at 240px, fades on solve.
  - Slogan: centered in content area via left: calc(50%+120px)
    transform: translateX(-50%) translateY(-50%). Fades on solve.
  - Interactive mode bookmark tab (state persists across solves, UI only)
    z-index 22/25 to ensure full hitbox above mode tabs
  - History: placeholder removed entirely
  - Right rail: removed entirely — no vestigial code
  - Study mode: removed
  - Ghost text: submitted question persists as placeholder after solve;
    cleared when user types (ghostQuestion state)
  - Input locked during loading: textarea + tabs + bookmark disabled={loading}
  - Textarea placeholder: ghostQuestion (priority) || rotating examples
  - MATH_EXAMPLES (5) + PHYSICS_EXAMPLES (4): full problem strings, rotate
    as placeholder at 2500ms interval
  - Action cluster: opacity-0 by default, group-hover:opacity-100 on Final Answer
    card (200ms transition). Stays opacity-100 when showProofDetails is true.
    [Superseded by Polish 01 below — action cluster no longer ghosts, always
    opacity-100.] Advanced verification button: disabled={advancedVerifFired
    || advancedVerifLoading} (superseded — was disabled={!!advancedVerifResult}
    prior to the fired/loading state introduced alongside auto-fire; see
    Pre-Term Bug Pass above for the auto-fire convergence fix and the
    clearWorkspace reset gap it also closed) with text-zinc-700
    cursor-not-allowed pointer-events-none when used.
  - Suggestion chips (Polish 02): never duplicate the always-visible Advanced
    verification toolbar button — backend emits only OPEN_MATH_KEYBOARD
    ("Use the math keyboard"), SHOW_FORMAT_EXAMPLE ("See formatting tips" /
    "Check the problem formatting" depending on reason code), and
    SIMPLIFY_WORDING (unreachable, DOMAIN_AMBIGUITY never returned).
    displayedSuggestions filters out action === 'RUN_ADVANCED_VERIFICATION'
    (defensive; backend no longer emits this but filter prevents any regression).
    Styled distinct from the `checked` badge: rounded-md, leading icon via
    getSuggestionIcon(action), border/hover treatment that reads as an
    action button rather than a status pill.
  - Math keyboard: symbol overlay, insert at cursor, Σ toggle
  - Format hint: mode-aware panel, renders above composer on showFormatHint
  - Advanced verification: auto-fires on first solve (hasSeenAdvancedVerification
    state). taste gate (3/month free), Pro upsell gate (href="#" placeholder).
    advancedVerifResult holds full Artifact. splitKind ('discrepancy' |
    'confirmed' | null), derived from `advancedVerifResult ?? artifact`
    (Brief 08.1 — live result takes precedence, persisted artifact's
    cas/audit verdict is the reload fallback), drives in-box split layout:
      confirmed → emerald header "✓ Confirmed", = symbol, emerald color
      discrepancy → amber header "⚠ Discrepancy Detected", ≠/! symbol
      null → simple one-line note ("External check unavailable...") below answer
    Split renders inside Final Answer box replacing centered BlockMath.
    Static (non-wedge) split path: w-1/2 columns, absolute 1px center divider
    (rgba(255,255,255,0.08)) with circular bg-zinc-900 badge + =/≠/! symbol;
    footnotes ("via deterministic check"/"via CAS") inside each column.
    Bottom border on split container + top border on action cluster both gate
    on splitKind !== null (no longer on shouldGhost/wedgePhase). shouldGhost
    variable removed. Reload and live post-wedge look identical.
    Right column: direct JetBrains Mono rendering (Wolfram returns plaintext
    not valid LaTeX), sourced via (advancedVerifResult ?? artifact)?.cas/audit
    (Brief 08.1) so a reloaded solve's Wolfram result/audit answer+method
    render too. Null fallback: italic "Result unavailable" in zinc-500.
    Column headers centered. user_reason hidden once advancedVerifResult set
    OR splitKind !== null (Brief 08.1 — no doubling with the split on reload).
    Wedge animation: Path A (auto-fire) parks data in pendingAdvancedResult
    ref, runs ~2350ms choreography. Path B (manual) starts animation on click,
    polls for API response at 50ms. artifactRef prevents stale closure in
    triggerReveal. wedgeActive gates JSX branch.
  - Composer: zIndex dynamic via inline style (isActive ? 20 : 10). Removed
    fixed z-50 class. Active at 20 — above solution content, below graph
    popover (z-40) and left panel (z-30).
  - Mode tabs: opacity 0 (fully ghosted) when artifact present; reveals to 1 on
    hover (onMouseEnter/Leave inline style). opacity 0.4 during loading (disabled).
    Fully visible (1) when idle/no artifact.
  - Solution bottom padding: pb-[280px] (was 220px) prevents tab strip overlap.
  - KaTeX scaling: final answer [&_.katex]:text-[1.4em]; section equations
    [&_.katex]:text-[1.1em]; left-aligned, overflow-x-auto wrapper on sections
  - Section titles: label style (13px uppercase tracking zinc-400)
  - Explanation text: 14px leading-7 zinc-300
  - "Why this works": state-aware colors, mt-3, concept panel left-border
  - Graph: graphOpen state (replaces showGraph). "View graph" renders only
    when artifact.graph.graphable === true; hidden otherwise. Graph popover:
    fixed top-20 right-6, w-[500px] h-[400px], z-40, floats over content
    (does not push layout). Header strip: "GRAPH" label + SVG × close button.
    Desmos embed h-[360px], "Open in Desmos ↗" URL-param link bottom-right.
    Framer Motion AnimatePresence: opacity+scale on open/close. 100ms
    setExpression delay preserved. Graph modal (fixed inset-0 backdrop) removed.
  - Artifact type: cas?, audit?, graph? all unchanged.
  - Certainty dot suppressed when badge === "checked".
  - Action cluster physics button: "Cross-method audit".
  - Grain texture: fixed inset-0 z-0 SVG feTurbulence overlay at opacity 0.028.
    Always present under all content. fractalNoise 0.65 baseFrequency, 3 octaves.
  - Grain texture: fixed inset-0 z-0 SVG feTurbulence overlay at opacity 0.028.
  - Logo: pl-3 on wordmark button aligns left edge with Home/nav items.
  - inputFocused state: boolean, wired to textarea onFocus/onBlur. Drives
    absolute amber 1px focus line on left edge of composer container.
  - Slogan underline: h-px w-8 mx-auto mt-3 bg-white/20 below slogan text.
  - Sidebar bottom section: border-t border-white/[0.06] pt-3 on mt-auto
    container. Separate border div removed.
  - Section layout: reordered to title → explanation → equation. Equation
    container: py-2 pl-4 border-l border-white/[0.06].
  - Overview: text-[14px] leading-6 font-medium text-zinc-200.
  - wolframDisplay: computed from (advancedVerifResult ?? artifact)?.cas?.wolfram_result
    (Brief 08.1 — reload fallback); strips prefix up to and including last '='
    for clean RHS display. Applied to both static split and wedge paths via
    KaTeXBoundary.
  - Wedge two-column body: items-center (was items-start).
  - Sidebar: vertical stripe SVG data URI, 1px/12px, rgba(255,255,255,0.03).
    Grain opacity raised to 0.055. Amber focus accent removed entirely.
  - max_tokens: 1200 (both model calls). /solve no longer runs CAS/audit.
  - New POST /verify endpoint: CAS (math) or physics audit independently.
    casLogger moved to /verify. logCasEvent called on every /verify math call.
  - artifact.js: wolfram_query in solution output. Frontend Artifact type updated.
  - doSolve: /solve called without advanced flag. shouldAutoFire fires background
    /verify, merges result into pendingAdvancedResult. runAdvancedVerification
    calls /verify. Both use NEXT_PUBLIC_API_URL env var.
  - wolfram.js: limit kind (podTargets + inferKindFromQuery), implicit diff →
    differentiation kind. toMathjs: infinity normalization (∞ → Infinity).
  - BUILD_VERSION: "v4.1.0-batch"
  - currentCorrelationId state captures correlation_id returned by /solve.
    Threaded into auto-fire /verify call and manual runAdvancedVerification call.
    Cleared by handleReset. Future-use for frontend event logging.
  - Session tab: fixed top-0 z-[26], always in DOM, centered in content area.
    Reads from displayedSessionId (not activeSessionId). handleTabNav() calls
    loadHistoricalSolve() — no duplicate fetch logic. tabMicrocopy
    'started_new_session' auto-dismisses in 4s via useEffect. Sticky answer
    bar shifted to top-9; scrollable content area pt-20.
  - Session tab notch: inner tab frame restyled to an opaque notch —
    motion.div with layout (width eases on content change), h-9,
    rounded-b-lg, border-x border-b border-white/[0.08], bg-zinc-900, no
    top border, flush to viewport top. Empty state "Ergo." in DM Serif
    Display at full opacity (text-white, 14px) — no longer an 8-12% ghost.
    Loaded state session name (Geist Sans zinc-400) crossfades in/out via
    the same AnimatePresence as before. Prev/next arrows are independent
    motion.button siblings outside the notch (each its own AnimatePresence,
    opacity/scale, 150ms), appear at ≥2 solves, disabled at boundaries —
    visibility rule, wiring, and TAB_NAV_SOLVE index math unchanged.
    BUILD_VERSION: "v4.7.1-notch"
  - Image-file handling: shared acquireFile() helper (module-level function)
    used by both the main composer and the batch modal Input stage
    (paste/drop/input). Endpoints remain distinct (/extract-problem vs
    /batch/extract); accepted types parameterized per surface via
    COMPOSER_ACCEPTED_TYPES and BATCH_ACCEPTED_TYPES constants.
    handleImageFile() no longer performs type validation (moved to acquireFile).
  - Batch modal: centered both axes, max-w-[640px], max-h-[85vh], Review-stage
    list uses flex-1 min-h-0 overflow-y-auto for internal scroll. Header +
    footer pinned via flex-shrink-0.
  - "Batch solve" entry relocated from input composer mode-tabs row to a
    top-level sidebar nav item below Home, gated on BATCH_UI_ENABLED,
    icon-only when collapsed. Stacked-layers SVG icon.
  - batchIsDraggingOver state added for batch drop zone visual feedback.
  - acquireFile: supports prefix entries ending in '/' (e.g. 'image/' matches
    image/png, image/jpeg, image/x-png, etc.). BATCH_ACCEPTED_TYPES uses
    'image/' prefix for the image category; COMPOSER_ACCEPTED_TYPES unchanged
    (exact MIME strings). typeMatches() helper handles both semantics.
  - /batch/extract: switched from base64-in-JSON to multipart/form-data via
    batchUpload multer instance (10MB, accepts images + PDF + DOCX). Frontend
    uses FormData — no base64 encoding. text input appended as form field.
    Backend reads req.file.buffer and req.file.mimetype. Image path does
    buf.toString('base64') server-side for the Claude vision call.
  - BUILD_VERSION: "v4.4.2-batch-image-transport"

Phase 5a — Session Data Model (new)
  - backend/sessionConfig.js: SESSION_CLUSTER_HOURS = 4 (named constant,
    passed as p_cluster_hours to the Postgres function).
  - Database (post-migration): sessions table (id, user_id, anon_session_id,
    name, source, created_at, last_solve_at). solves.session_id renamed to
    anon_session_id; solves.cluster_session_id UUID FK → sessions.id.
    get_or_create_active_session() function: advisory-locked per owner key.
  - supabase.js insertSolve(): accepts anonSessionId param (renamed from
    sessionId). Calls get_or_create_active_session RPC, inserts solve with
    cluster_session_id, calls recomputeSessionName(). Fires
    session.cluster_boundary and session.cross_kind_first_problem events.
  - supabase.js recomputeSessionName(sessionId): queries session source,
    reads dominant problem_kind across session's solves, writes
    "{KindLabel}, {Mon DD}" to sessions.name only when source='auto'.
  - supabase.js kindDisplayLabel(kind): maps problem_kind → display label.
  - /solve response: session_id → cluster_session_id. Both success and error
    paths updated. Shape: { correlation_id, solve_id, cluster_session_id }.
    Also returns created_at (solve row) + session: { name, created_at, is_new }
    after Phase 5a (additive; used by optimistic reconcile).
  - GET /sessions: owner-scoped sessions with nested solves + solve_count.
    Auth: JWT user_id or X-Session-Id anon key.
  - PATCH /sessions/:id/rename: ownership-verified rename, sets source=
    'renamed', fires session.renamed. Validated: non-empty, 200-char cap.
  - /auth/merge-session: now re-owns sessions rows in addition to solves.
    Sets sessions.user_id = auth user, anon_session_id = null.
  - /history/list: UNTOUCHED — response shape preserved, still functional.
    Now dead (frontend switched to GET /sessions). Removal in pre-Phase-6 sweep.
  - getDailyUsage: session_id → anon_session_id column.
  - All logEvent sessionId params in /solve + /batch pass cluster or anon
    id as appropriate.
  - recomputeSessionName(): now returns { name, created_at } (was void).
    Additive — existing callers unaffected.
  - POST /events: new endpoint for frontend-originated events. Calls logEvent
    fire-and-forget. Auth optional (Bearer or X-Session-Id header).
  - BUILD_VERSION: "v4.6.1-polish"

Phase 5a — Sidebar Restructure + Optimistic Insert (new)
  - frontend/src/app/state/sessionReducer.ts: complete reducer module.
    Types: SessionMeta, SolveMeta, PendingSolve, State, Action. (BucketKey removed.)
    Normalized store: sessionsById + solvesById (flat byId maps).
    Two-pointer state: activeSessionId (server-authoritative, new solves only)
    vs displayedSessionId (view-only, loadHistoricalSolve). DISPLAY_SOLVE never
    changes activeSessionId — this invariant is in the reducer.
    State fields: expandedSessions: Record<string, boolean> (session open/close);
    pendingNewSession: boolean (true after START_NEW_SESSION, cleared by
    SOLVE_RECONCILED/ACTIVATE_SESSION/DEACTIVATE_SESSION).
    Actions: TOGGLE_SESSION (opens/closes session); START_NEW_SESSION (deferred
    new-session intent — clears pointers, sets pendingNewSession).
    Selectors: getRecencySections, getSessionSolves, isSessionExpanded.
    Batch slice (panelOpen, job) reserved; tab microcopy reserved; delete
    cases reserved as no-op stubs.
  - page.tsx: useReducer replaces sidebarCollapsed, historyList, historyLoading
    useState vars + adds session navigation pointers. sidebarPeeking stays local.
    renamingSessionId/renameInput are transient UI state (local useState).
  - fetchSessions(): calls GET /sessions, normalizes nested response into
    SessionMeta[] + SolveMeta[] flat arrays, dispatches SESSIONS_FETCH_SUCCESS.
    Called on mount and SIGNED_IN. Not called after solves.
  - doSolve: SOLVE_INITIATED dispatched before await /solve (nonce + preview).
    On success: SOLVE_RECONCILED with solveMeta + session object from response.
    On error: SOLVE_FAILED. Removes pending row on either branch.
  - loadHistoricalSolve: dispatches DISPLAY_SOLVE before network call.
    Fires session.loaded_without_new_solve via POST /events when viewing
    non-active session (cluster_session_id !== activeSessionId).
  - Sidebar: flex flex-col h-screen + sessions region flex-1 min-h-0
    overflow-y-auto. Three-level hierarchy: bucket → session → problem.
    All time buckets expanded by default; sessions default to collapsed —
    user drills in on demand (Polish 01). Bucket/session toggles via reducer.
    Session rows: batch icon for source==='batch'. Pencil rename on hover (Polish 01).
    Session headers: text-[13.5px] font-medium text-zinc-100, equalized for all
    states (collapsed and expanded). Expanded session distinguished by open chevron
    only — no box, no restyle. py-1.5 for all session headers.
    Section labels: px-3 (same as session headers). Label text at 12px aligns with
    session header text. One clean vertical edge across all sidebar top-level elements.
    Sections wrapped in space-y-3 containers — inter-session gap 12px (first child
    excluded so label-to-first ≈ label py-1 bottom only, ≪ inter-session).
    Solve count annotation: text-[10px] font-normal text-zinc-600.
    Solve list: all solves shown (no cap). No solve-list guide line.
    Pending rows: "solving…" pulse. gap-3 py-1.5, dot h-[5px] w-[5px].
    Real solve rows: badge dot (h-[5px] w-[5px]) + raw_input_preview, text-[13px],
    gap-3 py-1.5 (horizontal-primary breathing room), rounded-[5px] inset active
    tint. Active: bg-white/[0.03] text-zinc-200. Hover: bg-white/[0.02].
    Timestamp removed from solve rows.
    Expanded solve list: pl-5 mt-1 — modestly indented right of session header.
    No guide line (indent + leading dot provide the hierarchy cue).
    Sidebar width: 280px (was 240px, +40px). sidebarWidth var drives all dependent
    layout (sticky bar, slogan, main content, dot pattern, composer).
  - All dispatch({ type: 'SET_SIDEBAR_COLLAPSED', value }) replacing
    setSidebarCollapsed direct calls.

Phase 5a — Durable Sessions Step 1: Activation + Validated Attach (new)
  - backend/migrations/002_durable_session_activation.sql: proposed migration
    (Part A, gated — pending founder review/apply to live Supabase). Adds
    p_active_session_id uuid DEFAULT NULL as a 5th parameter to
    get_or_create_active_session(). Inside the existing advisory lock, a new
    branch runs first: if p_active_session_id is non-null and a row in
    sessions matches both the id AND the requesting owner (user_id or
    anon_session_id), last_solve_at is bumped and the function returns with
    via_activation: true. Any miss (null param, not found, or owned by a
    different user/anon key) falls through unchanged to the existing 4-hour
    clustering logic — never errors, never attaches cross-owner.
  - backend/supabase.js insertSolve(): new activeSessionId param, forwarded
    to the RPC as p_active_session_id. Reads via_activation from the RPC
    result; session.cluster_boundary now only fires when
    boundaryCrossed && !viaActivation (a validated manual attach is not a
    clustering boundary event).
  - backend/index.js /solve: reads active_session_id from the request body
    (req.body?.active_session_id || null) and forwards it to insertSolve.
    No additional server-side ownership check here — the Postgres function
    is the sole validation authority. solveOne() (batch path) intentionally
    untouched.
  - frontend sessionReducer.ts: ACTIVATE_SESSION(sessionId) — no-ops if the
    session id is unknown; otherwise sets activeSessionId AND
    displayedSessionId to sessionId, nulls displayedSolveId (empty composer,
    §6b), clears tabMicrocopy. DEACTIVATE_SESSION — clears activeSessionId,
    displayedSessionId, displayedSolveId, and tabMicrocopy.
  - frontend page.tsx: doSolve's /solve body now includes
    active_session_id: sState.activeSessionId. handleReset's local-state
    resets extracted into clearWorkspace() (no dispatch); handleReset =
    clearWorkspace() + dispatch(DEACTIVATE_SESSION); new
    handleActivateSession(sessionId) = clearWorkspace() +
    dispatch(ACTIVATE_SESSION, sessionId).
  - Sidebar session row: new chevron disclosure button (bucket-header
    pattern) dispatches TOGGLE_SESSION for expand/collapse. The session
    name/label click now calls handleActivateSession(session.id). Active
    session row gets bg-white/[0.04] highlight. Per-solve row clicks
    (DISPLAY_SOLVE) unchanged.
  - scripts/verify/durableSessions.test.js: 16 assertions (ACTIVATE_SESSION
    sets pointers + nulls displayed solve + no-ops on unknown id;
    DEACTIVATE_SESSION clears all four fields; DISPLAY_SOLVE and
    SOLVE_RECONCILED regressions on the activeSessionId invariant). Wired
    into scripts/verify/run.js (41/41 pass).
  - BUILD_VERSION: "v4.8.0-durable-sessions"

Phase 5a — Reopened Session Names (Brief 6.1, new)
  - sessions.source gains a fourth value: 'reopened' (alongside
    'auto' | 'renamed' | 'batch'). Distinct from 'renamed' so analytics can
    tell auto/renamed/reopened/batch apart.
  - backend/supabase.js recomputeSessionName(sessionId, viaActivation = false):
    new second param (default false, existing callers unaffected). If
    viaActivation && session.source === 'auto', flips source to 'reopened'
    via UPDATE ... WHERE id=... AND source='auto' (double-guard mirrors the
    rename double-guard), then returns the current name + created_at without
    recomputing — the flip happens before the existing
    `if (session.source !== 'auto') return unchanged` guard, so that guard
    now naturally also covers 'reopened' sessions on all future appends.
    Normal (non-activation) appends to 'auto' sessions still recompute/rename
    exactly as before.
  - backend/supabase.js insertSolve(): passes viaActivation (from
    rpcData.via_activation) into recomputeSessionName(clusterSessionId, viaActivation).
  - frontend/src/app/state/sessionReducer.ts: SessionMeta.source type widened
    to 'auto' | 'renamed' | 'batch' | 'reopened'. No reducer case changes —
    SOLVE_RECONCILED still creates new sessions as 'auto'; SESSION_RENAMED
    still sets 'renamed'. 'reopened' arrives only via GET /sessions /
    SOLVE_RECONCILED session payloads from the backend.
  - scripts/verify/reopenedNames.test.js: 10 assertions mirroring
    recomputeSessionName's branching — via_activation append to 'auto' flips
    to 'reopened' with name frozen even if dominant kind shifted; normal
    append to 'auto' still recomputes (regression); appends to 'renamed' and
    already-'reopened' sessions leave source+name unchanged. Wired into
    scripts/verify/run.js (51/51 pass). tsc --noEmit clean.
  - BUILD_VERSION: "v4.8.1-reopened-names"

Phase 5a — Recency Sidebar + Access Tracking (new)
  - backend/migrations/003_session_last_accessed.sql: APPLIED AND VERIFIED.
    Adds sessions.last_accessed_at timestamptz NOT NULL DEFAULT now(),
    backfills from last_solve_at, and revises get_or_create_active_session
    so both attach branches and the insert path set last_accessed_at = p_now.
    Post-apply verification confirmed: information_schema.columns shows
    last_accessed_at on public.sessions; one 5-arg function row confirmed
    (this was the live signature prior to migration 005).
  - backend/migrations/005_force_new_session.sql: APPLIED AND VERIFIED.
    Adds p_force_new boolean DEFAULT false as 6th param to
    get_or_create_active_session. When true: activation branch guarded by
    `and not p_force_new`; in-window clustering query skipped → always inserts
    a fresh 'auto' session. When false: behavior identical to v4.9.x.
    Post-apply: stale 5-arg overload dropped, schema cache reloaded.
    pg_get_function_identity_arguments confirms exactly one row:
    "p_user_id uuid, p_anon_session_id text, p_now timestamp with time zone,
    p_cluster_hours numeric, p_active_session_id uuid, p_force_new boolean"
  - backend/index.js GET /sessions: select clause includes last_accessed_at;
    result ordered by last_accessed_at descending (was last_solve_at); each
    returned session object includes last_accessed_at.
  - backend/index.js: new POST /sessions/:id/access. Auth + ownership check
    mirrors PATCH /sessions/:id/rename exactly (JWT user_id OR X-Session-Id
    anon key; 404 if session not found, 403 on owner mismatch — no write/log
    on failure). On success: UPDATE sessions SET last_accessed_at = now()
    WHERE id = :id, fires logEvent({ kind: 'session.reopened', ... }), returns
    { ok: true, last_accessed_at }. Distinct from POST /events (a
    fire-and-forget log sink that must never mutate domain tables) — this
    endpoint owns the domain write, the event log rides alongside it.
  - backend/eventKinds.js: session.reopened registered under the Session
    group — "User deliberately reopened (activated) a session via POST
    /sessions/:id/access. Bumps last_accessed_at — the recency-sidebar
    engagement signal."
  - frontend/src/app/state/sessionReducer.ts:
      SessionMeta gains last_accessed_at: string.
      New exported constant RECENT_SECTION_COUNT = 5.
      New action SESSION_ACCESSED { sessionId; at } — optimistically bumps
      a session's last_accessed_at (sidebar reorders instantly, ahead of the
      POST /sessions/:id/access round-trip).
      SOLVE_RECONCILED sets last_accessed_at = solve.created_at in both the
      is_new (new session) branch and the existing-session update branch — a
      solve is also an access.
      REMOVED entirely: BucketKey type, expandedBuckets (State + initialState),
      TOGGLE_BUCKET action + reducer case, getSessionBucket, getBucketedSessions.
      New selector getRecencySections(state, recentCount = RECENT_SECTION_COUNT)
      -> { recent: SessionMeta[], earlier: SessionMeta[] }, both sorted by
      last_accessed_at descending; first recentCount sessions go to recent,
      the rest to earlier.
  - frontend/src/app/page.tsx:
      fetchSessions maps last_accessed_at from GET /sessions into SessionMeta.
      handleActivateSession (deliberate session-open only — never
      handleTabNav/arrow paging): after dispatching ACTIVATE_SESSION, also
      dispatches SESSION_ACCESSED with the current timestamp (optimistic
      reorder) and fires axios.post(`${API_URL}/sessions/${sessionId}/access`,
      {}, { headers }) fire-and-forget (.catch(() => {})), mirroring the
      existing session.loaded_without_new_solve POST /events pattern.
      Sidebar bucket loop (Today/Yesterday/This week/Older, BUCKET_LABELS,
      TOGGLE_BUCKET) replaced with two sections from getRecencySections:
      "Recent" (always shown when any sessions exist) and "Earlier" (only
      when non-empty), separated by a faint divider. Session row JSX
      (chevron + TOGGLE_SESSION, active highlight, rename affordance, nested
      pending/solve rows) extracted unchanged into a renderSessionRow(session)
      helper shared by both sections — only the grouping wrapper changed.
      Sessions sorted within each section by last_accessed_at descending.
  - scripts/verify/recencySidebar.test.js: 12 assertions — getRecencySections
    7-session split (5 recent + 2 earlier, both descending), empty/short
    cases (0 sessions, 3 sessions), SOLVE_RECONCILED setting last_accessed_at
    on both new-session and existing-session branches. Wired into
    scripts/verify/run.js (63/63 pass). tsc --noEmit clean (no BucketKey/
    expandedBuckets/TOGGLE_BUCKET/getBucketedSessions references remain).
  - BUILD_VERSION: "v4.9.0-recency-sidebar"

Phase 5a — Brief 07.1: loadHistoricalSolve deactivation fix (new)
  - Bug: loadHistoricalSolve dispatched DISPLAY_SOLVE then called handleReset(),
    which (post durable-sessions) also dispatches DEACTIVATE_SESSION — nulling
    displayedSessionId/displayedSolveId/activeSessionId immediately after
    DISPLAY_SOLVE set them. Symptoms: notch reverted to the Ergo. watermark on
    every sidebar solve click, and tab arrows no-op'd (handleTabNav's
    displayedSessionId/displayedSolveId guard always failed).
  - Fix: loadHistoricalSolve now calls clearWorkspace() instead of handleReset()
    after the /history/get/:id response — clears artifact/composer/panels/wedge
    state without touching session pointers, so DISPLAY_SOLVE's pointers survive.
    handleReset() itself is UNCHANGED — Home still deactivates via
    clearWorkspace() + DEACTIVATE_SESSION.
  - scripts/verify/durableSessions.test.js: new criterion 6 — DISPLAY_SOLVE
    followed by a clear that does NOT dispatch DEACTIVATE_SESSION leaves
    displayedSessionId/displayedSolveId intact (activeSessionId still
    untouched, view-only). Wired into the existing suite (now 19/19 for this
    file; 66/66 overall).
  - BUILD_VERSION: "v4.9.1-loadsolve-fix"

Phase 5a — Brief 07.2: arrow entry from clean state + activation auto-expand (new)
  - Confirmed the live arrow-nav path: handleTabNav (page.tsx) is what arrow
    onClick handlers call, and it calls loadHistoricalSolve directly with its
    own index math. The reducer's TAB_NAV_SOLVE case is NEVER dispatched
    anywhere in the app — it exists only as a pinned reference mirror tested
    by scripts/verify/sessionTab.test.js (whose own header comment requires
    keeping it in sync). Rather than fork a third nav implementation, the real
    fix went into handleTabNav (the live path), and TAB_NAV_SOLVE +
    sessionTab.test.js's applyTabNavSolve mirror were updated in lockstep and
    annotated with a NOTE explaining the dead-but-pinned relationship.
  - Change 1 (entry from clean composer): handleTabNav now checks
    displayedSolveId first. If null (clean composer, just activated) and
    displayedSessionId is set: getSessionSolves(...)[0] (most recent, index 0
    of the newest-first list) is loaded via loadHistoricalSolve — same call as
    a sidebar solve click, so it correctly uses clearWorkspace (post-07.1) and
    does not deactivate. Either arrow (prev or next) enters at most-recent;
    there is no "older/newer than nothing" from a positionless state. Empty
    session (no solves) is a no-op. Once a solve is displayed, normal relative
    cycling resumes unchanged (prev=i+1 older, next=i-1 newer, no-op at
    boundaries). TAB_NAV_SOLVE reducer case mirrors this exactly.
  - Change 2 (activation auto-expands sidebar): ACTIVATE_SESSION reducer case
    now also sets expandedSessions: { ...state.expandedSessions,
    [sessionId]: true } — the activated session expands to show its solves.
    All other sessions' expandedSessions entries are spread through untouched
    (never collapses or otherwise alters another session's explicit state).
  - Decision sheet §6b refinement: activation still lands on the empty
    composer and does NOT auto-load a solve (§6b's core rule stands). This
    brief adds an arrow-driven entry path INTO the session's solves from that
    empty state — pressing either arrow from a clean-but-active session loads
    its most-recent solve, after which normal cycling applies. "No auto-load
    on activation" and "arrows can enter from the empty state" are not in
    tension: activation itself never loads a solve; only a subsequent arrow
    press does.
  - scripts/verify/sessionTab.test.js: new criterion 4 — TAB_NAV_SOLVE entry
    from displayedSolveId === null loads getSessionSolves(...)[0] for both
    'prev' and 'next'; empty session no-ops (same state reference); regression
    confirms relative-cycle behavior is unchanged when displayedSolveId is set
    (now 19/19 for this file).
  - scripts/verify/durableSessions.test.js: new criterion 7 — ACTIVATE_SESSION
    sets expandedSessions[sessionId] = true for the activated session while
    leaving other sessions' entries (including ones absent from the map)
    untouched (now 23/23 for this file). Suite total: 75/75. tsc --noEmit clean.
  - BUILD_VERSION: "v4.9.2-arrow-entry"

✅ Phase 5a — Brief 08: Persist Advanced Verification State ✅ COMPLETE
  - Root cause fixed: Tier 3 (CAS/audit) badge upgrades were merged into the
    artifact client-side only — never written back to the solves row, so
    refresh/reload showed the stale solve-time badge from /history/get.
  - backend/artifact.js: new export applyAdvancedVerification(artifact,
    { casResult, auditResult }) — extracts the badge/certainty/reason_code/
    method/user_reason override block previously inline in buildProblemArtifact
    into a standalone function that operates on an already-built artifact.
    Used by /verify to construct the authoritative merged artifact.
  - backend/supabase.js: persistVerificationResult({ solveId, userId,
    anonSessionId, artifact, verifiedVia, buildVersion }) replaces the unused
    updateSolveVerification(). Fetches the solve row for an ownership check
    (same user_id/anon_session_id pattern as /sessions/:id/access), then
    updates artifact, badge, verified_via, last_revalidated_at,
    last_revalidated_build_version. Returns { persisted: true } or
    { persisted: false, reason: 'not_found'|'owner_mismatch'|'update_error' } —
    never throws.
  - backend/index.js /verify: reads solve_id, trigger ('auto'|'user'), artifact,
    and owner identity (Authorization Bearer JWT or X-Session-Id) from the
    request. Computes verifiedVia = trigger === 'auto' ? 'auto_cas' : 'user_cas'.
    Both the math/CAS and physics/audit branches (including their early-return
    skip paths) build mergedArtifact = applyAdvancedVerification(artifact,
    { casResult }|{ auditResult }), fire-and-forget persist it via
    persistVerificationResult when solveId + an identity are present, and return
    { cas/audit: ..., artifact: mergedArtifact }. Persistence is owner-gated but
    the verdict/merged artifact is always returned (200) — only the write is
    skipped on owner mismatch (logs verify.persist_skipped) or missing solve_id.
  - frontend/src/app/page.tsx: both /verify call sites (doSolve's auto-fire and
    runAdvancedVerification's manual trigger) now send solve_id (res.data.solve_id
    for auto-fire; sState.displayedSolveId for manual), trigger ('auto'|'user'),
    artifact (the current artifact), and the same X-Session-Id/Authorization
    headers /solve already sends. mergedArtifact is sourced from
    verifyRes.data.artifact (server is authoritative); the old client-side
    badge-override object literal is kept only as a fallback if artifact is null.
  - backend/eventKinds.js: registered verify.persist_skipped — "Advanced
    verification result not persisted — solve_id owner mismatch or row not found".
  - backend/migrations/004_verified_via.sql: ALTER TABLE public.solves ADD COLUMN
    IF NOT EXISTS verified_via text DEFAULT NULL (additive, nullable, no backfill).
    Values: 'user_cas' | 'auto_cas' | 'auto_tier1' (reserved) | null.
  - scripts/verify/persistVerification.test.js: 30 assertions — math CAS
    confirmed/discrepancy/unavailable merges, physics audit consistent/
    inconsistent merges, null-artifact/no-result passthrough, and the
    persistVerificationResult ownership gate (persisted / owner_mismatch /
    not_found), mirrored in-memory. Wired into scripts/verify/run.js (105/105
    pass). tsc --noEmit clean.
  - Primary repro: solve → first-solve CAS auto-fire upgrades badge to
    "Verified" → refresh page → /history/get returns the persisted "verified"
    badge and artifact, no regression to "checked".
  - BUILD_VERSION: "v4.9.3-persist-verification"

✅ Phase 5a — Brief 08.1: Rehydrate Verified State on Reload ✅ COMPLETE
  - Root cause: display derived from transient live-solve state
    (advancedVerifResult, wedgePhase), which is always null/idle on reload —
    even though Brief 08 already persisted a fully-merged artifact
    (verification.badge/cas/audit all correct) to the solve row.
    applyAdvancedVerification was confirmed (by reading artifact.js) to
    already write the upgraded badge/certainty/reason_code/method/user_reason
    AND cas/audit/cost_meta onto the merged artifact — no change needed there.
  - backend/index.js /history/get/:id: canRevalidate gains `&& !data.verified_via`.
    Once Tier 3 has spoken for a solve (verified_via set), lazy Tier 1
    revalidation never re-runs verifyMathAnswer or touches artifact/badge —
    only the isStale last_revalidated_at/build_version stamping still applies.
    Without this, this brief's own BUILD_VERSION bump would make every
    previously-verified solve "stale" on next load and Tier 1 would clobber
    the persisted verified badge back to checked.
  - frontend/src/app/page.tsx splitKind: rewritten to
    `const source = advancedVerifResult ?? artifact ?? null` — live result
    (just-ran wedge) takes precedence; on reload (advancedVerifResult null),
    falls back to artifact.cas.verdict (math) / artifact.audit.verdict
    (physics) to render the same confirmed/discrepancy split from the
    persisted artifact.
  - wolframDisplay: `(advancedVerifResult ?? artifact)?.cas?.wolfram_result`
    (was advancedVerifResult-only) — right-column Wolfram result rehydrates
    on reload.
  - Static split's physics right column: audit_answer/method read via the
    same `(advancedVerifResult ?? artifact)?.audit?.*` fallback, so a
    reloaded physics discrepancy/confirmed split shows the audited answer
    and method.
  - user_reason visibility: added `splitKind === null` to the condition —
    the standalone one-line reason no longer doubles up with the split's
    own confirmed/discrepancy text on reload (it was already suppressed
    live via !advancedVerifResult).
  - scripts/verify/rehydrateVerification.test.js: 8 assertions mirroring the
    splitKind IIFE — reload-from-artifact (confirmed/discrepancy, math +
    physics), live-state precedence over a stale persisted artifact, no-verdict
    -> null (checked-with-no-CAS regression), and advancedVerifLoading
    short-circuit. Wired into scripts/verify/run.js (113/113 pass).
    tsc --noEmit clean.
  - Primary repro: solve -> auto-fire confirms -> split renders, badge
    verified -> reload -> split STILL renders (two-column, Wolfram result in
    right column), badge STILL verified, no duplicated user_reason line.
  - BUILD_VERSION: "v4.9.4-rehydrate-verification"

✅ Phase 5a — Brief 08.2: Visual Polish ✅ COMPLETE
  - FIX 1 (split framing on reload): shouldGhost variable removed entirely.
    Split bottom border (border-b border-white/[0.06] pb-3) and action cluster
    top border (border-t border-white/[0.06] pt-3) both gate on
    splitKind !== null — no longer on wedgePhase==='done'. Static split path
    (non-wedge branch) restructured to match wedge's post-animation layout:
    w-1/2 columns with labels, KaTeX content, and footnotes ("via deterministic
    check"/"via CAS") all inside each column; absolute 1px center divider
    (rgba(255,255,255,0.08)) with circular bg-zinc-900 badge containing the
    =/≠/! symbol, colored by splitKind. Old w-10 shrink-0 symbol column and
    separate footnote row below the split removed. Reload and live post-wedge
    now look identical.
  - FIX 2 (suggestion filter): displayedSuggestions filters out any suggestion
    with action === 'RUN_ADVANCED_VERIFICATION' — toolbar button is the sole
    entry point for advanced verification. Backend already never emits this
    action; filter is defensive/future-proof. Chip styling confirmed consistent
    (rounded-md, border, subtle bg) — no change needed.
  - FIX 3 (sidebar hierarchy): session header rows gain mt-3.5 spacing between
    groups (applied unconditionally, collapsed sessions get same gap). Session
    names promoted to text-[14px] font-medium text-zinc-50 (parent dominates
    the glance). Solve count annotation dimmed to text-[10px] font-normal
    text-zinc-600. Expanded solve list wrapped in ml-[11px] border-l
    border-white/[0.10] pl-3 guide-line container — solves hang off the line,
    reading as nested within the session rather than continuing a flat list.
    Per-solve timestamp (relativeTime) dropped from row; dot + preview text
    remain. relativeTime function removed (no other callers).
    Solve row text changed from text-zinc-300 to text-zinc-400 (children
    stay subordinate to session headers).
  - BUILD_VERSION: "v4.9.5-visual-polish"

✅ Phase 5a — Brief 08.3: Visual Polish 2 ✅ COMPLETE
  - FIX 1 (duplicate badge on reload): badge pill condition changed from
    `(!wedgeActive || (wedgePhase === 'done' && splitKind === null))` to
    `splitKind === null && (!wedgeActive || wedgePhase === 'done')`. Badge now
    unconditionally suppressed when splitKind !== null (the split header strip
    is the verification readout; pill never doubles up, including on reload
    where wedgePhase is always 'idle').
  - FIX 2 (mode tabs fully ghost in solved state): opacity when artifact
    present changed from 0.4 → 0; onMouseLeave restores to 0 (not 0.4) when
    solved. Hover reveal (onMouseEnter → opacity 1) unchanged. Loading dim
    (0.4) unchanged. Idle (no artifact) remains fully visible (opacity 1).
  - FIX 3 (section label alignment): "Recent"/"Earlier" section labels changed
    from px-3 to pl-7 pr-3 so their text left edge aligns with session-name
    text (which starts after px-3 container + chevron ~17px ≈ 29px total).
  - FIX 4 (sidebar density, gap, highlight):
    (a) Removed mt-3.5 from session header row; sessions in each section now
        wrapped in a space-y-3 container (Tailwind > * + * margin — skips first
        child) so inter-session gap (12px) is larger than label-to-first gap
        (label py-1 bottom ~4px only). Label-to-first << inter-session. ✓
    (b) Right expansion contained — solve rows already use pr-3 matching
        session header right padding; w-full + truncate on text prevent overflow.
    (c) Solve rows tightened: py-1.5 → py-1. Session headers kept at py-1.5
        (larger target, clear parent/child size difference).
    (d) Timestamp already removed in Brief 08.2.
    (e) Active-solve highlight lightened: was bg-white/[0.05] (heavy block),
        now bg-white/[0.03] text-zinc-200 (subtle tint + brighter text marks
        position without dominating). Non-active hover: bg-white/[0.03] →
        hover:bg-white/[0.02]. Text color now on button element (inherited),
        removed from <p> child directly.
  - BUILD_VERSION: "v4.9.6-visual-polish-2"

✅ Phase 5a — Brief 08.4: Sidebar Containment ✅ COMPLETE
  - FIX 1 (container box for expanded sessions): when isSessionOpen, outer div
    gets inline style: background rgba(255,255,255,0.025), border 0.5px solid
    rgba(255,255,255,0.07), borderRadius 9px, margin 0 12px, padding 6px. Only
    expanded sessions are boxed; collapsed sessions remain plain full-width rows.
    The box provides visual containment — header + solves read as one unit.
  - FIX 2 (all left edges unified): "Recent"/"Earlier" section labels reverted
    from pl-7 pr-3 (4.9.6 regression) to px-3 — same 12px left as "Sessions"
    label and all other sidebar labels. Expanded container box left edge at 12px
    (margin: 0 12px) aligns with label text. Single clean vertical edge across
    all top-level sidebar elements.
  - FIX 3 (solve cap at 5 with + N more expander): new SOLVE_CAP = 5 constant.
    Each session computes visibleSolves (capped or full) and hiddenCount. When
    session has >5 solves and not expanded: "+" N more" button dispatches
    TOGGLE_SOLVES_EXPANDED. When expanded and >5: "Show less" recaps. A session
    with ≤5 solves shows no expander. Backed by new reducer state:
    solvesExpanded: Record<string, boolean> (absent = capped). New action
    TOGGLE_SOLVES_EXPANDED { sessionId } toggles membership. TOGGLE_SESSION to
    closed deletes the sessionId from solvesExpanded (reset on collapse so every
    fresh open starts capped). Distinct from expandedSessions — two concepts,
    two flags.
  - FIX 4 (equalized header weight): session name span changed from
    text-[14px] font-medium text-zinc-50 to text-[13.5px] font-medium text-zinc-100
    for ALL sessions (collapsed and expanded). Expanded session distinguished by
    its container box + open chevron rotation, not by different text weight.
  - FIX 5 (active-solve inset rounded tint): added rounded-[5px] to solve button
    className. Active tint bg-white/[0.03] now rendered as inset rounded block,
    not a full-bleed bar. Sits inside the container's padding.
  - sessionReducer.ts: solvesExpanded: Record<string, boolean> added to State
    type and initialState ({}). TOGGLE_SOLVES_EXPANDED added to Action union and
    reducer. TOGGLE_SESSION case now clears solvesExpanded[sessionId] on collapse.
  - tsc --noEmit clean. 113/113 verify suite pass.
  - BUILD_VERSION: "v4.9.7-sidebar-containment"

✅ Phase 5a — Brief 08.5: Sidebar Final ✅ COMPLETE
  - FIX 1 (container box removed): expanded sessions are plain static headers —
    same appearance open or closed. No background/border/border-radius wrapper.
    Expanding reveals the solve list beneath; header does not restyle or get boxed.
    containerStyle, headerClasses computed vars both removed.
  - FIX 2 (solve cap removed): all solves shown under an expanded session.
    solvesExpanded field, TOGGLE_SOLVES_EXPANDED action, cap/slice logic, and
    + N more / Show less expander all deleted. TOGGLE_SESSION reverted to clean
    form (no solvesExpanded reset). tsc --noEmit clean.
  - FIX 3 (horizontal-primary breathing room): dot-to-text gap changed from
    gap-2 to gap-3 (~12px) — the main fix. Vertical row padding: py-1.5 (was
    py-1). Status dot: h-[5px] w-[5px] (was 6px). Pending rows get same
    gap-3 py-1.5 treatment.
  - FIX 4 (modest rightward indent, no guide line): solve container changed
    from ml-[11px] border-l border-white/[0.10] pl-3 to plain pl-5. No guide
    line — indent + leading dot provide the hierarchy signal.
  - FIX 5 (sidebar widened): sidebarWidth 240 → 280 (+40px). aside class
    w-60 → w-[280px]. All dependent layout (sticky bar left, slogan, main
    content marginLeft, dot pattern, composer left/width) driven by sidebarWidth
    var — no other changes needed.
  - Retained from 4.9.7: aligned left edges (px-3 on labels, session headers),
    unified header weight (text-[13.5px] font-medium text-zinc-100), subtle inset
    active highlight (bg-white/[0.03] rounded-[5px]), no per-row timestamp.
  - 113/113 verify suite pass. tsc --noEmit clean.
  - BUILD_VERSION: "v4.9.8-sidebar-final"

✅ Phase 5a — Brief 09: New Session (deferred-creation + force-new) ✅ COMPLETE
  - Migration (GATED): backend/migrations/005_force_new_session.sql adds
    p_force_new boolean DEFAULT false to get_or_create_active_session (6th param).
    When true: activation branch guarded by `and not p_force_new`; in-window
    clustering query skipped entirely → always inserts a fresh 'auto' session.
    When false: behavior identical to v4.9.x. last_accessed_at bumped everywhere
    last_solve_at is (carried from v4.9.0). Stale 5-arg overload must be dropped
    after apply; schema cache reloaded via NOTIFY pgrst, 'reload schema'.
  - Backend supabase.js insertSolve(): forceNew param (default false), forwarded
    as p_force_new to the RPC.
  - Backend index.js /solve: reads force_new from req.body, passes as forceNew
    to insertSolve. No other server-side logic — DB function is the authority.
  - Reducer (sessionReducer.ts): pendingNewSession: boolean added to State +
    initialState (false). START_NEW_SESSION action: clears active/displayed
    pointers + tabMicrocopy, sets pendingNewSession = true. SOLVE_RECONCILED,
    ACTIVATE_SESSION, DEACTIVATE_SESSION all clear pendingNewSession = false.
  - Frontend page.tsx: handleNewSession() = clearWorkspace() + dispatch
    START_NEW_SESSION. "New session" affordance is a quiet label-scale row
    (text-[11px] text-zinc-600 hover:text-zinc-300, px-3 py-1, small + SVG)
    inside the sessions scrollable region, directly below the "Sessions" label
    and above "RECENT" / the first session row. Only visible when sidebarOpen.
    doSolve /solve body includes force_new: sState.pendingNewSession || false.
    Textarea placeholder: "Ask a question to start a new session." when
    pendingNewSession is true (priority: ghostQuestion > pendingNewSession >
    rotating examples).
  - scripts/verify/newSession.test.js: 18 assertions — START_NEW_SESSION sets
    pendingNewSession+clears pointers; SOLVE_RECONCILED/ACTIVATE_SESSION/
    DEACTIVATE_SESSION each clear pendingNewSession; re-trigger and non-pending
    regressions. Wired into run.js (131/131 pass). tsc --noEmit clean.
  - BUILD_VERSION: "v4.10.1-newsession-placement"
    (v4.10.0 bumped to v4.10.1 to reflect placement move: "New session" button
    relocated from the nav region to the session list, above "RECENT".)
  - Migration 005 APPLIED AND VERIFIED: stale 5-arg overload dropped, schema
    cache reloaded, pg_proc confirms exactly one 6-arg row with p_force_new.

Phase 5 — Batch Solve (new)
  - backend: solveOne(rawInput, mode) standalone async function — full solve
    path (prompts, model call, JSON parse, verification, artifact build).
    Shared by /solve (which keeps its own inline copy) and /batch/solve.
  - pdf-parse + mammoth installed for PDF/DOCX text extraction.
  - /batch/extract: accepts text or document (PDF/DOCX/image), returns
    { problems: string[], truncated: boolean }. Claude splits text into
    individual problem strings. Image path reuses vision model.
  - /batch/solve: SSE endpoint. Auth+quota validated at entry. Processes in
    chunks of 3. Streams problem_started / problem_completed / problem_failed /
    batch_completed events. Each problem logged individually to solves table.
    req.on('close') cancels remaining work on disconnect.
  - Quota: getDailyUsage() counts solves rows in last 24h. Rejects batch if
    remaining < problems.length. PRO_BATCH_CAP=50 (FREE_BATCH_CAP removed).
  - Batch is Pro-only: isBatchAllowed() returns 403 unless BATCH_DEV_ALLOW=true.
  - frontend: BatchProblem, BatchSummary, BatchModalStage types; BATCH_UI_ENABLED
    constant (NEXT_PUBLIC_SHOW_BATCH_UI==='true'); batchStage, batchProblems,
    batchSummary and related state. All batch UI wrapped in BATCH_UI_ENABLED gate.
  - 3-stage batch modal (input → review → triggers processing + closes).
  - Sidebar batch indicator: processing (pulsing amber dot + "N/M done") or
    complete (colored dot + summary counts). Click opens result view.
  - Batch result view: full-screen overlay left of sidebar. Summary header
    with color-coded counts. Per-problem cards (badge + user_reason visible;
    final answer hidden). Click card to expand inline (full artifact rendered
    including BlockMath). Discrepancy-first: auto-expand first discrepant problem.
    NOTE: This result view is superseded by Phase 5a — see Phase 5a
    batch result panel spec. Full-screen overlay is deleted in Phase 5a.
  - beforeunload warning while batchStage === 'processing'.
  - "Batch solve" text link between Physics tab and mode tabs row.
    NOTE: Moved to sidebar nav in Phase 5a Quick Wins. No longer in mode-tabs row.

Phase 4 — History + Library + Auth (new)
  - backend/supabase.js: Supabase service_role client. insertSolve(),
    updateSolveVerification(), getUserFromToken() exported. Fire-and-forget
    pattern used everywhere.
  - /solve: fire-and-forget insertSolve() after res.json. Reads
    Authorization header (user_id) and X-Session-Id (anonymous) from
    request. DB failure never blocks user response.
  - /history/list (GET): requires auth JWT. Returns last 100 solves for
    user: id, created_at, raw_input (80-char truncated), mode, badge,
    problem_kind. Full artifact not returned here.
  - /history/get/:id (GET): requires auth JWT. 404 if not user-owned. Runs
    lazy Tier 1 revalidation if build_version is stale and mode=math and
    normalized_payload.type is not null/unknown. Maps new verification
    status → badge. Updates row async (fire-and-forget). Returns artifact +
    revalidation metadata (badge_changed, last_revalidated_at, version).
    Tier 3 (Wolfram) never runs here.
  - /auth/merge-session (POST): requires auth JWT. Updates solves rows where
    session_id=X and user_id IS NULL and created_at > now()-24h. Sets
    user_id, nulls session_id. Returns { merged: N }.
  - frontend/src/lib/supabase.ts: singleton Supabase anon client.
  - frontend/src/lib/session.ts: getSessionId() / clearSessionId() using
    sessionStorage (never localStorage). Format: anon_${uuid}.
  - page.tsx: supabase + session imported. HistorySolve type, relativeTime()
    utility, API_URL constant added. New state: user, historyList,
    historyLoading, showAuthModal, authEmail, authSent, authLoading,
    revalidationNote. useEffect subscribes to onAuthStateChange: SIGNED_IN
    triggers merge-session + fetchHistory + modal close; SIGNED_OUT clears
    list. loadHistoricalSolve() calls /history/get/:id, hydrates artifact +
    ghostQuestion + mode, sets revalidationNote if badge changed.
    handleSignIn() uses signInWithOtp. handleSignOut() calls signOut.
    doSolve adds X-Session-Id + Authorization headers. Sessions sidebar:
    3-state (signed out / empty / populated with click-to-load list).
    Profile bottom: shows email + sign-out when authed; sign-in modal opener
    when not. Sign-in modal with AnimatePresence. Re-verification note
    renders below user_reason (zinc-500, date + version).

Phase 6a — Production Deployment (new)
  - Backend: Railway, service `ergo-backend`,
    https://ergo-backend-production.up.railway.app. BUILD_VERSION =
    "v5.0.0-production" (backend/index.js). CORS rewritten from open `cors()`
    to an explicit allowlist function: FRONTEND_ORIGIN env var
    (comma-separated) + hardcoded localhost dev origins; unset FRONTEND_ORIGIN
    fails closed. New `/health` route (status/build_version/timestamp).
    POST /events hardened: FRONTEND_EMITTABLE_KINDS allowlist (eventKinds.js)
    checked before anything else (400 if not allowlisted); identity
    (userId/sessionId used for storage + rate-limiting) derived solely from
    the auth JWT / X-Session-Id header — request-body identity fields are
    read into local vars only where structurally necessary and never trusted;
    8KB request-body size cap (413); in-memory fixed-window rate limiter,
    60/identity/min (429), single-instance assumption documented inline.
  - Frontend: Vercel, project `hesham7/ergo-frontend`,
    https://ergo-frontend-mu.vercel.app. next bumped 16.0.3 -> 16.2.10
    (Vercel build-time vulnerability gate rejected 16.0.3; no source changes).
    layout.tsx: metadataBase + openGraph.images (placeholder SVG at
    frontend/public/og-image.svg).
  - Both platforms' env vars are dashboard/CLI-managed only, never committed;
    see Section 9 Phase 6a entry for the full inventory (names only).
  - Production Supabase Auth redirect URL: proposed (see Section 9), not yet
    applied — needs founder action in the Supabase dashboard.

Phase 6b — Stripe + Server-Side Tier Enforcement (new)
  - backend/stripeClient.js, backend/billing.js: new modules — see Section 9
    Phase 6b entry for the full implementation (isPro rule, generic
    per-feature taste meter, auto-fire-once-per-identity, requirePro).
  - backend/migrations/006_billing_profiles.sql,
    007_billing_profiles_grants.sql, 008_events_select_grant.sql: applied
    and verified. billing_profiles is the sole Pro-status source of truth.
  - backend/supabase.js getUserFromToken(): now async, calls
    supabase.auth.getUser(token) — real signature verification, not an
    unverified local decode. All 9 call sites in index.js updated to await it.
  - backend/index.js: POST /billing/webhook (raw body, mounted before
    express.json()), POST /billing/checkout, POST /billing/portal, GET
    /billing/status. requirePro applied to /batch/extract and /batch/solve
    (replacing isBatchAllowed()/BATCH_DEV_ALLOW, both removed). /solve gated
    on daily+monthly quota (before the model call) and returns
    should_auto_fire_verification. /verify gated on the CAS taste meter
    (skipped for Pro and for the one free auto-fire per identity).
  - backend/eventKinds.js: billing.checkout_created, billing.portal_created,
    billing.subscription_synced, billing.webhook_rejected,
    billing.webhook_exception, billing.feature_taste_used,
    billing.quota_daily_reached, billing.quota_monthly_reached registered —
    see Section 17.
  - backend/eventLog.js: writeFallback() now console.error's on every
    Supabase-write failure (previously silent unless the fallback file write
    itself also failed) — see Section 9 Phase 6b entry for why this mattered.
  - BUILD_VERSION: "v5.1.0-stripe"
  - frontend/src/app/page.tsx: BillingStatus type, billingStatus state,
    fetchBillingStatus(). hasSeenAdvancedVerification, advancedVerifUsed,
    ADVANCED_VERIF_FREE_LIMIT, BATCH_UI_ENABLED (env const), and
    isBatchAllowed-equivalent client logic all removed — no client-side
    memory substitutes for any server-authoritative gate. showBatchUI derived
    from billingStatus?.isPro. quotaError state + inline UI for /solve 429s.
    handleUpgradeClick()/handleManageBilling() call POST /billing/checkout /
    POST /billing/portal and redirect; wired to the Pro upsell gate and a new
    sidebar "Upgrade to Pro" / "Manage billing" row.

Pre-Term Bug Pass — Auto-Fire Grey-Out, View Graph, Proof Panel Triage (new)
  - frontend/src/app/page.tsx: doSolve's auto-fire branch
    (should_auto_fire_verification) now sets advancedVerifFired/
    advancedVerifLoading the same way handleAdvancedVerification (manual) does
    — the two paths converge to one button state regardless of trigger.
    clearWorkspace() now also resets both (previously only doSolve's per-new-solve
    reset did, so navigating to a different session/historical solve after an
    auto-fire left the button incorrectly greyed for an unverified artifact).
  - frontend/src/app/page.tsx toDesmosLatex() (new): the actual root cause of
    "View graph loads but renders nothing" — live-confirmed against the real
    Desmos API. setExpression({latex:...}) parses a bare function name like
    "cos(2x)" as implicit multiplication of separate letter-variables
    (isError:true, "Too many variables"), not a function call; sin/cos/tan/
    sec/csc/cot/ln/log/exp/arcsin/arccos/arctan need a backslash, sqrt needs
    \sqrt{x} brace syntax specifically (\sqrt(x) is a different parse error).
    Applied at both the live setExpression() call and the "Open in Desmos ↗"
    link (same bug, was unconverted there too).
  - backend/artifact.js: graphable guard narrowed to genuine unresolved-derivative
    notation (dy/dx, d/dx, d/dy, y') — no longer also rejects legitimate implicit
    curves (x^2+y^2=25). New guard: normalized.kind === 'system' forces
    graphable false unconditionally (schema carries one expression string,
    can't represent a system's multi-curve/point answer). Real fix, but NOT
    the cause of the reported "renders nothing" bug — see toDesmosLatex()
    above for that.
  - frontend/src/app/page.tsx Desmos lifecycle effect: inner setExpression
    setTimeout is now tracked and cleared in cleanup, and checks
    calculatorRef.current === instance before firing — closes a stale-instance
    race where a fast close→reopen or artifact switch could stamp a leftover
    expression onto a newer calculator instance.
  - frontend/src/app/page.tsx getVerificationDetails() (Proof details panel):
    now also reads artifact.cas/artifact.audit (CAS verdict, expression
    checked, Wolfram result, audit verdict/answer/method/confidence) when
    used is true — this, not formatting, was the actual root cause of the
    "nearly empty after CAS" bug (live-confirmed: applyAdvancedVerification
    never touches verification.meta, so the panel had nothing math.js-shaped
    to show once CAS ran, even though artifact.cas held real data the whole
    time). Call site changed to
    getVerificationDetails(advancedVerifResult ?? artifact) — live-result-first
    precedence, matching splitKind/wolframDisplay elsewhere on the page.
  - frontend/src/app/page.tsx formatValue()/formatMethodLabel() (Proof details
    panel): flat objects render as "k = v" pairs instead of raw JSON; value
    container gained break-words; formatMethodLabel guards non-string input.
    See PROOF_PANEL_NOTES.md (repo root, updated) for the design-pass input
    this triage produced.
  - Graphable calibration (limits/integrals rarely graph): investigated,
    NOT changed. Root cause is the math system prompt's own scoping
    ("graphable ONLY if the RESULT is an explicit function") — a limit's or
    definite integral's result is a plain number by definition, so it can
    never qualify regardless of guard logic. Confirmed the artifact.js
    guards are not involved (they only ever narrow true -> false; the model
    already returns false with an empty expression for these classes).
    Logged as an open item — prompt-scope expansion is a product decision,
    not built here.
  - scripts/verify/preTermFixes.test.js: 42 assertions — original code-trace
    fixes plus new live-confirmed coverage for toDesmosLatex() and
    getVerificationDetails() CAS/audit surfacing. Wired into
    scripts/verify/run.js.
  - BUILD_VERSION: "v5.1.1-preterm-fixes"

Public Landing Page (BRIEF_LANDING_PAGE.md v5.2.0, new)
  - frontend/src/app/page.tsx: authChecked (new state) flips true when the
    existing initial supabase.auth.getSession() call (in the Supabase auth
    listener effect) resolves. Root routing gate placed after every hook in
    Home() (hooks-order-safe): !authChecked -> blank zinc-950 shell;
    authChecked && !user -> <LandingPage/>; authChecked && user -> the
    existing solve surface (unchanged JSX).
  - New module-scope components (above Home(), reuse the file's existing
    dmSerifDisplay/jetbrainsMono font instances and getBadgeClasses()):
    HeroPanel (static illustration — fixed differentiation example, five
    plain working rows, VERIFIED badge via getBadgeClasses('verified'),
    three non-interactive action-styled spans), TrustStateRow +
    TRUST_STATES (honest-states ladder, styled per mockup — emerald for
    Verified/Checked, zinc for Not verified, amber for Discrepancy;
    landing-page-only styling choice, does not change the app's locked
    badge system), PricingCard (Free/Pro cards), LandingPage (assembles
    header/hero/trust-strip/pricing/closing — all [LOCKED] copy verbatim).
  - CAS_FREE_LIMIT: LandingPage calls GET /billing/status unauthenticated
    (no Authorization, no X-Session-Id — same call shape any logged-out
    visitor's browser would make) and reads features.cas_taste.limit —
    the exact live value billing.js's FEATURE_LIMITS.cas_taste computes for
    the real meter. No new endpoint, no env var, no duplicated constant. A
    pulsing skeleton renders in place of the digit until the fetch resolves
    (no hardcoded fallback, unlike the existing in-app `?? 3` convenience
    fallback elsewhere — this surface is held to the brief's stricter
    "not a hardcoded number" rule).
  - renderAuthModal(): the existing sign-in (magic-link) modal JSX,
    extracted unchanged from the solve-surface return into a closure inside
    Home(), called from both the landing branch and the solve-surface
    branch. All six CTA instances ("Try Ergo free" / "Sign in", header +
    hero + closing) call the same modal-open handler.
  - frontend/src/app/layout.tsx: metadata.title/description/openGraph
    updated to "Ergo — The answer, and the proof." / the locked subhead
    text — the one metadata definition for the route (Next.js metadata is
    per-route not per-visitor; the landing/solve-surface split is decided
    client-side, so per-auth-state metadata isn't available without a
    server-side auth check, which is out of this brief's scope). Existing
    OG image placeholder unchanged.
  - BUILD_VERSION: "v5.2.0-landing"
```

## 11a. What Claude Code Should Never Do

- Re-introduce a permanent right rail
- Collapse or hide procedural solve sections
- Use "Step 1 / Step 2 / Step 3" structure
- Create "AI checks AI" correctness architecture
- Make a separate API call for normalization (it's embedded in the solution call)
- Add generic suggestion chips not tied to failure reason
- Duplicate controls in multiple places
- Add verbose copy to the header
- Make the graph panel persistent layout
- Guess at code structure — always read the actual file first
- Reintroduce any blue colors (except emerald/amber functional badges)
- Use Inter or any font other than Geist Sans for UI text
- Reset `interactiveMode` state on new solves — it persists
- Use OpenAI after Phase 2a is complete
- Strategic open questions are logged in STRATEGIC_DECISIONS.md. Do not act on them. Reference only when explicitly asked or when a trigger condition is met.
- Build for an engineer-in-industry use case. The audience is students in technical
  programs. See STRATEGIC_DECISIONS.md for full audience decision reasoning.
- Expose the solves library as a public route, list, or browseable index
- Serve cached solutions from the solves table to users who didn't create them
- Auto-run Wolfram (or any Tier 3 CAS) during history load
- Use localStorage for anonymous session IDs (use sessionStorage only)
- Block /solve responses on database write success
- Add password-based auth, OAuth, or social sign-in providers in Phase 4
- Build a history page route, search, or filter UI in Phase 4
- Silently change a verification badge during revalidation without surfacing the change
- Show final answers in the batch summary view (only badges + user_reason)
- Add bulk export, copy-all, download-all, print-all, or share-all on batch results
- Persist batch job state to survive tab close (v1)
- Group batch solves under a separate batch entity (each problem is its own solves row)
- Allow keyboard shortcuts to advance through answers without per-problem expansion
- Skip the editable review step in the batch modal
- Allow batches to exceed server-side caps (15 free / 50 Pro)
- Process batch problems via a different code path than /solve
- Add step verification badges to derivation, application, or
  conceptual steps — these are not equivalence-checkable
- Use AI to assess, confirm, or check whether any solution step
  is correct (model classifies step_kind only — labeling, not judging)
- Surface user identity, email, or session data on public solve pages
- Serve another user's raw session artifact directly as a public page
  (always re-render from artifact record, anonymized)
- Overwrite or revoke a canonical_slug after it has been claimed
- Make Collections available on the free tier
- Make Export available on the free tier — absent from UI, not hidden
- Build a browse index or paginated list of public solve pages
- Gate the share link (/v/hash) behind Pro or authentication
- Run auto-organize using an AI call — algorithmic only
- Allow collection delete to cascade-delete constituent solves
- Strip verification badge or step status from exported files
- Defer Stripe to a post-deployment phase — ships with Phase 6
- Fix the JPEG extraction bug without first pulling and reading actual
  logs from /extract-problem — diagnose before writing any code
- Merge a batch job's solves into the surrounding time-cluster session —
  batch is always its own named session
- Remove the optimistic sidebar row on solve fire before the /solve
  response returns — show "solving..." state, reconcile on return
- Create a separate sessions table — derive all session metadata from
  queries on the session_id column of the solves table in v1
- Hard-code the 4-hour session cluster threshold — it must be a named
  constant (SESSION_CLUSTER_HOURS) configurable in code
- Remove correlation_id, solve_id, or session_id from /solve response shape — they are
  load-bearing for Phase 5a optimistic insert (option C) and frontend event correlation
- Revert insertSolve to fire-and-forget — it is awaited before /solve response by design;
  the latency cost is paid to enable optimistic insert reconciliation
- Modify solveOne() to add correlation_id without explicit founder approval — batch
  instrumentation is intentionally handler-layer in this phase
- Add debug.observation call sites without a corresponding LOGGING_OBSERVATIONS.md entry
  in the same commit
- Log raw user questions in the events table payload field — payload carries derived
  structured data only; raw input lives in solves table only, joinable via correlation_id
- Add new event kinds without registering them in backend/eventKinds.js
- Soften the eventKinds.js runtime throw to a console.warn
- Ship debug.observation call sites to Phase 6 launch — every call site must be
  resolved (promoted/deleted/kept-with-justification) and tracked in LOGGING_OBSERVATIONS.md
- Create a separate Supabase project for events — same project as solves
- Make events table user-readable via RLS — service_role only, internal observability
- Expose batch UI to free users in any form — batch is Pro-only with absent
  UI, same treatment as Export and Collections. Batch entry in the input bar,
  sidebar indicator, batch modal, and batch result view all gated on
  BATCH_UI_ENABLED (Phase 6 replaces this with isPro check)
- Build batch endpoints that respond with anything other than 403 to
  ungated requests — the frontend gate is convenience, the 403 is security
- Reintroduce FREE_BATCH_CAP in any form — batch is Pro-only, no "free batch"
  concept exists. PRO_BATCH_CAP=50 is the only cap.
- Lead with "environment," "workspace," or "all your coursework in one place" in any copy or positioning
- Revert to solve-first framing anywhere in docs, copy, or UI text — checking is the identity, solving is the free discovery surface
- Make SEO the primary growth plan or build programmatic pages ahead of the check launch
- Expand Tier 1/2/3 verification coverage or accuracy beyond check-flow needs (applying existing step verification to user-submitted work is in scope; broadening the engine is not)
- Tie Ergo's identity or success narrative to NYUAD — first proving ground, nothing more

---
## 11b. What Claude Code Must Always Do

- After completing any phase or named task, update CLAUDE.md immediately:
  mark the phase ✅ complete, add a brief bullet list of what was actually
  implemented, and update Section 10 (Current Code State) to reflect the
  new state. Do this before closing the session.
- When adding a debug.observation call site, also add a corresponding entry to
  LOGGING_OBSERVATIONS.md in the same commit. No exceptions.
- When adding a new structured event kind, register it in backend/eventKinds.js
  AND document it in CLAUDE.md Section 17 in the same commit.
---
## Principles & Learnings (banked judgment — apply without re-deriving)

1. AI never checks AI for math correctness. Verification is deterministic (Tier 1
   math.js) or CAS (Tier 3 Wolfram). The physics cross-method audit is an audit
   signal, never a correctness claim.
2. The normalization layer is the PRIMARY verification input; raw input is fallback
   only — never the other way around.
3. Binary uploads (images, PDFs, DOCX) are sent multipart/form-data via multer, never
   base64-in-JSON. Base64 inflates ~33% and exceeds Express body-parser limits on
   larger files; the failure presents as a silent size error, not a format error.
4. Verification copy uses value framing: lead with what the user has (the visible
   step-by-step proof — the slogan), and frame CAS as an available independent
   confirmation, never as a missing safeguard or a deficiency. Never claim
   verification that did not run — uncertainty stays visible via the badge
   color/label, but the wording never reads as failure.
5. Suggestion chips never duplicate an always-visible toolbar control. Chips exist
   only for recovery actions the toolbar cannot perform (math keyboard, formatting
   help). One place per idea.
6. Sessions auto-cluster by time (SESSION_CLUSTER_HOURS = 4) as the default
   auto-creation trigger when no session is active. Activation (clicking a
   session) overrides the clock — the clock creates, only the user
   deactivates (Home). Activation persists until explicit exit; no 4-hour
   expiry on a manually-activated session.
7. Two-pointer state model: activeSessionId (server-authoritative, where new solves
   attach) and displayedSessionId (what the workspace renders) are distinct fields.
   Loading old work never moves activeSessionId.
8. Cluster-session derivation is atomic via a Postgres advisory lock
   (get_or_create_active_session). SELECT ... FOR UPDATE alone does NOT close the
   create-create race (no row exists to lock when the session is new).
9. First-solve CAS auto-fire is a deliberate, documented exception to
   "Tier 3 CAS never auto-fires" — a page-session-scoped onboarding demo, uncounted
   against the free manual allowance. Tier 3 never auto-fires anywhere else.
10. Each brief is a standalone commit (never bundle). Decisions are locked in
    CLAUDE.md/STRATEGIC_DECISIONS before any code. With no production clients,
    response shapes change additively and fields are renamed for clarity rather than
    overloaded with new meaning.
11. Active session is client-proposed, server-validated — the DB function is the
    sole authority on whether an attach is allowed; never trust the client's
    active id without the owner-match check.
12. A session name committed-to via deliberate reopening freezes
    (`source='reopened'`): the first solve that attaches via activation
    (`via_activation === true`) to an `'auto'` session flips it to
    `'reopened'` before the auto-rename guard runs, and the name never
    recomputes again. Auto-rename only applies to untouched `'auto'`
    sessions — never to `'reopened'`, `'renamed'`, or `'batch'`. Looking
    (paging with tab arrows) never freezes a name; only appending a new
    solve via activation does.
13. A gated DB migration is not "done" when the file is written and reviewed —
    it's done when applied AND a post-apply verification query confirms the
    new object is live (see Autonomy & Brief-Authoring Convention). The
    v4.8.0 durable-sessions migration was reviewed but not applied; the
    backend (already calling the new 5-arg function signature) failed
    "could not find the function ... in the schema cache" on every solve
    until the migration was applied, the stale 4-arg overload dropped, and
    PostgREST's schema cache reloaded (`NOTIFY pgrst, 'reload schema'`).
14. `last_accessed_at` and `last_solve_at` are different signals, split apart
    in v4.9.0: `last_accessed_at` is the engagement signal — bumped by a solve
    attaching (`SOLVE_RECONCILED` / `get_or_create_active_session`'s attach
    paths) OR by a deliberate session-open (`handleActivateSession` →
    `POST /sessions/:id/access`). `last_solve_at` reverts to its original
    single job: the `SESSION_CLUSTER_HOURS` clustering-window comparison
    inside `get_or_create_active_session`. The sidebar (recency
    Recent/Earlier sections) sorts and reorders by `last_accessed_at`, never
    `last_solve_at`. Arrow-paging (`TAB_NAV_SOLVE`/`handleTabNav`) is
    deliberately NOT an access — it never writes either timestamp.
15. Verification provenance is server-owned (v4.9.3): the server that computes
    a Tier 3 (CAS/audit) verdict is also the only writer of the upgraded
    badge/artifact. `/verify`'s `applyAdvancedVerification()` constructs the
    merged artifact and `persistVerificationResult()` writes it back to the
    solve row (owner-gated, fire-and-forget) before the response returns. The
    client never asserts a badge into storage — it only displays
    `response.artifact`, which is the same shape `/history/get` will return on
    reload. `verified_via` (`'auto_cas'` | `'user_cas'`, derived from the
    `trigger` field the client sends) records how the *current* badge was
    reached, distinct from the original solve-time `badge`/`original_badge`.
16. Persisted verification state must be self-sufficient (v4.9.4): once a
    Tier 3 result is written to `solves.artifact` (Principle 15), every
    display element it drives — badge, certainty, the confirmed/discrepancy
    split, the Wolfram/audit result column, `user_reason` — must be
    reconstructable from that artifact alone. Display code reads
    `liveState ?? artifact`, never `liveState` alone, so reload renders
    identically to the live just-verified state. The corollary on the read
    path: once `verified_via` is set, lazy Tier 1 revalidation
    (`/history/get/:id`) must skip the artifact/badge overwrite entirely —
    Tier 1 is a "no Tier 3 result yet" path only, and must never downgrade a
    Tier 3 result back to a Tier 1 one just because `build_version` changed.
17. "New session" is deferred-creation (v4.10.0): clicking "New session"
    enters a `pendingNewSession` state — the workspace clears, all session
    pointers null out, and the next solve sends `force_new: true` to
    `get_or_create_active_session`, which bypasses the in-window clustering
    query and always inserts a new `'auto'` session. No empty session row is
    ever created proactively. The intent is cancelled (pendingNewSession false)
    by SOLVE_RECONCILED (first solve created the session), ACTIVATE_SESSION
    (user reopened an existing session instead), or DEACTIVATE_SESSION (Home).
    "You can reopen any session at will AND start a new one at will" — both
    halves of the durable-session control model are now complete.
18. Grants and RLS are separate Postgres privilege layers — a gated migration
    that enables RLS and adds a policy is NOT sufficient for service_role (or
    any role) to actually read/write a table; it also needs an explicit
    `GRANT`. Discovered twice in Phase 6b on two different tables
    (`billing_profiles`, then `events`) — RLS was configured correctly both
    times, and the write/read still failed with "permission denied" until an
    explicit `GRANT` was added. The gated-migration convention's "post-apply
    verification" must therefore exercise the actual operation the code
    performs (a real SELECT/INSERT via the real client), not just confirm the
    table/column/policy exists via `information_schema` — a "PENDING APPLY"
    migration that only checked schema existence would have shipped Phase 6b
    completely non-functional despite every column check passing.
19. Fire-and-forget/best-effort code paths must fail loudly, never silently.
    A query or write that swallows its `error` and falls back to a default
    (`count || 0`, a local file, etc.) without logging is indistinguishable
    from "working correctly with zero usage" — exactly how 262 events across
    this project's history were silently lost (eventLog.js's fallback path)
    and how a missing GRANT on `events` almost shipped invisibly a second
    time inside billing.js's own usage counters (`getDailyUsage`/
    `getMonthlyUsage`/`getMonthlyFeatureUsage`/`hasUsedAutoFire` weren't
    checking `error` at all). The fix is not to stop degrading gracefully —
    non-blocking behavior for observability/counting failures is still
    correct and matches this project's existing conventions — it's to always
    `console.error` (or equivalent) before degrading, so the failure is
    visible in server logs instead of invisible. Fail-open vs fail-closed
    still depends on what's being protected: the free-tier usage counters
    fail open (return 0 — a DB hiccup shouldn't block a legitimate free
    user), but `hasUsedAutoFire` fails closed (treats an error as "already
    used" — a DB hiccup should never grant a second uncounted free check).
20. `getUserFromToken()` must cryptographically verify the JWT
    (`supabase.auth.getUser(token)`), never locally decode the payload and
    trust an unverified `sub` claim. This predates Phase 6b but only became
    load-bearing once `requirePro` was built on top of it — an unverified
    decode would have let anyone forge a token claiming to be any user_id and
    read (or bypass) that user's Pro status, making every Pro gate in the
    system spoofable regardless of how correct the billing logic itself was.
21. A monthly per-feature "taste" allowance (CAS/advanced-verification being
    the first instance) is implemented as a generic mechanism —
    `FEATURE_LIMITS` registry + `checkFeatureTaste()`/`consumeFeatureTaste()`
    keyed by `featureKey`, backed by one generic event kind
    (`billing.feature_taste_used`) with `feature_key` in the payload — not a
    bespoke counter and event kind per feature. A future metered feature
    (e.g. a check diagnostic) adds one `FEATURE_LIMITS` entry and reuses both
    functions with zero changes to the meter itself.
22. The first-solve CAS/audit auto-fire is scoped **once per identity,
    ever** — not page-session-scoped (the original implementation reset on
    every reload). It reuses `solves.verified_via = 'auto_cas'` as its own
    permanent marker: a solve's `verified_via` can only ever be set to
    `'auto_cas'` once per identity, so "has this identity had their free
    auto-fire" and "mark it used" are the same database write, with no new
    column needed. `/verify` re-derives eligibility server-side independently
    of `/solve`'s `should_auto_fire_verification` flag and never trusts the
    client's `trigger` field for the gating decision (only for logging) —
    otherwise a client could always send `trigger:'auto'` to dodge the taste
    meter. For an anonymous identity this necessarily degrades to
    per-session, since `anon_session_id` itself is sessionStorage-based and
    rotates per tab — consistent with every other free-tier counter in this
    codebase, not a special-cased leniency. Signing in after an anonymous
    auto-fire carries the marker forward via the existing merge-session
    re-own, so sign-up is never a way to claim a second free check.
23. Both deploy platforms need an explicit monorepo Root Directory setting, and
    an empty/wrong one fails silently in different ways per platform, not
    loudly. Vercel with an empty Root Directory fails the build outright ("No
    Next.js version detected") — visible immediately. Railway with an empty
    Root Directory is worse: Railway's "Redeploy" button just restarts the
    last successfully built image rather than re-pulling from git, so after
    pushing v5.1.0-stripe the service kept silently serving v5.0.0-production
    with zero error surfaced anywhere — only caught by directly curling
    `/health` and noticing the build_version hadn't moved. A fresh "Deploy"
    (not "Redeploy") then failed loudly with Railpack's real error ("No start
    command detected") once it actually tried to build from repo root instead
    of `backend/`. Lesson: after any push meant to reach production, verify
    the actual deployed `build_version` via `/health` (or equivalent) rather
    than trusting a dashboard's green "Ready"/"Active" status — a stale
    redeploy can look identical to a fresh one in the UI.
24. When a static/marketing surface needs to display a number that is also
    an enforced server-side limit (e.g. CAS_FREE_LIMIT on the landing page),
    prefer reading it live from an existing unauthenticated endpoint that
    already computes it (GET /billing/status, unauthenticated, returns
    features.cas_taste.limit straight from billing.js's FEATURE_LIMITS) over
    a build-time import or a duplicated env var. A monorepo with separately
    deployed frontend/backend (Vercel Root Directory = frontend, per
    Principle #23) generally cannot cleanly import a backend source file at
    frontend build time anyway — a live fetch of an already-existing,
    already-correct endpoint sidesteps that entirely and structurally
    prevents the two numbers from ever drifting apart. Render a loading
    skeleton, not a hardcoded fallback, while the fetch is in flight if the
    context demands zero duplication (stricter than the in-app `?? 3`
    convenience-fallback pattern used elsewhere, which is fine for a UI
    already gated behind knowing billingStatus is loading).

---
## 12. Library & History (Locked)

### The library
Every solve is logged to the solves table in Supabase. This includes
anonymous solves. The library is an internal asset — never exposed as a
public route, never used to cache-serve answers to new users.

The library's value is to Ergo, not to users:
- Validation coverage decisions (which problem types appear most)
- Marketing surface (verified solve counts)
- SEO surface in future phases (canonical problems indexed individually)
- Analytics signal for product direction

### History
Per-user surface in the sidebar. Lists solves, click to load. Lazy
revalidation runs Tier 1 on view if build_version is stale. Badge changes
are surfaced visibly with a small zinc-500 line under the badge.

### Anonymous session handling
sessionStorage-based ID, rotates per tab. 24-hour merge window on sign-in.
Never localStorage. Never persists across tab close.

### Hard rules
- No public library route, ever
- No cache-serve of previously verified solutions to new users
- No Tier 3 (Wolfram) auto-revalidation — manual only
- No silent badge changes — re-verification is always visibly noted
- No localStorage for anonymous session IDs
- The artifact JSON is the source of truth in the solves table

### Batch
Batch solves are individually-logged solves. There is no separate batch
entity. The result view is rendered from the constituent solves at view time.

Hard rules for batch UX:
- Batch is Pro-only. Free tier: batch UI is absent entirely (not disabled,
  not hidden via CSS, not rendered). Backend /batch/* endpoints return 403
  for ungated requests.
- Final answers NEVER appear in the summary view
- Discrepancies are surfaced with focused navigation (open the result view
  on the discrepant problem)
- No bulk export, copy, download, share, or print
- Per-problem engagement is required — no shortcuts to "see all answers"
- Server-authoritative quota: each problem in a batch counts as 1 solve
- Batch jobs do NOT survive tab close (in v1)

---
## 13. One-Paragraph Product Summary

Ergo. is a trust-first math and physics checker for students in technical
programs. A student arrives holding a candidate answer they don't trust —
their own work, an AI's output, a peer's solution — and Ergo renders a
verdict with step-level proof: which step broke, and why. Checking is the
product identity; solving remains the free-tier discovery surface that
introduces the trust architecture. Deterministic validation (math.js) is
the backbone, with tiered CAS and cross-method audit as escalation paths —
no AI checks AI: correctness is decided by deterministic validation or CAS,
never by a second model call grading a first. Step-level verification
classifies each solution step and runs equivalence checks where
deterministic methods apply — honest labeling everywhere else. The
step-level diagnostic run on a student's own submitted work is the core Pro
feature ($12/month), alongside CAS, Collections, and Export. Verified
solves become public canonical pages at /solve/[type]/[slug], discoverable
by search and sharable by any user via /v/[hash] — share permalinks and
canonical pages are the same system, and the strongest structural growth
asset. Growth is share-driven and campus-accelerated (NYUAD, from August
2026, as the first proving ground), with SEO as a slow compounding layer
underneath — never the primary bet. The product ships with Stripe on day
one. The business target is 250–300 Pro users for $2,000+/month net.

---
## 14. Share Permalinks & Public Solve Pages

Share permalinks and public SEO solve pages are the same system.
One underlying solves record, two URL access paths.

### URL forms
- `/v/[8-char-base62-hash]` — share access. Works for any solve
  the user has shared, regardless of verification status.
- `/solve/[problem-type]/[slug]` — canonical SEO path. Exists only
  when quality gate passes AND no prior canonical version for this
  normalized problem has been claimed.

### Quality gate (locked)
Promotes to canonical indexable page only when:
  badge === 'verified' || cas.verdict === 'confirmed'
Below gate: noindex, hash access only. Share link always works.

### Slug generation
Derived from question text: lowercase, hyphens, LaTeX stripped to
readable form, problem-type prefix.
Example: /solve/integration/integrate-x-squared-sin-x
Deduplication: if canonical_slug already exists for a normalized
problem, the new solve does not claim a second slot. Existing page
is authoritative.

### Schema additions to solves table
- share_hash varchar(8) — generated on share, unique index
- is_public boolean default false
- canonical_slug text nullable — set once, never overwritten

### What renders on public pages (locked)
- Problem statement
- Final answer with verification badge
- Full solution sections with step badges
- One-line verification summary (user_reason)
- "Verified by Ergo." stamp
- CTA: "Solve your own problem →"
- Schema.org structured data (MathSolver or FAQPage type)

### What NEVER renders on public pages (locked)
- User identity, email, or any personal attribution
- Session or timestamp data tied to a user
- Raw session artifact served directly — always re-rendered from
  the artifact record, anonymized at generation time

### Crawl rules
- Canonical pages: indexable, in sitemap, schema.org markup
- Hash-only pages: noindex, nofollow
- Discrepancy or unverified solves: never promoted, never indexed

### Deletion and canonical ownership
- User can delete share access (DELETE /share/:hash → 410 Gone).
  is_public set to false. Canonical slug unaffected.
- Canonical slug is never revocable. Once claimed and indexed, it
  belongs to Ergo. regardless of original user account state.
  SEO surface cannot be fragile to user churn.

### Anonymous sharing
Anonymous users can share. Anonymous shares are quality-gated and
promoted to canonical if verified. Viral loop is never gated
behind authentication.

### Relationship to private library (Section 12)
Public pages and the private library are different surfaces of the
same data. No browse index, no paginated list, no "all public solves"
route. Public pages are individually reachable only. Ever.

---
## 15. Collections

> ⚠ REFORM PENDING — DECISION_SHEET_grouping_model.md. This section describes the
> CURRENT spec: collections group *solves* (collection_solves join, many-to-many
> over solves). The reform repoints collections to group *sessions* instead
> (collection_sessions join, many-to-many over sessions; sessions float loose by
> default; collections live on a separate collections page reached from a nav
> button, not a solve-area tab). DO NOT build new work against the current
> solve-based spec. This section, the Phase 5b "Collections (Pro-only)" block, and
> the Pro-tier references elsewhere are rewritten together when the collections
> brief lands. Until then, treat this as accurate-but-superseded.

Pro-exclusive. Not available on free tier.

### Purpose
Let Pro users organize their solve library into named collections
for exam prep, coursework, or topic grouping.

### Data model
- collections table: id, user_id, name, created_at
- collection_solves join table: collection_id, solve_id
- Many-to-many: one solve can belong to multiple collections
- No default collection
- No hierarchy — flat collections only in v1
- Collection delete does not delete constituent solves

### Adding solves
Manual multi-select: checkbox appears on hover over history/sessions
items. Bulk action bar appears on any selection. User assigns to
existing collection or creates new one from selection.

Auto-organize: POST /collections/auto-organize. Algorithmic clustering
using existing problem_kind and question fields — no AI call. Returns
suggested collection names with solve lists. User accepts, renames,
or dismisses each suggestion. Partial acceptance allowed. Never
overwrites existing collections.

### UI
Collections opens as a tab in the solve area. Not a sidebar panel,
not a modal.
- Default: grid of collection cards showing name, solve count, top 3
  problem_kind badges, last updated timestamp
- Toggle to list view — preference persists in localStorage
- Click collection → solve list (same grid/list toggle)
- Click solve → loads artifact into workspace
- Free tier: Collections tab visible, Pro upsell shown, no CRUD

### Hard rules
- Pro-only — free tier sees upsell only
- No collection sharing as a direct feature (Export covers this)
- No hierarchy in v1
- Auto-organize is always algorithmic, never an AI call
- Auto-organize never overwrites existing collections

---
## 16. Export

Pro-exclusive. No export access on free tier.

### Formats (all three for single solve and collection)
- PDF — formatted document: problem, answer, verification badge,
  solution sections with step badges, Ergo. attribution.
  Generated server-side.
- LaTeX — .tex file with document wrapper, math environments,
  sections as proof steps. Ready for Overleaf or pdflatex.
- Anki — .apkg flashcard deck (SQLite format via anki-apkg-export
  or equivalent). Front: problem statement. Back: final answer +
  key solution steps + verification badge status.
  Single solve: one card. Collection: one deck, one card per solve.

### Endpoints
- POST /export/solve/:id — body: { format: 'pdf' | 'latex' | 'anki' }
- POST /export/collection/:id — body: { format: 'pdf' | 'latex' | 'anki' }
Both require valid Pro JWT. Return file download with correct
Content-Disposition and MIME type.

### UI entry points
- Single solve: Export option in the action cluster. Click → format
  picker (PDF / LaTeX / Anki). Download triggers immediately.
- Collection: Export button in collection header. Same format picker.
  Collection PDF is paginated (one solve per section).
  Collection Anki creates one deck with one card per solve.

### Hard rules
- Pro-only — enforced server-side, not just UI-gated
- Free tier: Export entry point not rendered (absent, not hidden)
- No bulk export from flat history view — scoped to single solve
  or named collection only
- Exported files always include verification state — never strip
  badge or step status from any export format
- Anki cards: front/back only, no step diagnostics in card content

---
## 17. Event Logging

Structured event log for failure modes and observability. Backbone for Phase 8 analytics.

### Storage
Single `events` table in the same Supabase project as `solves`. Schema:
id, created_at, kind, severity, correlation_id, user_id, session_id, build_version, payload (jsonb), message.
RLS enabled, service_role only — no user-facing access to events.
**RLS and table-level GRANTs are separate Postgres layers — RLS alone does
not give service_role read/write access.** This table shipped without an
explicit GRANT and silently had neither SELECT nor INSERT for service_role
from 2026-06-05 (when it was built) until Phase 6b's
`008_events_select_grant.sql` fixed it — every `logEvent()` call in that
window fell back to a local file instead of reaching Supabase (see Section 9
Phase 6b entry). Any future table on this project should have its actual
read/write path exercised live before a gated migration is considered done,
not just a column/policy existence check (Principles & Learnings #18).

### Module
`backend/eventLog.js` exports `logEvent()` and `newCorrelationId()`.
Fire-and-forget pattern. Failures fall back to `backend/logs/events-fallback.jsonl`
(sync append) — `writeFallback()` also `console.error`s on every Supabase-write
failure (not only if the fallback file write itself also fails), so a
degradation to the fallback path is always visible in server logs, never silent.
Never blocks the caller. Throws only on vocabulary violation.

### Vocabulary (locked)
Defined in `backend/eventKinds.js`. Runtime-enforced — unknown kinds throw.
Current kinds:
- Solve: solve.success, solve.model_parse_fail, solve.verify_fail, solve.exception
- Verify: verify.cas_timeout, verify.cas_skipped, verify.compare_unavailable, audit.parse_fail,
  verify.persist_skipped ✅ instrumented (POST /verify — advanced verification result not
  persisted to the solve row: solve_id owner mismatch. Logged with severity 'info'.)
- Extract: extract.no_problems_found, extract.unsupported_mimetype, extract.exception
- Batch: batch.problem_failed, batch.extract_failed
- Auth/history: auth.merge_failed, history.revalidation_failed
- Session (Phase 5a):
  session.cluster_boundary ✅ instrumented (insertSolve — boundary_crossed)
  session.cross_kind_first_problem ✅ instrumented (insertSolve — first_kind ≠ dominant)
  session.renamed ✅ instrumented (PATCH /sessions/:id/rename)
  session.loaded_without_new_solve ✅ instrumented (frontend → POST /events, loadHistoricalSolve)
  session.reopened ✅ instrumented (POST /sessions/:id/access — deliberate session activation,
    bumps last_accessed_at, the recency-sidebar engagement signal)
- Frontend: frontend.katex_render_fail, frontend.desmos_init_fail, frontend.sse_stream_break
- Billing (Phase 6b):
  billing.checkout_created ✅ instrumented (POST /billing/checkout)
  billing.portal_created ✅ instrumented (POST /billing/portal)
  billing.subscription_synced ✅ instrumented (POST /billing/webhook — billing_profiles upserted)
  billing.webhook_rejected ✅ instrumented (bad signature, or stale/out-of-order event)
  billing.webhook_exception ✅ instrumented (uncaught exception processing a handled webhook event)
  billing.feature_taste_used ✅ instrumented (generic per-feature monthly meter — feature_key in
    payload identifies which feature, e.g. cas_taste; see billing.js FEATURE_LIMITS)
  billing.quota_daily_reached ✅ instrumented (/solve — free-tier 15/day hit)
  billing.quota_monthly_reached ✅ instrumented (/solve — free-tier 120/month hit)
- Debug: debug.observation — removed. Every call site (the jpeg_bug_2026_05
  diagnostic) was deleted and the kind unregistered in the Phase 6a §0
  cleanup sweep; this vocabulary no longer includes it.

### Adding or removing kinds
- Add: register in `eventKinds.js`, document here, then instrument call sites.
- Remove: confirm zero call sites remain, then unregister.

### Correlation IDs
Generated at the start of every `/solve` with `newCorrelationId()`.
Returned in `/solve` response as `correlation_id`. Frontend passes back to `/verify`
and includes in frontend-originated events (when frontend logging ships).
One correlation_id = one user action traced end to end.

### debug.observation lifecycle
Intentionally outside the structured vocabulary. Every call site must be tracked in
`LOGGING_OBSERVATIONS.md` at repo root. Every observation must be resolved before
Phase 6 launch — promoted to a structured kind, kept as debug with justification,
or deleted. Shipping debug.observation to production is a hard rule violation.

### Payload discipline
The `payload` field carries derived structured data only:
problem_kind, mode, badge, latency_ms, model_used, error_message_summary, etc.
Raw user questions NEVER go in payload — they live in the `solves` table only,
joinable via correlation_id → solve_id.

### Sampling (deferred to post-Phase-6)
All events log at 100% during testing and early launch. Sampling thresholds for
high-volume events (verify.cas_skipped, solve.success) tuned post-launch with
real volume data. Errors never sampled.

### Query
`node backend/scripts/read-events.js [--kind=X] [--severity=Y] [--correlation=Z] [--since=ISO] [--limit=N]`
Prints recent events with aggregations by kind and severity.

---
## Open Items / Carry-Forward (update as resolved — the repo, not chat memory, carries state)

- [CLOSED — Phase 6a §1] POST /events hardening — allowlist (FRONTEND_EMITTABLE_KINDS
  in eventKinds.js), identity derived server-side from JWT/X-Session-Id only (client
  body identity fields ignored), 8KB payload cap (413), 60/min per-identity in-memory
  rate limit (429, single-instance assumption noted in code). Implemented and curl-
  verified; this was a Tier-B gated section — see Phase 6a session report for the
  review-before-commit record.
- [PARKED] Deeper verification-framing question — whether the `checked` badge label
  and the ~60% Tier-1 coverage gap need rethinking. Reopen trigger: free tier still
  reads as untrustworthy after living with the Option-B copy. (Also in
  STRATEGIC_DECISIONS.)
- [CLOSED — Phase 6b] First-solve CAS auto-fire was page-session-scoped (re-fired on
  reload). Founder override on the originally-scheduled plan (server-side monthly
  limits absorbing it): auto-fire is now its own mechanism, scoped once per identity
  ever (not folded into the 3/month CAS taste meter), keyed off solves.verified_via
  = 'auto_cas' — see Principles & Learnings #22 and Section 9 Phase 6b entry.
- [CLOSED — Phase 6a §0] Cleanup sweep: all 5 debug.observation call sites (the
  jpeg_bug_2026_05 diagnostic — confirmed non-recurring) deleted; 'debug.observation'
  unregistered from eventKinds.js; dead /history/list endpoint removed from backend
  (frontend had zero references).
- [OPEN — Phase 6a] Sitemap generation and schema.org structured data for public solve
  pages are deferred to the share-permalinks brief (§14) — those routes
  (/solve/[type]/[slug]) don't exist yet, so wiring SEO surfaces for them now would be
  dead config. Frontend app shell got basic meta/OG tags only (title, description, a
  placeholder OG image at /og-image.svg) in Phase 6a §3.
- [CLOSED — Phase 6a §2/§3] Actual deployment: founder supplied Vercel + Railway
  account access mid-brief. Backend live on Railway (ergo-backend-production.up.
  railway.app), frontend live on Vercel (ergo-frontend-mu.vercel.app), both on
  platform-default domains (no custom domain). CORS loop closed. Smoke-tested —
  see Section 9 Phase 6a entry for the full curl-verified checklist.
- [OPEN — Phase 6a §4] Production Supabase Auth redirect URL is proposed (Site URL
  + Redirect URL = https://ergo-frontend-mu.vercel.app[/**], alongside existing
  localhost:3000 entries) but NOT applied — no Supabase dashboard access in the
  assistant's environment. Founder must apply it directly before magic-link
  sign-in will work on production. Gated (Tier B) — do not apply without this
  being reviewed.
- [OPEN — Phase 6a §5 + Phase 6b] Manual browser-verification checklist (no browser
  automation tool available in this environment) — remaining three:
  (1) magic-link sign-in end-to-end (needs a real inbox + click-through, blocked on
  the §4 redirect URL above being applied first); (2) sidebar recency UI behavior;
  (4) startWedgeSequence's animation timing when auto-fire actually triggers —
  tuned assuming one auto-fire per page load, now once per identity ever, and
  whether it still *feels* right on a real trigger is a UI judgment call, not
  verifiable headless;
  [MOSTLY CLOSED — 2026-08-17] (5) View graph — a founder correction on this
  brief's first (code-trace-only) pass triggered a real live-browser
  investigation: a temporary Puppeteer harness drove the actual running dev
  app (real Chrome, real backend, real Anthropic + Desmos API calls). Root
  cause found and fixed (see Section 9/10 entries — bare function names
  fail Desmos's parser) and re-confirmed live end-to-end: screenshots show
  an actual plotted curve for both a polynomial (regression) and a trig
  case (the bug case) post-fix, vs. an empty grid pre-fix. Residual open
  item: a secondary, lower-severity finding — a cold Desmos script load
  (first "View graph" click in a session) can show a fully blank popover
  for a couple seconds with no loading indicator before the existing 8s
  retry loop picks it up. Not the reported bug (that reproduced on a warm
  load with a fully-rendered empty grid) and not fixed — worth a loading
  state in the design pass. Also still open: a systematic pass through the
  real product UI (not the throwaway test harness) across the remaining
  problem classes (rational, implicit, physics) for the founder's own
  confirmation, plus the graphable-calibration open item below.
  (6) Pre-Term Bug Pass auto-fire grey-out fix — confirmed live via the same
  Puppeteer harness (screenshot shows the toolbar reading "Checking..." with
  the button in the disabled/loading state during a real auto-fire run,
  the same treatment the manual path already had). Not a dedicated
  side-by-side pixel comparison of auto-fire vs. manual — the founder may
  still want to eyeball both back-to-back.
  [CLOSED — 2026-08-16] (3) Stripe Checkout completed end-to-end on the deployed
  production URL (ergo-frontend-mu.vercel.app) with a real browser + test card
  4242, in Stripe's live test-mode dashboard. Confirmed via direct Supabase query:
  billing_profiles row for the founder's account shows status:'active', real
  cus_.../sub_... IDs, current_period_end ~1 month out, updated_at matching the
  checkout timestamp — full chain (Checkout page -> webhook -> Supabase write)
  verified live in production, not just headless/API-driven. Also surfaced and
  fixed two unrelated monorepo deploy-config gaps during this pass: Vercel's
  Root Directory was empty (must be `frontend`) and Railway's Root Directory was
  unset (must be `backend`) — both services were building/scanning the repo root
  instead of their actual app subdirectory, silently serving stale builds
  (Railway kept running v5.0.0-production after the push) until set.
- [OPEN — Phase 6a] Production finding, NOT fixed (out of brief scope — no feature
  work): a longer differentiation problem's model response was truncated by
  `max_tokens: 1200`, produced unparseable JSON, and degraded honestly to badge
  "checked" / VALIDATION_INCONCLUSIVE rather than crashing (the fallback path
  worked as designed). Whether 1200 is too tight for longer step-by-step solutions
  is worth a dedicated look — reopen trigger: recurrence in production logs, or
  founder decides to size a fix now.
- [OPEN — product decision, Pre-Term Bug Pass] Graphable scope for
  limits/definite-integrals/derivatives-at-a-point: investigated, not
  changed (founder explicitly asked to see the classification before any
  guard/prompt change). Confirmed via 6 real /solve calls that the
  artifact.js guards are not involved — the math system prompt's own rule
  ("graphable ONLY if the RESULT is an explicit function") structurally
  excludes any problem whose final answer is a plain number, which is
  100% of limits and definite integrals by definition, not just ambiguous
  cases. Indefinite integrals are a smaller, secondary gap (function-shaped
  answer, still marked false — likely the missing `y=` prefix + unresolved
  `+C`). Decision needed: should `graphable` mean "the literal final
  answer is a curve" (current, narrow) or "the function the problem is
  about is a curve" (would require a prompt change to instruct the model
  to use the underlying function — e.g. graph `(x^2-4)/(x-2)` for a limit
  problem about it — not the numeric limit value itself)? A synthetic
  fixture confirmed the current artifact.js guards would not block a
  model-supplied graphable:true for this case, so the fix, if wanted, is
  prompt-only.
- [OPEN — decision-sheet tier, check-mode sheet] Check-mode surface design: third
  mode vs. state of the same input surface. Mockup-first — visual decisions
  resolve by reacting to rendered mockups. Gating sub-question: input scope —
  problem + candidate answer only, vs. optional pasted working (enables "your
  step 3 broke"), vs. working required.
- [OPEN — decision-sheet tier, check-mode sheet] Free/Pro boundary for checking
  (what a free check includes; whether checking ever consumes CAS on free tier).
  Constraints: free convincing enough to spread; Pro diagnostic clearly worth $12.
- [OPEN — decision-sheet tier, check-mode sheet] Check verdict vocabulary:
  whether check outcomes need their own user-facing states (e.g., Correct /
  Incorrect at step N / Couldn't verify) vs. reusing the solve badge set. Same
  honesty rules.
- [OPEN — decision-sheet tier, check-mode sheet] Batch × Check: whether batch
  becomes "check my whole problem set" (discrepancy-first navigation already
  built fits this); scope decision.
- [OPEN — Phase 6b, founder decision] The `events` table had no working GRANT for
  service_role (neither SELECT nor INSERT) from 2026-06-05 through Phase 6b's fix
  (008_events_select_grant.sql) — every `logEvent()` call in that window silently
  fell back to a local JSONL file instead of reaching Supabase (262 entries,
  backend/logs/events-fallback.jsonl). In production (Railway) that file is on the
  container's ephemeral filesystem and is wiped on redeploy — this historical
  observability data (session clustering signals, verify diagnostics, etc.) is very
  likely unrecoverable. Fixed going forward; no attempt made to recover the past.
  Founder call: worth an explicit write-off, or worth checking Railway's deploy
  history / any surviving container filesystem snapshots before concluding it's
  gone. Also worth a quick audit of whether any other table on this project has a
  similar missing-GRANT gap that just hasn't been exercised yet (see Principles &
  Learnings #18) — none currently suspected, but none were suspected here either.
- [DONE — this brief] Repo docs folded to checking repositioning.
- [CLOSED — Public Landing Page] Founder requested the push explicitly
  (after one follow-up edit: header CTA reduced from two buttons to one —
  "Try Ergo free" button removed, "Sign in" kept as a text link; hero and
  closing CTA pairs unchanged, still two "Try Ergo free" entry points on
  the page). Pushed to `main` (03a7e00..82b0e94). Both platforms confirmed
  live, not just dashboard-green (Principle #23): backend `/health`
  (`ergo-backend-production.up.railway.app`) polled post-push and confirmed
  `build_version: "v5.2.0-landing"`. Frontend confirmed via a real headless
  Chrome hit against `ergo-frontend-mu.vercel.app` (curl alone can't verify
  this route — the landing/solve-surface branch is decided client-side
  after an async Supabase session check, so the server-rendered HTML is
  always a blank shell regardless of deploy freshness): the locked headline
  rendered, and the header had exactly one `<button>` post-edit. Acceptance
  criteria 1, 3, 4, 5, 6, 7 all independently confirmed against production
  or local build tooling; criterion 2 (signed-in pixel parity) holds by
  construction per the byte-identical diff noted during implementation —
  not separately re-verified against a real signed-in production session
  (no magic-link browser flow available in this environment).
- [OPEN — awaiting founder decision] Check spike. Round 1 (2026-11-29):
  30/30 on author-written fixtures; mechanism validated. Round 2 (blind,
  frozen): one control false positive (H5) and one wrong-reference flag
  (H10); both traced to the model choosing references
  (scripts/spike/REPORT_holdout.md). Round 3: v2 with carry-forward
  grading (locked 2026-11-30) and checker-built references; Phase A
  regression in scripts/spike/REPORT_v2_regression.md, Phase B blind
  results pending. Amending the locked step-verification spec is a Tier B
  founder decision on these results.
- [OPEN — prerequisite] Custom domain. Required before any public
  indexable page ships; both services are still on platform-default
  domains.
- [OPEN — design decision] Interactive Mode held pending the
  unverified-conversational-math question.
- [OPEN — proposed, not locked] Curated founder-authored SEO library and
  the two narrow rule amendments it needs (programmatic-pages ordering;
  browse index for the curated library only). Existing §11a and §14 rules
  stand unchanged until the founder locks the amendments.
- [OPEN — proposed] One-time exam-period pass alongside the $12 monthly
  plan.
- [OPEN] Production events not yet verified landing in Supabase. The
  30-day conversion-data clock starts only when this is verified.

---
## Autonomy, Decision & Brief-Authoring Convention

Risk tiers for implementation work:
- Tier A — Autonomous loop. Reversible, bounded work: UI, copy, styling, isolated
  frontend/backend logic, mechanical cleanup, test code. Claude Code may diagnose,
  fix, iterate, and commit once the brief's acceptance criteria pass; it surfaces only
  the final state or a genuine blocker. No mid-task stop required.
- Tier B — Gated (stop-and-report). Anything touching DB schema or migrations,
  concurrency/locking, auth, payments/money, a locked invariant, destructive or
  irreversible actions, or a product-trust surface (verification logic or copy).
  Claude Code implements or proposes, then STOPS and reports for human review before
  committing.

Brief declaration:
- Every brief header declares `Autonomy: A` or `Autonomy: B`. A brief may be Tier A
  overall with specific sections marked `(B — gated)`.
- Every Tier A brief includes explicit, checkable ACCEPTANCE CRITERIA and, where
  feasible, a runnable check (a script under scripts/verify/) Claude Code runs to
  self-verify before committing. Deterministic checks are scripted, not eyeballed;
  UX/visual checks remain for human review.

Gated database migrations — "done" requires post-apply confirmation:
- A `(B — gated)` step that produces a database migration has **two** actions, not
  one: (1) write the migration file — Claude Code does this, the gate stops it from
  applying; (2) apply the migration to the live DB — the human runs it. Writing and
  committing the migration file is only step 1. The step is NOT done until step 2 is
  confirmed by a **post-apply verification query** whose output shows the new object
  actually exists in the database. "Done" means applied-and-verified, never
  written-and-reviewed.
- Required closing step: after the human applies the migration, run and paste the
  verification appropriate to the change.
  - Function change:
    ```sql
    SELECT pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE p.proname = '<function_name>';
    ```
    Confirm (a) the expected new signature is present, and (b) there is exactly ONE
    row unless multiple overloads are intended — a stale old-signature row alongside
    the new one means the old overload wasn't dropped and will cause PostgREST
    "could not choose best candidate" (PGRST203) or ambiguous resolution. Drop the
    stale signature explicitly: `DROP FUNCTION IF EXISTS public.<function_name>(<old
    arg type list>);`. Then reload PostgREST's schema cache: `NOTIFY pgrst, 'reload
    schema';` (a cache reload only matters once the new object genuinely exists —
    reloading against an unchanged schema does nothing, which can look like the
    reload "failed").
  - Column/table change: the equivalent confirmation is an `information_schema.columns`
    query (schema-qualified to `public`, to avoid matching Supabase's internal
    `auth`/`storage` tables) showing the new columns present.
- Every gated-migration brief's acceptance criteria must include, as the final item:
  "Post-apply: paste the signature/column verification query output showing the
  change is live in the DB. The step is not complete until this is confirmed."
- **Banked incident:** the v4.8.0 durable-sessions migration
  (`002_durable_session_activation.sql`) was written and reviewed under the gate but
  not applied to Supabase. The backend (already updated to call the new 5-arg
  signature) hit "could not find the function ... in the schema cache" on every
  solve, because the DB still had the old 4-arg function. Resolved by applying the
  migration, dropping the stale 4-arg overload, and reloading the schema cache. Root
  cause: "done" collapsed write + apply into one step. This convention is the fix.

Decision tiering (governs Claude-in-chat, the architect):
- Low-stakes decisions: proceed on the architect's lean; flag only if it touches an
  invariant or a Tier-B surface. No decision-sheet ceremony.
- Consequential/irreversible decisions: full options + lean + reasoning, locked into
  CLAUDE.md/STRATEGIC_DECISIONS before any code.

Verification accumulation:
- Per-brief check scripts accumulate under scripts/verify/ into a growing suite, run
  by scripts/verify/run.js. This suite is the project's "verification agent" —
  runnable evidence that replaces manual deterministic testing. Manual testing is
  reserved for UX/visual behavior only.

Batching and cadence:
- **Batch Tier-A work into long autonomous runs:** multiple Tier-A briefs may
  be handed to Claude Code as one session with acceptance criteria +
  scripts/verify checks; review the final state. Brief-by-brief supervision is
  dropped for Tier-A work. Tier-B gates unchanged — they are the system's
  strength.
- **Weekly measure is "did the constraint move"** (check quality, distribution
  readiness) — not brief count or build volume.

---
## Maintaining this context (standing rule)

These sections (Principles & Learnings, Open Items / Carry-Forward, and the
Autonomy/Decision/Brief-Authoring Convention) are living, not a snapshot. Every
chat and every brief must keep them current:
- When a new durable principle or gotcha is discovered, add it to "Principles &
  Learnings" — never leave it in chat only.
- When an item opens, closes, or changes status, update "Open Items /
  Carry-Forward" in the same commit. The repo, never chat memory, is the source
  of truth.
- When a decision is locked or reversed, record it here and/or in
  STRATEGIC_DECISIONS before any code is written.
- A brief is not complete until any principle, open item, or decision it created
  or resolved has been written into these sections.

The test: a fresh chat reading only CLAUDE.md + STRATEGIC_DECISIONS should be able
to continue with zero reliance on prior conversation memory.
