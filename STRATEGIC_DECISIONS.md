# STRATEGIC_DECISIONS.md — Ergo.

**Purpose:** Log of open strategic questions that should not drive current implementation but need to be revisited at specific future trigger points. Do not act on these. Reference only when explicitly asked or when a trigger condition is met.

**How to use this file:** When a trigger below is hit, re-read the full entry before making direction decisions. The reasoning matters more than the conclusion.

---

## OPEN QUESTION 1 — What actually makes Ergo. subscribable?

**Update (2026-07-20):** The checking repositioning is the working answer.
The step-level diagnostic run on the *student's own* submitted work — not
just model output — is the candidate monetization driver, replacing
"better answers" as the wedge. This question stays open; the
30-day-conversion-data trigger below stands, and now specifically tests
whether the check diagnostic converts.

**Status:** Unresolved. Deferred until post-Phase 5 with real conversion data.

### The concern

The current planned Pro tier (CAS verification, advanced verification, history, unlimited queries) is functionally solid but may not be differentiated enough to justify switching from existing tools (Wolfram Alpha, ChatGPT, Thetawise, etc.) or paying $12/month.

Correctness is invisible until it fails. Most users don't remember the failures clearly enough to change tools. "Better answers" is a weak standalone wedge in a market where perceived accuracy across AI solvers is already high.

Validation remains essential as a **trust layer and credibility engine** — but may not be sufficient as the **primary monetization driver**.

### What this does NOT mean

- Do not rip out validation architecture
- Do not pivot away from the trust-first identity
- Do not dilute current product scope chasing a new monetization story
- Do not let this question delay Phases 2b through 5

### Trigger to revisit

After Phase 5 has shipped and collected **30 days of real conversion data** from a live free tier. Specifically:
- Free-to-Pro conversion rate
- Which features Pro users actually use
- Cancellation reasons
- Whether users hit the free tier ceiling and churn vs. convert

If conversion is below ~2%, this question becomes urgent and this doc should be re-read before deciding next direction.

---

## OPEN QUESTION 2 — Project-context solver vs. report generator vs. neither

**Status:** Unresolved. Exploratory only. Not on the roadmap.

### The two directions considered

**Direction A: Report generator / academic output system**
Generate structured lab reports, academic writeups, submission-ready documents from solver outputs. Includes conversational report builder, live structure management, citations, exports.

**Verdict:** Rejected as primary expansion path for three reasons:
1. Crowded market — every LLM can produce a lab report
2. Violates the "not a chat UI, not an environment webpage" identity constraints in CLAUDE.md
3. Audience drift toward students, re-entering the positioning we pivoted away from
4. 6–9 month build that dilutes trust brand before monetization is proven

**Direction B: Workspace-aware / project-context solver**
Solver maintains context across a user's ongoing project: unit consistency across solves, symbol and variable conventions, format awareness, workflow memory. Does not generate documents. Stays aligned with the trust-first solver identity.

**Verdict:** Strong candidate. Preserves core identity. Genuinely differentiated. Useful to engineers, researchers, students — the full audience, not a subset. Report generation, if ever built, is downstream of this.

**Direction C: Neither, yet**
Ship the current plan, measure real usage, let the next expansion be data-driven rather than reasoned-from-first-principles.

**Verdict:** Default. This is what the current roadmap does.

### The deeper realization

"Project context" as a feature only matters if users have *projects* — i.e. repeated related solves over time. This is an empirical question about usage patterns. Cannot be answered by reasoning. Must be observed.

### Trigger to revisit

Two possible triggers:
1. **After 30 days of Phase 5 usage data**, check whether users return multiple times and work on related problems across sessions. If yes, project context is a real need. If no, it's a solution to a problem nobody has.
2. **If a user explicitly requests** workspace/project features more than twice, re-read this doc before dismissing it.

---
## RESOLVED — Sessions table reversal (Phase 5a)

**Status:** Decided. Reverses the prior "no separate sessions table in v1" call.

### Decision
Sessions are first-class entities in a dedicated `sessions` table, not metadata
derived from a session_id column on solves. See CLAUDE.md Section 9 + Pivot 10.

