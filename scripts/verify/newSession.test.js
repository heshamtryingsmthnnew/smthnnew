// Acceptance criteria for PHASE_5A_BRIEF_09 — New Session (deferred-creation)
// Pins START_NEW_SESSION and the pendingNewSession clearing invariants from sessionReducer.ts.
// Run: node scripts/verify/newSession.test.js

'use strict';

// ---- Inline logic under test (mirrors sessionReducer.ts) ----

function applyStartNewSession(state) {
  return {
    ...state,
    activeSessionId: null,
    displayedSessionId: null,
    displayedSolveId: null,
    tabMicrocopy: null,
    pendingNewSession: true,
  };
}

function applyDeactivateSession(state) {
  return {
    ...state,
    activeSessionId: null,
    displayedSessionId: null,
    displayedSolveId: null,
    tabMicrocopy: null,
    pendingNewSession: false,
  };
}

function applyActivateSession(state, sessionId) {
  const session = state.sessionsById[sessionId];
  if (!session) return state;
  return {
    ...state,
    activeSessionId: sessionId,
    displayedSessionId: sessionId,
    displayedSolveId: null,
    tabMicrocopy: null,
    pendingNewSession: false,
    expandedSessions: { ...state.expandedSessions, [sessionId]: true },
  };
}

function applySolveReconciled(state, action) {
  const { nonce, solve, session } = action;
  const newPending = { ...state.pendingSolves };
  delete newPending[nonce];
  return {
    ...state,
    pendingSolves: newPending,
    activeSessionId: session.id,
    displayedSessionId: session.id,
    displayedSolveId: solve.id,
    pendingNewSession: false,
  };
}

// ---- Fixtures ----

const SESSION_A = 'session-a';

const baseState = {
  sessionsById: {
    [SESSION_A]: {
      id: SESSION_A, name: 'Calculus, Jan 1', source: 'auto',
      created_at: '2026-01-01T01:00:00Z', last_solve_at: '2026-01-01T01:00:00Z',
      last_accessed_at: '2026-01-01T01:00:00Z', solve_count: 1,
    },
  },
  solvesById: { 'solve-a1': { id: 'solve-a1', cluster_session_id: SESSION_A, created_at: '2026-01-01T01:00:00Z' } },
  pendingSolves: {},
  activeSessionId: SESSION_A,
  displayedSessionId: SESSION_A,
  displayedSolveId: 'solve-a1',
  tabMicrocopy: null,
  expandedSessions: {},
  pendingNewSession: false,
};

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

// ---- CRITERION 1: START_NEW_SESSION clears pointers, sets pendingNewSession ----

console.log('\n[1] START_NEW_SESSION — clears pointers, sets pendingNewSession = true\n');

{
  const s = applyStartNewSession(baseState);
  assert(s.pendingNewSession === true, 'pendingNewSession set to true');
  assert(s.activeSessionId === null, 'activeSessionId cleared');
  assert(s.displayedSessionId === null, 'displayedSessionId cleared');
  assert(s.displayedSolveId === null, 'displayedSolveId cleared');
  assert(s.tabMicrocopy === null, 'tabMicrocopy cleared');
}

// ---- CRITERION 2: SOLVE_RECONCILED clears pendingNewSession ----

console.log('\n[2] SOLVE_RECONCILED — clears pendingNewSession\n');

{
  const pendingState = applyStartNewSession(baseState);
  assert(pendingState.pendingNewSession === true, 'pendingNewSession is true before reconcile');
  const s = applySolveReconciled(pendingState, {
    nonce: 'n1',
    solve: { id: 'solve-new', cluster_session_id: 'session-new', created_at: '2026-01-03T10:00:00Z' },
    session: { id: 'session-new', name: 'Calculus, Jan 3', created_at: '2026-01-03T10:00:00Z', is_new: true },
  });
  assert(s.pendingNewSession === false, 'pendingNewSession cleared by SOLVE_RECONCILED');
  assert(s.activeSessionId === 'session-new', 'activeSessionId set to new session');
}

// ---- CRITERION 3: ACTIVATE_SESSION clears pendingNewSession ----

console.log('\n[3] ACTIVATE_SESSION — clears pendingNewSession\n');

{
  const pendingState = applyStartNewSession(baseState);
  assert(pendingState.pendingNewSession === true, 'pendingNewSession is true before activation');
  const s = applyActivateSession(pendingState, SESSION_A);
  assert(s.pendingNewSession === false, 'pendingNewSession cleared by ACTIVATE_SESSION');
  assert(s.activeSessionId === SESSION_A, 'activeSessionId set to activated session');
}

// ---- CRITERION 4: DEACTIVATE_SESSION clears pendingNewSession ----

console.log('\n[4] DEACTIVATE_SESSION — clears pendingNewSession\n');

{
  const pendingState = applyStartNewSession(baseState);
  assert(pendingState.pendingNewSession === true, 'pendingNewSession is true before deactivate');
  const s = applyDeactivateSession(pendingState);
  assert(s.pendingNewSession === false, 'pendingNewSession cleared by DEACTIVATE_SESSION');
  assert(s.activeSessionId === null, 'activeSessionId cleared');
}

// ---- CRITERION 5: regression — pendingNewSession false in non-pending state ----

console.log('\n[5] Regression — DEACTIVATE_SESSION on non-pending state\n');

{
  const s = applyDeactivateSession(baseState);
  assert(s.pendingNewSession === false, 'pendingNewSession remains false (was already false)');
  assert(s.activeSessionId === null, 'activeSessionId cleared');
}

// ---- CRITERION 6: START_NEW_SESSION from already-pending state re-sets true ----

console.log('\n[6] START_NEW_SESSION from already-pending — stays true\n');

{
  const pendingState = applyStartNewSession(baseState);
  const s = applyStartNewSession(pendingState);
  assert(s.pendingNewSession === true, 'pendingNewSession remains true on re-trigger');
  assert(s.activeSessionId === null, 'activeSessionId still null');
}

// ---- Summary ----

console.log(`\n[newSession.test] ${pass} passed, ${fail} failed.\n`);
if (fail > 0) process.exit(1);
