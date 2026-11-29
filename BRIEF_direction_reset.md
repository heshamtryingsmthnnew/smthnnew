# BRIEF — Direction Reset (docs-only)

Autonomy: A
Scope: documentation only. Zero code, schema, prompt, or copy changes.
BUILD_VERSION: do NOT bump. No file outside `CLAUDE.md` and
`STRATEGIC_DECISIONS.md` may change (this brief file itself excepted).

## Why

The founder returned on 2026-11-12 after a ~3-month break and re-examined
direction. The repo still lists "Finish collections" as priority one and
carries no record of the decisions below. This brief makes the repo match
the decisions so a fresh chat can continue from the docs alone.

Text inside the fenced blocks below is to be inserted VERBATIM.

---

## 1. STRATEGIC_DECISIONS.md

Insert the following entry immediately above the `## REVISION LOG` heading.

```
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
```

Then append this line to the end of the `## REVISION LOG` list:

```
- **Direction reset (2026-11-29)** — Income as top-priority design criterion; spring calculus cohort as test bed; build order locked (spike → check mode + permalinks → collections → export); nothing cut; interactive mode held; curated SEO library and its two rule amendments logged as proposed, not locked.
```

---

## 2. CLAUDE.md

### 2a. Section 9 — "Current priorities"
Replace the numbered list under the `Current priorities (...)` line with
the list below. Keep the heading line itself; change its parenthetical to
`(direction reset 2026-11-29, see STRATEGIC_DECISIONS.md)`.

```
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
```

### 2b. Phase 7 — Interactive Mode
Add one line directly under the `🔲 Phase 7 — Interactive Mode (Full)`
heading:

```
  ⚠ HELD (2026-11-29) — design question open: unverified conversational AI
  math inside a product where every answer carries a verification state.
  No brief until resolved. See STRATEGIC_DECISIONS.md, Direction reset.
```

### 2c. Open Items / Carry-Forward
Append these items:

```
- [OPEN — gating] Check feasibility spike has not been run. First item in
  the locked build order (STRATEGIC_DECISIONS.md, Direction reset
  2026-11-29). Nothing downstream starts before it reports.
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
```

Also: if no existing Open Item records that a real production event has
been verified landing in the Supabase `events` table, add:

```
- [OPEN] Production events not yet verified landing in Supabase. The
  30-day conversion-data clock starts only when this is verified.
```

### 2d. Do NOT change
- §11a drift guards — every line stays exactly as written.
- §14 (Share Permalinks & Public Solve Pages) — unchanged, including
  "No browse index".
- §6 Step-Level Verification — unchanged.
- §15 / §16 and the REFORM PENDING notes — unchanged.

---

## Acceptance criteria

1. `grep -c "Direction reset (2026-11-29)" STRATEGIC_DECISIONS.md` ≥ 2
   (entry heading + revision log line).
2. In CLAUDE.md Section 9, the first numbered priority begins "Check
   feasibility spike" and no priority reads "Finish collections".
3. These strings are still present, unmodified, in CLAUDE.md:
   - `Make SEO the primary growth plan or build programmatic pages ahead of the check launch`
   - `Expose the solves library as a public route, list, or browseable index`
   - `Public pages are individually reachable only. Ever.`
4. `git diff --stat` for the commit lists only `CLAUDE.md`,
   `STRATEGIC_DECISIONS.md`, and this brief file.
5. BUILD_VERSION is unchanged. After the push, production `/health` still
   reports `v5.2.0-landing` (Principle #23).

Report each criterion as expect-vs-observe.