### Why reversed
The original derived model was locked before the rename endpoint and batch
sessions (explicit names from filename/first-problem) were in scope. Three
requirements then became mutually inconsistent under a derived model:
1. Auto-naming computed from solves.
2. A persisted user rename that overrides the auto name.
3. Batch sessions with an explicit name that is never auto-derived.
A `sessions` row with a `source` field ('auto' | 'renamed' | 'batch') holds all
three without contradiction. The 4-hour clustering rule is unchanged in intent;
it now runs in an atomic Postgres function (SELECT ... FOR UPDATE) instead of a
JS-layer "most recent solve within 4h" query, which removes a real race under
optimistic insert.

### Downstream
- Brief #3 builds the table, the FK, and the derivation function.
- Naming-collision pre-step: the Phase 4 anonymous session_id must be
  disambiguated from the new clustering session before the migration.
- Future session sharing/export inherits this model with no further refactor.

---
## RESOLVED — Batch Solve Is Pro-Only

**Status:** Decided. Not up for revisitation unless Phase 6+ usage data
strongly contradicts it (specifically: high free-tier engagement with batch
that converts to Pro).

### Decision

Batch solve is a Pro-only feature with UI absent on the free tier. Free
tier is single-solve only. Same treatment as Export and Collections: not
hidden, not disabled, not rendered.

### Why this was decided

The original Phase 5 design gated batch by quota (15 free / 50 Pro). That
framing treated batch and single-solve as the same product feature with
different volume limits. They are not.

Batch without CAS produces an experience that is **worse than single-solve**
on the problem types the target audience actually solves:

- Single-solve forces engagement with each problem's verification badge
  individually. Unavailable badges are honest, contextual, and paired with
  a clear "Use Advanced Verification" suggestion. The unavailable state is
  framed as a moment of choice, not a failure.
- Batch renders 15 problems as a list. Approximately 12 carry unavailable
  badges on a typical calculus problem set. The user's takeaway is "Ergo's
  verification is mostly broken on the stuff I care about" — not "I should
  upgrade for CAS." It is anti-marketing.

The batch value proposition requires CAS to land. CAS covers derivatives,
integrals, simplification, and Wolfram-queryable expressions — exactly the
long tail of student problem sets where batch is useful. With CAS, badge
distribution on a 15-problem set shifts to mostly verified or confirmed,
and batch becomes a real workflow product. Without CAS, it is a list that
makes the verification layer look broken.

### What this means for future decisions

- All batch UI surfaces (input bar entry, sidebar indicator, batch modal,
  result panel, Phase 5a secondary expanding panel) are wrapped in a
  single gate constant. Free tier sees none of it.
- Phase 5a batch panel refactor inherits this gating automatically.
- Phase 6 replaces the env-driven gate (BATCH_DEV_ALLOW backend,
  NEXT_PUBLIC_SHOW_BATCH_UI frontend) with a real `user.is_pro === true`
  check on the user record. No other code needs to change at that point.
- SEO and onboarding content should reference batch as a Pro feature when
  showcasing it. Free-tier marketing should focus on single-solve and the
  verification layer, not "you get to try batch."

### Trigger to revisit

Unlikely to revisit. Possible triggers:

1. **Post-Phase-6 conversion data shows batch is rarely a conversion driver.**
   If Pro users barely use batch and free users never request it, the
   architectural decision to gate it was correct but the marketing emphasis
   should shift away from batch as a Pro value prop.
2. **A "lite batch" mode without CAS becomes viable** — for example, if a
   proprietary CAS ships (see OPEN QUESTION 3) and runs at near-zero
   marginal cost, batch could become free-tier-viable because verification
   coverage would no longer depend on Wolfram. Re-read this entry before
   making that change.

### How to apply if revisiting

Re-read the reasoning above first. The "anti-marketing" risk is the load-
bearing argument. If batch verification coverage on student problem sets
exceeds ~70% verified-or-confirmed without Pro features, the argument
weakens and reopening this decision becomes valid. Until then: locked.

