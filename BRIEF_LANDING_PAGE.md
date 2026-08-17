BRIEF — Public Landing Page (v5.2.0)
Autonomy: A — with LOCKED COPY sections. All text marked [LOCKED] must be
implemented verbatim. Any deviation, addition, or "improvement" to locked
copy = STOP and report. Locked copy is founder-approved trust-surface text.

GOAL
Public landing page at the root for logged-out visitors. Signed-in users
hit the root and land on the solve surface exactly as today — zero change
to their experience. Reference mockup: committed Claude Design exploration
2a (founder has final renders; match its composition and hierarchy, do not
redesign).

ROUTING
- Root route: if an authenticated Supabase session exists → render the
  existing solve surface unchanged. No session → render the landing page.
- No new routes required. No changes to auth logic itself — read session
  state only.
- "Try Ergo free" and "Sign in" both route to the existing magic-link
  sign-in flow. Two labels, one destination.

PAGE STRUCTURE (one page, four regions, in order)
1. Header: Ergo. wordmark (DM Serif Display, same treatment as app),
   right-aligned "Sign in" text link + "Try Ergo free" button.
2. Hero: two columns. Left — eyebrow "MATH · PHYSICS · VERIFIED",
   headline, subhead, CTA pair, slogan in DM Serif italic. Right — the
   verified-solve panel (below).
3. Trust strip: three columns (01 Deterministic / 02 Independent /
   03 Honest states ladder).
4. Pricing: Free + Pro cards. Then closing: slogan large, CTA pair,
   footer line "Ergo · verification for math & physics".
Nothing else. No FAQ, no testimonials, no feature grid.

HERO PANEL (static illustration, NOT live app UI)
Hand-authored static content styled with the app's real tokens. It is a
composition, not an embed:
- Problem line: d/dx ( x³ - 6x² + 9x + 2 ) · VERIFIED badge (emerald,
  same badge component styling as the app)
- Answer: f'(x) = 3x² - 12x + 9 (JetBrains Mono, large)
- Caption [LOCKED]: "result independently confirmed · Wolfram|Alpha"
- Five working rows (numbered 1–5, plain — NO per-row badges, NO
  checkmarks, NO rule names):
  d/dx[ x³ ] = 3x² / d/dx[ -6x² ] = -12x / d/dx[ 9x ] = 9 /
  d/dx[ 2 ] = 0 / f'(x) = 3x² - 12x + 9
- Footer row [LOCKED]: left "independent CAS · Wolfram|Alpha",
  right "result confirmed" (emerald text)
- Action buttons render as static, non-interactive elements:
  "Graph f'(x)" / "Copy LaTeX" / "Steps". They are part of the
  illustration; no click handlers, no fake interactivity.

LOCKED COPY (verbatim)
- Headline: "You shouldn't have to trust an answer."
- Subhead: "Ergo solves the problem — then proves the result. The answer
  verified deterministically or confirmed by an independent CAS, and the
  verification state always on the record."
- Slogan (both placements): "The answer, and the proof."
- Trust 01 — title "Recomputed, not reviewed." body "Answers are
  re-derived numerically and compared — computed, not judged plausible."
- Trust 02 — title "A second opinion, by machine" body "The final result
  is confirmed against Wolfram|Alpha — a separate CAS that never saw
  Ergo's working."
- Trust 03 ladder (four states, styled per mockup):
  VERIFIED — "The answer passed verification — deterministic recomputation
  or independent CAS confirmation."
  CHECKED — "Deterministic verification isn't available for this problem
  type. The full step-by-step proof is shown, and the badge says so."
  NOT VERIFIED — "Verification couldn't run on this form. Ergo says so —
  plainly."
  DISCREPANCY DETECTED — "The checks disagree. You see it immediately —
  never a silent wrong answer."
- Free card: "Free · $0 · forever", "Unlimited solving", bullets:
  "Unlimited problems, full step-by-step proofs" / "A verification state
  on every solve — always on the record" /
  "{CAS_FREE_LIMIT}/month independent CAS confirmations", footnote
  "Free is the whole product. Only the independent CAS check is metered."
- Pro card: "Pro · $12 / month", "Unmetered confirmation", bullets:
  "Everything in Free" / "Unlimited independent CAS confirmations",
  footnote "Pro exists to lift the meter. That's all it does."

CAS_FREE_LIMIT
Not a hardcoded number. Resolve at build/render time from the same
config that governs the actual meter (FEATURE_LIMITS / the CAS taste
limit). If the frontend cannot cleanly import it, expose it via an
existing config/env path — do not duplicate the constant. The landing
page number and the enforced limit must be a single source.

VISUAL SYSTEM
Existing tokens only: zinc monochrome, Geist Sans UI, DM Serif Display
wordmark/slogan, JetBrains Mono for math/proof values, emerald/amber
functional only. No new colors, no new fonts. Dark. Match mockup 2a's
spacing/hierarchy.

RESPONSIVE
Desktop-first per mockup. At narrow widths the hero stacks (text above
panel); panel remains legible without horizontal scroll. No separate
mobile design — graceful stacking is the bar.

META
Set title ("Ergo — The answer, and the proof."), description (subhead
text), and OG tags on the landing route. Existing OG image placeholder
is fine.

OUT OF SCOPE
No changes to the solve surface, auth flow, billing, or any backend
endpoint. No analytics events in this brief. No copy beyond what is
locked above — if a region seems to need text the brief doesn't
provide, STOP and report.

ACCEPTANCE CRITERIA (behavioral — founder verifies in browser)
1. Logged out, visit production root → landing page renders per mockup.
2. Signed in, visit production root → solve surface, pixel-identical to
   today.
3. Both CTAs reach the magic-link sign-in flow.
4. The CAS confirmations number on the page equals the enforced free
   meter value (founder cross-checks against a real free account's
   meter).
5. All locked copy matches this brief character-for-character.
6. Narrow window: hero stacks, nothing overflows.
7. /health reports the new BUILD_VERSION after deploy (Principle #23 —
   never trust the deploy log).
BUILD_VERSION: bump to v5.2.0-landing.
Update CLAUDE.md Section 9/10 and close the landing-page open item
before ending the session.