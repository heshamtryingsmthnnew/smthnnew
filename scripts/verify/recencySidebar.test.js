// Acceptance criteria 1-3 for PHASE_5A_BRIEF_07 — Recency Sidebar + Access Tracking
// Mirrors sessionReducer.ts's getRecencySections selector and the SOLVE_RECONCILED
// branches (now setting last_accessed_at). Keep in sync with sessionReducer.ts.
// Criterion 4 (SessionMeta accepts last_accessed_at; no BucketKey/expandedBuckets/
// TOGGLE_BUCKET references remain; tsc --noEmit clean) is verified via
// `npx tsc --noEmit` in the frontend and a grep sweep, not here.
// Run: node scripts/verify/recencySidebar.test.js

'use strict';

const RECENT_SECTION_COUNT = 5;

// ---- Inline the logic under test (mirrors sessionReducer.ts) ----

function getRecencySections(state, recentCount = RECENT_SECTION_COUNT) {
  const byAccess = (a, b) =>
    new Date(b.last_accessed_at).getTime() - new Date(a.last_accessed_at).getTime();
  const sorted = Object.values(state.sessionsById).sort(byAccess);
  return {
    recent: sorted.slice(0, recentCount),
    earlier: sorted.slice(recentCount),
  };
}

function applySolveReconciled(state, action) {
  const { nonce, solve, session } = action;
  const newPending = { ...state.pendingSolves };
  delete newPending[nonce];

  const newSolvesById = { ...state.solvesById, [solve.id]: solve };

  let newSessionsById = { ...state.sessionsById };
  if (session.is_new || !newSessionsById[session.id]) {
    newSessionsById[session.id] = {
      id: session.id,
      name: session.name,
      source: 'auto',
      created_at: session.created_at,
      last_solve_at: solve.created_at,
      last_accessed_at: solve.created_at,
      solve_count: 1,
    };
  } else {
    newSessionsById = {
      ...newSessionsById,
      [session.id]: {
        ...newSessionsById[session.id],
        name: session.name,
        last_solve_at: solve.created_at,
        last_accessed_at: solve.created_at,
        solve_count: newSessionsById[session.id].solve_count + 1,
      },
    };
  }

  return {
    ...state,
    pendingSolves: newPending,
    solvesById: newSolvesById,
    sessionsById: newSessionsById,
    activeSessionId: session.id,
    displayedSessionId: session.id,
    displayedSolveId: solve.id,
  };
}

// ---- Harness ----

let pass = 0;
let fail = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    pass++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    fail++;
  }
}

// ---- Fixtures ----

function makeSession(id, lastAccessedAt) {
  return {
    id,
    name: `Session ${id}`,
    source: 'auto',
    created_at: '2026-06-01T00:00:00Z',
    last_solve_at: lastAccessedAt,
    last_accessed_at: lastAccessedAt,
    solve_count: 1,
  };
}

// ---- ACCEPTANCE CRITERION 1: 7 sessions, RECENT_SECTION_COUNT=5 -> 5 recent + 2 earlier, both descending ----

console.log('\n[1] getRecencySections — 7 sessions, RECENT_SECTION_COUNT=5 -> 5 recent + 2 earlier, descending\n');

{
  const sessionsById = {};
  // Timestamps t1 (oldest) .. t7 (newest)
  for (let i = 1; i <= 7; i++) {
    sessionsById[`s${i}`] = makeSession(`s${i}`, `2026-06-${String(i).padStart(2, '0')}T00:00:00Z`);
  }
  const state = { sessionsById };
  const { recent, earlier } = getRecencySections(state, RECENT_SECTION_COUNT);

  assert(recent.length === 5, 'recent has 5 sessions');
  assert(earlier.length === 2, 'earlier has 2 sessions');
  assert(recent.map(s => s.id).join(',') === 's7,s6,s5,s4,s3', 'recent is sorted descending by last_accessed_at (s7..s3)');
  assert(earlier.map(s => s.id).join(',') === 's2,s1', 'earlier is sorted descending by last_accessed_at (s2,s1)');
}

// ---- ACCEPTANCE CRITERION 2: empty/short cases ----

console.log('\n[2] getRecencySections — empty and short cases\n');

{
  const state = { sessionsById: {} };
  const { recent, earlier } = getRecencySections(state, RECENT_SECTION_COUNT);
  assert(recent.length === 0, '0 sessions -> recent is empty');
  assert(earlier.length === 0, '0 sessions -> earlier is empty');
}

{
  const sessionsById = {};
  for (let i = 1; i <= 3; i++) {
    sessionsById[`s${i}`] = makeSession(`s${i}`, `2026-06-0${i}T00:00:00Z`);
  }
  const state = { sessionsById };
  const { recent, earlier } = getRecencySections(state, RECENT_SECTION_COUNT);
  assert(recent.length === 3, '3 sessions -> all 3 in recent');
  assert(earlier.length === 0, '3 sessions -> earlier is empty');
  assert(recent.map(s => s.id).join(',') === 's3,s2,s1', 'recent sorted descending (s3,s2,s1)');
}

// ---- ACCEPTANCE CRITERION 3: SOLVE_RECONCILED sets last_accessed_at on the touched session ----

console.log('\n[3] SOLVE_RECONCILED sets last_accessed_at on the touched session (new + existing branches)\n');

{
  // New session branch (is_new: true)
  const state = { sessionsById: {}, solvesById: {}, pendingSolves: { n1: {} } };
  const action = {
    type: 'SOLVE_RECONCILED',
    nonce: 'n1',
    solve: { id: 'solve-1', cluster_session_id: 'sess-1', created_at: '2026-06-10T12:00:00Z' },
    session: { id: 'sess-1', name: 'New Session', created_at: '2026-06-10T12:00:00Z', is_new: true },
  };
  const next = applySolveReconciled(state, action);
  assert(next.sessionsById['sess-1'].last_accessed_at === '2026-06-10T12:00:00Z', 'new session gets last_accessed_at = solve.created_at');
}

{
  // Existing session branch (is_new: false)
  const state = {
    sessionsById: {
      'sess-2': {
        id: 'sess-2', name: 'Old Session', source: 'auto',
        created_at: '2026-06-01T00:00:00Z',
        last_solve_at: '2026-06-01T00:00:00Z',
        last_accessed_at: '2026-06-01T00:00:00Z',
        solve_count: 1,
      },
    },
    solvesById: {},
    pendingSolves: { n2: {} },
  };
  const action = {
    type: 'SOLVE_RECONCILED',
    nonce: 'n2',
    solve: { id: 'solve-2', cluster_session_id: 'sess-2', created_at: '2026-06-11T08:30:00Z' },
    session: { id: 'sess-2', name: 'Old Session', created_at: '2026-06-01T00:00:00Z', is_new: false },
  };
  const next = applySolveReconciled(state, action);
  assert(next.sessionsById['sess-2'].last_accessed_at === '2026-06-11T08:30:00Z', 'existing session gets last_accessed_at bumped to solve.created_at');
  assert(next.sessionsById['sess-2'].solve_count === 2, 'existing session solve_count increments (regression)');
}

// ---- Summary ----

console.log(`\nResults: ${pass} passed, ${fail} failed\n`);
if (fail > 0) process.exit(1);