---

## RESOLVED — Audience

**Status:** Decided. Not up for revisitation unless Phase 5 conversion data strongly contradicts it.

### Decision

Primary audience: **students in technical programs** — advanced undergrad, grad students, anyone working through math-heavy coursework who needs a correct verifiable answer, not hints or guidance.

This is NOT:
- The homework-helper / study-app market (Thetawise, Chegg, Photomath)
- Engineers in industry (smaller audience, slower adoption, product builder has no first-hand knowledge of this user)
- A general AI wrapper for anyone

The quality bar is Ergo. standards applied to a student audience. The product feels like a precision instrument, not a friendly tutor.

### Why this was decided

The product has been implicitly designed for students from the start — the verification trust layer, the clean solve flow, the concern about lab reports, the slogan. Making it explicit removes ambiguity from every future design decision.

Engineers were considered but rejected as primary audience because: smaller addressable market, longer adoption cycle, product builder has no direct experience with engineering workflows, and the validation architecture needed would be similar anyway.

### What this means for future decisions

- SEO targets student problem types and course-level keywords, not industry use cases
- Pricing must be student-sensitive ($12/month is at the ceiling, not a floor)
- Validation coverage roadmap prioritizes calculus, linear algebra, ODEs — the student curriculum path
- Tone and empty state copy should resonate with someone doing a problem set, not filing an engineering report
- "Lab report generation" and similar academic writing features remain out of scope — see Open Question 2

---

## RESOLVED — Validation Architecture Map

**Status:** Architecture decided. Implementation deferred by tier.

### Current state (honest)

Tier 1 deterministic (math.js) covers roughly 40% of student submissions: linear equations, quadratics, simple systems, basic inequalities, numeric expressions. For everything else, badge shows "unavailable" — which is honest and correct behavior.

### Future expansion path (in order)

**Near-term (post-Phase 5, if validation gaps are hurting conversion):**
Tier 3 CAS via SymPy (self-hosted Python sidecar) or Wolfram Alpha API. Covers ~70-75% of symbolic math through second-year calculus and linear algebra. Invoked only on explicit user request. Gated behind Pro tier. Never runs automatically. Never used as "AI checks AI."

**Medium-term:**
Constraint verification for word problems. Extract numeric facts from problem statement, verify answer satisfies stated constraints. Deterministic, no CAS needed, extends coverage to a wide range of applied problems without re-solving.

**Longer-term:**
Step-level verification. Verify each solution section against the previous one rather than just final answer against original input. Requires schema extension (more granular structured output) and matching verification logic. Most useful to students — tells them which step is wrong, not just that the answer is wrong.

### What never gets built

- "AI checks AI" correctness architecture — AI reruns with corrected answer, AI validates AI output. Prohibited permanently.
- CAS as default for all unverified problems — cost scales with usage, defeats the cheap-defaults cost strategy
- Silent auto-correction when CAS and AI disagree — disagreement surfaces as a discrepancy the user can see, not a hidden rerun

### Word problems

CAS does not solve the word problem verification challenge. CAS operates on expressions, not natural language. Word problems require constraint extraction first, which is a parsing problem upstream of CAS. Honest "unavailable" is the correct badge for word problems until constraint verification is built. Do not attempt to force CAS onto word problems.

### Trigger to act on this

If post-Phase 5 data shows users hitting "unavailable" on problem types that CAS would cover, and that friction is measurable in churn or conversion, prioritize Tier 3 CAS integration. Otherwise defer — the current architecture is honest and functional for what it covers.

---

## META-NOTE ON TIMING

Both open questions share the same discipline: **do not redesign before shipping.**

The risk profile of Ergo. right now is not "we built the wrong thing" — it's "we never find out what we built because we kept redesigning before measuring." Strategic reflection is useful. Strategic reflection as a reason to defer shipping is not.

If either question above starts pulling focus away from Phases 2b through 5, that's a signal to close this file and get back to the roadmap.

---
## OPEN QUESTION 3 — When to build SymPy CAS (self-hosted replacement for Wolfram)

**Status:** Unresolved. Deferred until triggered by cost, rate limits, or feature need.

### The trade-off

**Wolfram Alpha API (current):**
- Cost: $4.99/month base + $0.01/call after 10k
- At 250 Pro users (3 advanced checks/day average): ~$130/month
- At 1,000 Pro users: ~$520/month
- Rate limit: 10 requests/second (paid tier) — can bottleneck at high concurrency
- Coverage: ~95% of undergrad math, obscure special functions, non-elementary integrals
- No maintenance burden, but vendor lock-in risk (pricing changes, API deprecation, ToS enforcement)

**SymPy (self-hosted Python sidecar):**
- Cost: $30–50/month fixed infrastructure (Railway/Render instance)
- Breakeven: ~50 Pro users. After that, SymPy is cheaper every month.
- At 250 Pro users: ~$30/month → saves $100/month vs Wolfram
- At 1,000 Pro users: ~$50/month → saves $470/month vs Wolfram
- No rate limits you don't control — scales to 100+ req/sec with more instances
- Coverage: ~85% of undergrad math through second-year calculus and linear algebra
- Deterministic, inspectable — stronger trust signal than Wolfram black box
- Enables step-level verification (check each solution section independently) without 8× cost
- Slower: 500ms–2s vs Wolfram's 200–500ms (mitigated by async + caching)
- Build time: 2–3 weeks (Python FastAPI service, SymPy wrapper, deploy, wire into Node backend)

### Benefits of SymPy

1. **Cost control** — fixed infrastructure cost, unbounded usage
2. **No rate limits you don't control** — you own the scaling
3. **No vendor lock-in** — open-source BSD license, you own the runtime
4. **Richer output for step-level verification** — symbolic objects you can programmatically inspect
5. **Deterministic = trust-aligned** — every step is reproducible and traceable
6. **Physics fallback potential** — sympy.physics.mechanics for symbolic mechanics, units, dimensional analysis

### Drawbacks of SymPy

1. **Slower** — 500ms–2s vs Wolfram's 200–500ms
2. **Narrower coverage** — 85% vs Wolfram's 95% (missing: obscure special functions, non-elementary integrals, advanced number theory)
3. **Maintenance burden** — you debug the sidecar, handle version updates, monitor uptime
4. **Initial build time** — 2–3 weeks opportunity cost vs shipping other features

### Triggers to build SymPy

Do NOT build speculatively. Build when one of these four conditions is met:

**Trigger 1: Wolfram costs hit $300+/month**  
At ~500 Pro users making $6,000/month revenue. SymPy saves $250+/month. 2–3 week build pays for itself in 3 months. ROI is clear.

**Trigger 2: Wolfram rate limits become a UX problem**  
If you're seeing `cas.verdict: "unavailable"` due to 429 errors during peak hours (not quota exhaustion, actual rate limiting), and students complain or churn measurably, SymPy removes the bottleneck.

**Trigger 3: You want to ship step-level divergence (Option B)**  
Multiple Wolfram calls per solve (3–8 calls/verification) at $0.01/call scales to 45% of Pro revenue. SymPy at $0.0001/call (compute cost only) makes step-level divergence economically viable. If this becomes the wedge needed to justify subscription, SymPy is the unlock.

**Trigger 4: Wolfram changes pricing or ToS**  
If they raise per-call price, shut down the Full Results API, or enforce new restrictions, you have no choice. Build SymPy immediately as escape hatch.

### Decision thresholds

| Monthly Wolfram Cost | Action |
|---|---|
| < $200 | Do nothing. Use Wolfram. |
| $200–300 | Monitor closely. Plan SymPy build. |
| $300+ | Build SymPy. 2–3 week sprint. |
| Rate limit failures in logs | Build SymPy regardless of cost. |

### What NOT to do

- Do not build SymPy pre-launch or pre-revenue "just in case"
- Do not build it for infrastructure elegance — only build when economics or UX force it
- Do not use SymPy as a reason to delay shipping Phases 3–5
- Do not build step-level verification (Option B) before SymPy exists — the Wolfram cost is prohibitive

### Realistic baseline (skilled execution)

Ship with Wolfram. Monitor costs and rate limits post-launch via backend logs and Wolfram dashboard. When Trigger 1 or 2 hits, allocate 2–3 weeks to build SymPy as a drop-in Wolfram replacement. Test in parallel (both wired in, backend chooses based on problem type or A/B flag). Swap when parity confirmed. Total delay to product roadmap: 0 weeks (you build it when revenue justifies it).

### Top-tier outcome (1–5% execution)

Build SymPy now as part of Phase 3 or 6. Ship with SymPy + Wolfram both wired in. Backend routing: SymPy for equations/systems/calculus (fast common case), Wolfram as fallback for edge cases (obscure functions, non-elementary integrals). Gives you cost control from day 1, lets you ship step-level divergence (Option B) without economic constraint, removes vendor dependency before it becomes a risk. Delay to roadmap: 2–3 weeks. Payoff: stronger wedge (step-level checks), lower costs (5× reduction at scale), no Wolfram dependency risk.

### Current decision

**Do not build SymPy pre-launch.** Wolfram works, cost is manageable at current scale ($0 — no users yet), and 2–3 weeks spent on SymPy infrastructure could instead ship Phase 4 (deployment) and Phase 5 (auth/monetization). Revenue and traction matter more than infrastructure optimization right now.

**Revisit when:** First trigger condition is met post-Phase 5. Add to roadmap as Phase 6 or 7 depending on timing.

---

*Add this section to STRATEGIC_DECISIONS.md after OPEN QUESTION 2, before the RESOLVED sections.*
---

## DEFERRED DECISION — Session Model: Manual Controls (Phase 5a)

**Status:** Deferred. Do not build in Phase 5a. Post-launch candidates.

### Deferred features
- Manual session creation
- Manual session switching (assigning new solves to old sessions)
- "Continue this session" feature

### Rationale
Auto-grouping via 4-hour clustering is the correct v1 model. Manual controls
add UI complexity before product-market fit is established. The 4-hour window
covers the realistic solve session length for a student working through a
problem set. Edge cases (returning to a session after a break) are acceptable
losses in v1 — the cost of the wrong grouping is low, the cost of building
manual controls before users demand them is high.

### Trigger condition
Re-evaluate when: >20% of support requests or user feedback explicitly
mentions wanting to organize solves into named sessions manually, OR when
usage patterns show a significant share of solves (>15%) occurring in
cross-day multi-session patterns that the 4-hour window consistently misgroups.

### How to apply
When trigger is met, read this entry first. Consider whether auto-grouping
improvements (longer window, smarter clustering by problem_kind) solve the
pain before adding manual controls. Manual session creation is the last resort.

---

---
## OPEN QUESTION 2 — additional revisit triggers (Phase 5a instrumentation)

The 4-hour clustering rule is an unmeasured heuristic answer to the
project-context question. Phase 5a ships four session event kinds (Section 17)
to keep the 30-day data answerable. Concrete revisit triggers:

- Users frequently return to old sessions to add new work
  (high session.loaded_without_new_solve followed by new solves)
  -> reconsider "continue this session".
- Users rename sessions often (high session.renamed rate, esp. >20% in first
  30 days) -> reconsider workspace identity and auto-naming.
- Users access batch sessions repeatedly across days
  -> reconsider batch-as-workspace.
- session.cluster_boundary rarely fires (most solves land inside one window)
  -> 4 hours may be too generous; tune SESSION_CLUSTER_HOURS down.

Do not act on these before the 30-day trigger in OPEN QUESTION 1. Instrument now,
decide later.

---
## RESOLVED — First-solve CAS auto-fire (deliberate exception to "Tier 3 never auto-fires")

Advanced verification (CAS) auto-fires once on the first solve of a page session
(gated by !hasSeenAdvancedVerification). Intentional onboarding/demo to show the
feature's value and drive Pro intent. It does NOT count against the free 3/month
manual taste (advancedVerifUsed unchanged).

This is a scoped exception to the locked "Tier 3 CAS never auto-fires" rule, which
otherwise holds everywhere. Cost note: keyed to page session, so it re-fires on each
page reload (cost scales with page loads, not users). Acceptable pre-launch; Phase 6
replaces it with server-side per-user monthly limits, which becomes the real cost
control. Revisit if pre-launch Wolfram cost becomes material.

---
## LOGGED DEFERRALS — surfaced reviewing the v4.8.0 durable-sessions migration

Neither item below was introduced by the v4.8.0/v4.8.1 changes — both are
pre-existing. Logging so they're not lost.

### D1 — Orphan sessions on missing owner identity
When a `/solve` request has neither a user id nor an `x-session-id` (anon)
header, `get_or_create_active_session` matches nothing on both the activation
and clustering paths and creates a fresh `'auto'` session on every solve —
silently spawning orphans. Pre-existing in the original function.

**Fix belongs at the header/identity layer** (ensure every request carries a
stable owner key; reject or assign one if absent), not in the DB function.

**Revisit trigger:** before launch / when anonymous solve volume matters.
**Severity:** low now (localhost), real once public.

### D2 — (resolved by Brief 6.1, kept for record) Auto-rename on append to reopened sessions
Was: appending to an activated `'auto'` session would auto-rename it, breaking
the landmark the user navigated back to. Resolved by the `'reopened'` freeze
introduced in PHASE_5A_BRIEF_06_1 (v4.8.1) — see CLAUDE.md Principles &
Learnings and §10 Current Code State. No further action; recorded so the
reasoning is traceable.

---

## LOCKED — Verification engine: past diminishing returns

**Status:** Locked.

Tier 1/2/3 coverage and accuracy are frozen beyond what the check flow
strictly requires. Every additional engine hour is an hour off the actual
constraint (distribution + check experience).

**Reopen trigger:** post-launch data showing check-flow failures traceable
to engine coverage gaps.

Cross-reference: the SymPy CAS entry (OPEN QUESTION 3) — that trigger logic
is unchanged.

---

## LOCKED — Distribution strategy + business ceiling honesty

**Status:** Locked.

### Channels, in priority order
1. Share permalinks / public verified-solve pages (§14 system, unchanged) —
   the strongest structural asset; quality-gated, viral by construction.
2. The "it caught the AI's wrong answer" story — the retellable content
   angle for social/word-of-mouth.
3. Campus presence (NYUAD, from August 2026) — genuine accelerant: embedded
   access, exam-season urgency, zero CAC. First proving ground for a
   repeatable playbook — never the product's identity or ceiling.
4. SEO canonical pages — slow compounding layer underneath. Never the
   primary bet; a zero-authority domain doing programmatic solver pages
   loses that game in 2026.

### Business ceiling honesty
Students are a permanently low-willingness-to-pay market. Realistic
ceiling as a niche checker: low thousands/month. Top-tier execution across
multiple campuses/channels over 18–24 months: mid four figures to low five
figures/month. Real, sharp, valuable — not venture-scale. Ergo is the
compounding equity layer; freelance income is the fast layer — never
invert.

---

## OPEN — The sentence (decision rule locked)

**Status:** Open. Decision rule for resolving it is locked.

Two candidates:
1. **Definition-style:** "Ergo checks your answer — yours or ChatGPT's —
   and shows you exactly which step went wrong." (The answer to "what is
   Ergo" on the site and in person.)
2. **Moment-style:** "It caught a mistake in step 3 that would've cost me
   half the marks." (The retold version — the shape marketing engineers
   toward; the bar the diagnostic must clear.)

**Rules:** must describe a moment, not features; must be something a
student would say to a friend; environment/get-things-done framing
rejected. Final wording pressure-tested against real check cases (real
problems + real wrong answers) before launch copy locks — discovered from
the product's best moment, not invented.

---
## LOGGED — Verdict-informed re-solve on discrepancy (post-term question)

**Status:** Open. Do not act. Revisit trigger below.

### The question

When Tier 3 CAS (or Tier 1) returns a discrepancy, should the system run one
bounded re-solve — the model told only "your previous answer failed independent
verification" — then re-verify the new attempt deterministically?

### What is explicitly ruled out (permanent, not part of this question)

- **Feeding the CAS answer back to the model** ("here is the correct answer,
  reverse-engineer the working"). Rejected: models rationalize toward a known
  target — they produce fluent derivations that reach the given answer whether
  or not the derivation is sound. The result is a verified final answer sitting
  on unverifiable, plausibility-optimized steps. The proof is the product;
  this enriches exactly the surface verification cannot police (deriv/
  application/conceptual steps are never equivalence-checkable) under a badge
  that says Verified. This is the fabricated-proof failure mode, built in.
- **CAS-first pipeline inversion** (run CAS/deterministic engine first, model
  derives the working afterward). Rejected on three independent grounds:
  (1) dependency — CAS cannot formulate its own query; the model's
  interpretation layer is what makes CAS callable, so CAS-first points the
  dependency backward; (2) pedagogy — CAS returns results, not teachable
  working, so the model still writes the steps, now toward a known answer =
  the rationalization machine on every solve; (3) economics — CAS confirmation
  is the metered scarce good the billing model rests on (free taste, Pro
  unlock, auto-fire demo); a paid external API call as step one of every free
  solve deletes the conversion engine. Physics has no CAS at all (hence the
  cross-method audit), so the inversion doesn't generalize across subjects.

### The live question, narrowly

The verdict-informed retry keeps every invariant intact: the model receives
only a failure signal (never the target answer), the retry is re-verified
deterministically, deterministic systems remain the sole correctness
authority. It would plausibly raise the rate of solves that end Verified
instead of Discrepancy.

### The design tension that must be resolved before building

A solve that silently retried until it agreed with CAS launders a discrepancy
the user arguably deserved to see. The product promise is "never silently
wrong," not "always right" — a caught hallucination is the system working,
and hiding the catch weakens the trust story the product is built on.

If ever built, the retry must be disclosed on the trust surface (e.g. "first
attempt failed independent verification; re-derived and confirmed"). Open
sub-question: whether that disclosure is a trust *feature* (the machine
visibly catching and correcting itself) or noise. Disclosure copy would be
Tier B (verification copy).

Secondary considerations logged for the eventual decision sheet:
- Cost: a retry doubles model spend on discrepancy solves; bound to one
  attempt, never loop.
- Metering: does a retry consume a second CAS confirmation from the user's
  meter? (Lean: no — the user asked one question; but the CAS call cost is
  real. Resolve in the sheet.)
- Scope: math only. Physics audit disagreement is a signal, not a verdict —
  it must never trigger an automatic re-solve.

### Revisit trigger

Post-term, and only with data: after 30 days of verified production events,
measure the actual discrepancy rate. If discrepancies are rare (<2–3% of
solves), the retry buys little and adds surface area — leave it. If they are
common enough to be a felt UX problem or a visible trust cost, write the
decision sheet then. Do not build ahead of the measurement.

---

## LOCKED — Direction reset (2026-11-29)

**Status:** Locked by founder, 2026-11-29.

### Context
- Founder returned after a ~3-month break. The planned October
  (first-midterms) marketing moment was missed.
- NYUAD provides AI subscriptions to its students, so willingness to pay
  on campus is expected to be near zero.
- The founder and most of his cohort take calculus in the spring semester.

### Decisions
1. **Income is a top-priority design criterion.** Every product and
   development decision weighs it. Long horizon; no expectation of
   near-term profit.
2. **The spring calculus cohort is a test bed, not a revenue source.** Its
   job is to prove check quality and retention on real coursework. Revenue
   is expected from off-campus students arriving through shares and
   search. Consistent with the existing rule that NYUAD is never the
   identity or the ceiling.
3. **Build order (locked):**
   1. Check feasibility spike, run on calculus.
   2. Check mode, built together with share permalinks and public pages
      (§14). Public pages are server-rendered.
   3. Collections — after check mode, target before spring midterms.
      Mockup-first, per DECISION_SHEET_grouping_model.md.
   4. Export — after collections. PDF and LaTeX first; Anki after.
4. **Nothing is cut.** Collections and Export stay in the product: a Pro
   tier that only unmeters CAS is too thin to sell. They are sequenced
   behind the check, not removed.
5. **Dispositions:**
   - Proof-panel redesign: absorbed into check mode. PROOF_PANEL_NOTES.md
     concluded proof detail belongs inline per step, which is what check
     mode builds. No separate redesign pass.
   - Physics: nothing removed; no new investment until the calculus check
     is proven.
   - Interactive mode: HELD — see open item below. No brief until resolved.

### The spike gates step 2
Unchanged from the check-mode rescope: ~10 real wrong solutions, segment →
step_kind → equivalence; 6–7 or more producing a paid-worthy diagnostic =
thesis validated. If it fails, stop and re-decide direction before any
further build. Collections and Export do not proceed on an unproven core.

**Spike inputs (no tutor access required):** wrong answers produced by AI
models on hard calculus problems; correct solutions with classic errors
injected (dropped chain-rule factor, sign slip, unchanged bounds, lost
constant). Real graded homework becomes available from January.
Injected errors prove the mechanism, not the real error distribution.

**Spike technical question (hypothesis, unproven):** the locked
step-verification spec marks `derivation` steps as not
equivalence-checkable, and in calculus the differentiation and integration
steps are where students go wrong. Hypothesis: these can be checked
deterministically with math.js — differentiate and compare by numeric
sampling; check an integration step by differentiating the claimed
antiderivative. This falls inside the verification-engine freeze's
exception (what the check flow strictly requires). The spike must answer
it. Any resulting change to the locked step-verification spec is Tier B
and needs a founder decision on the spike's results — the spike itself
changes nothing.

### Prerequisites logged
- A custom domain before any public indexable page ships. Ranking earned
  on a platform-default subdomain accrues to a domain Ergo does not own.
- Public pages must be server-rendered. The root route currently decides
  landing vs. solve surface client-side and server-renders a blank shell.

### OPEN — proposed, not locked
- **Curated, founder-authored SEO library.** Founder position: Ergo must
  author its own pages, not rely only on user-shared permalink pages.
  Doing so needs two narrow amendments, NOT yet approved:
  (a) the §11a guard against programmatic pages ahead of the check launch
  — ordering retained, curated pages only after check launch;
  (b) the "no browse index" rule (§14, §11a) — an index permitted for the
  curated library only; user solves stay individually reachable only.
  Lock these when library work is scheduled. Until then the existing
  guards stand exactly as written.
- **Interactive mode design question.** A conversational follow-up puts
  unverified AI math inside a product where every answer carries a
  verification state, and the identity says "not a chat system." Needs a
  design answer before any brief.
- **Exam-period pass.** A one-time pass alongside the $12 monthly plan,
  on the reasoning that students buy around exams. Proposed only.
- **Stripe live keys.** Still deferred, still its own founder-only
  session. Target: before the first spring midterm.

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

---

## REVISION LOG

- **Initial draft** — Logged after conversation about moving from "validated solver" to potential "workflow environment." Decided to defer all expansion decisions until post-Phase 5 conversion data exists.
- **Second entry** — Added audience decision (students, locked), validation architecture map (three-tier expansion path, word problem separation, CAS scope and limits), and build order confirmation (UI pass → 2b → 2c → 3 → 4 → 5).
- **2026-09-01** — Logged the verdict-informed re-solve-on-discrepancy question (post-term, do not act; 30-day discrepancy-rate trigger). No code changed — this is a log-only entry per the file's own "do not act on these" rule.
- **Direction reset (2026-11-29)** — Income as top-priority design criterion; spring calculus cohort as test bed; build order locked (spike → check mode + permalinks → collections → export); nothing cut; interactive mode held; curated SEO library and its two rule amendments logged as proposed, not locked.
- **Check grading model (2026-11-30)** — Carry-forward grading locked: errors flagged where made, consequences not re-flagged, final answer verdict separate.