import assert from 'node:assert/strict';
import test from 'node:test';
import type { NimiAppScope, NimiAppSessionSnapshot } from '@nimiplatform/app-shell';
import {
  applyRevokedEvent,
  applyScopeChangeEvent,
  applySnapshotState,
  INITIAL_WEB_SESSION_VIEW_STATE,
  isRevocationReasonCode,
  isSnapshotRevoked,
  resolveStableViewKey,
  REVOCATION_REASON_CODES,
} from '../src/polyagent/web-session-view.js';

function makeScope(viewKey: string, aborted = false): NimiAppScope {
  const controller = new AbortController();
  if (aborted) controller.abort();
  return {
    client: {} as NimiAppScope['client'],
    features: {} as NimiAppScope['features'],
    signal: controller.signal,
    viewKey,
  };
}

function signedInConnected(
  scope: NimiAppScope,
  webViewKey?: string,
  extra: Partial<NimiAppSessionSnapshot> = {},
): NimiAppSessionSnapshot {
  return {
    identity: {
      status: 'signed-in',
      user: { displayName: 'Tester', accountId: 'acct-1' },
      viewKey: 'identity-1',
      signal: new AbortController().signal,
    },
    runtime: { status: 'connected', scope },
    busy: 'none',
    issue: null,
    pendingRevocation: false,
    webView: webViewKey ? { viewKey: webViewKey, scope } : null,
    ...extra,
  };
}

test('resolveStableViewKey enforces exact precedence (detail.viewKey ?? snapshot.webView.viewKey ?? scope.viewKey ?? null) and keeps Desktop consistent across same-tick events', () => {
  const scope1 = makeScope('connection-1');
  const webSnap = signedInConnected(scope1, 'web-1-1');
  assert.equal(resolveStableViewKey({ detailViewKey: 'web-detail', snapshot: webSnap, scope: scope1 }), 'web-detail');
  assert.equal(resolveStableViewKey({ detailViewKey: null, snapshot: webSnap, scope: scope1 }), 'web-1-1');
  assert.equal(resolveStableViewKey({ snapshot: webSnap }), 'web-1-1');

  // Desktop snapshot (webView === null): never compares connection-* against web-*-* or identity-*
  const desktopSnap = signedInConnected(scope1);
  assert.equal(desktopSnap.webView, null);
  assert.equal(resolveStableViewKey({ detailViewKey: 'connection-1', snapshot: desktopSnap, scope: scope1 }), 'connection-1');
  assert.equal(resolveStableViewKey({ snapshot: desktopSnap, scope: scope1 }), 'connection-1');
  assert.equal(resolveStableViewKey({ snapshot: desktopSnap }), 'connection-1');

  // Same-tick nimi:scope-change + nimi:state-change on Desktop produce identical viewKey & reference
  const afterScopeChange = applyScopeChangeEvent(
    INITIAL_WEB_SESSION_VIEW_STATE,
    { scope: scope1, viewKey: 'connection-1', retained: false, reason: 'connected' },
    desktopSnap,
  );
  assert.equal(afterScopeChange.view?.viewKey, 'connection-1');
  assert.equal(afterScopeChange.view?.scope, scope1);
  const afterStateChange = applySnapshotState(afterScopeChange, desktopSnap);
  assert.equal(afterStateChange, afterScopeChange);
  assert.equal(afterStateChange.view?.viewKey, 'connection-1');
});

test('webView.viewKey stays stable across transient disconnect, 30s timeout recovery, and reconnect', () => {
  const scope1 = makeScope('connection-1');
  const connectedSnap = signedInConnected(scope1, 'web-1-1');

  let state = applyScopeChangeEvent(
    INITIAL_WEB_SESSION_VIEW_STATE,
    { scope: scope1, viewKey: 'web-1-1', retained: false, reason: 'connected' },
    connectedSnap,
  );
  assert.equal(state.view?.viewKey, 'web-1-1');
  assert.equal(state.view?.scope, scope1);
  assert.equal(state.revoked, false);
  assert.equal(state.hadPrivateSession, true);

  const retainedSnap: NimiAppSessionSnapshot = {
    ...connectedSnap,
    runtime: { status: 'recovering' },
    webView: { viewKey: 'web-1-1', scope: null },
  };
  state = applyScopeChangeEvent(
    state,
    { scope: null, viewKey: 'web-1-1', retained: true, reason: 'transient-disconnect' },
    retainedSnap,
  );
  assert.equal(state.view?.viewKey, 'web-1-1');
  assert.equal(state.view?.scope, null);
  assert.equal(state.revoked, false);

  // Follow-up state-change preserves retained view without wiping drafts
  const afterStateChange = applySnapshotState(state, retainedSnap);
  assert.equal(afterStateChange, state);

  // 30s timeout with DIRECT_CONNECTION_UNAVAILABLE retains webView for manual retry
  const timedOutSnap: NimiAppSessionSnapshot = {
    ...connectedSnap,
    runtime: { status: 'disconnected' },
    issue: {
      area: 'runtime',
      message: 'Could not reconnect to the primary PC.',
      reasonCode: 'DIRECT_CONNECTION_UNAVAILABLE',
    },
    webView: { viewKey: 'web-1-1', scope: null },
  };
  const afterTimeout = applySnapshotState(afterStateChange, timedOutSnap);
  assert.equal(afterTimeout.view?.viewKey, 'web-1-1');
  assert.equal(afterTimeout.view?.scope, null);
  assert.equal(afterTimeout.revoked, false);

  // Reconnect with new connection-* scope reuses stable web-1-1 viewKey
  const scope2 = makeScope('connection-2');
  const reconnectedSnap = signedInConnected(scope2, 'web-1-1');
  state = applyScopeChangeEvent(
    afterTimeout,
    { scope: scope2, viewKey: 'web-1-1', retained: true, reason: 'connected' },
    reconnectedSnap,
  );
  assert.equal(state.view?.viewKey, 'web-1-1');
  assert.equal(state.view?.scope, scope2);
  assert.equal(applySnapshotState(state, reconnectedSnap), state);
});

test('manual-disconnect clears view and handles follow-up state-change-only explicit or unexpected sign-out', () => {
  const scope1 = makeScope('connection-1');
  const connectedSnap = signedInConnected(scope1, 'web-1-1');
  let state = applySnapshotState(INITIAL_WEB_SESSION_VIEW_STATE, connectedSnap);
  assert.equal(state.view?.viewKey, 'web-1-1');
  assert.equal(state.hadPrivateSession, true);

  const manualSnap: NimiAppSessionSnapshot = {
    ...connectedSnap,
    runtime: { status: 'disconnected', reason: 'manual-disconnect' },
    webView: null,
  };
  state = applyScopeChangeEvent(
    state,
    { scope: null, viewKey: null, retained: false, reason: 'manual-disconnect' },
    manualSnap,
  );
  assert.equal(state.view, null);
  assert.equal(state.lastViewKey, null);
  assert.equal(state.revoked, false);
  assert.equal(state.hadPrivateSession, true);

  // Even if a stale webView existed during manual-disconnect snapshot, state stays cleared
  const withStaleWebView: NimiAppSessionSnapshot = {
    ...manualSnap,
    webView: { viewKey: 'web-1-1', scope: null },
  };
  assert.equal(applySnapshotState(state, withStaleWebView).view, null);

  // Path A: nimi:state-change-only explicit sign-out after manual-disconnect clears hadPrivateSession without latching revocation
  const explicitSignedOut: NimiAppSessionSnapshot = {
    identity: { status: 'signed-out' },
    runtime: { status: 'disconnected', reason: 'signed-out' },
    busy: 'none',
    issue: null,
    pendingRevocation: false,
    webView: null,
  };
  const afterExplicitSignOut = applySnapshotState(state, explicitSignedOut);
  assert.equal(afterExplicitSignOut.view, null);
  assert.equal(afterExplicitSignOut.revoked, false);
  assert.equal(afterExplicitSignOut.hadPrivateSession, false);

  // Path B: nimi:state-change-only unexpected sign-out after manual-disconnect latches revocation
  const unexpectedSignedOut: NimiAppSessionSnapshot = {
    identity: { status: 'signed-out' },
    runtime: { status: 'disconnected' },
    busy: 'none',
    issue: null,
    pendingRevocation: false,
    webView: null,
  };
  const afterUnexpectedSignOut = applySnapshotState(state, unexpectedSignedOut);
  assert.equal(afterUnexpectedSignOut.view, null);
  assert.equal(afterUnexpectedSignOut.revoked, true);
  assert.equal(afterUnexpectedSignOut.hadPrivateSession, false);
});

test('all 6 revocation reason codes and pendingRevocation are checked FIRST, latch revocation, and explicit state-change-only signed-out clears latch', () => {
  const expectedCodes = [
    'RUNTIME_CLIENT_SOURCE_PAUSED',
    'RUNTIME_CLIENT_NOT_ADMITTED',
    'SOURCE_NOT_ALLOWED',
    'RUNTIME_CLIENT_CONTEXT_INVALID',
    'PRIMARY_RUNTIME_BINDING_CHANGED',
    'RUNTIME_CLIENT_SOURCE_CHANGED',
  ];
  assert.equal(REVOCATION_REASON_CODES.size, 6);
  for (const code of expectedCodes) {
    assert.equal(isRevocationReasonCode(code), true, `expected ${code} to be revocation code`);
  }
  assert.equal(isRevocationReasonCode('DIRECT_CONNECTION_UNAVAILABLE'), false);
  assert.equal(isRevocationReasonCode(undefined), false);

  const scope1 = makeScope('connection-1');
  const connectedSnap = signedInConnected(scope1, 'web-1-1');

  // Every one of the 6 revocation reason codes immediately latches revocation via applySnapshotState
  for (const code of expectedCodes) {
    const start = applySnapshotState(INITIAL_WEB_SESSION_VIEW_STATE, connectedSnap);
    const revokedSnap: NimiAppSessionSnapshot = {
      ...connectedSnap,
      runtime: { status: 'disconnected' },
      issue: { area: 'runtime', message: code, reasonCode: code },
      webView: { viewKey: 'web-1-1', scope: null },
    };
    assert.equal(isSnapshotRevoked(revokedSnap), true);
    const next = applySnapshotState(start, revokedSnap);
    assert.equal(next.view, null);
    assert.equal(next.revoked, true);
    assert.equal(next.hadPrivateSession, false);
  }

  // pendingRevocation: true takes precedence even on an explicit signed-out snapshot (failed server revocation)
  const failedExplicitSignOut: NimiAppSessionSnapshot = {
    identity: { status: 'signed-out' },
    runtime: { status: 'disconnected', reason: 'signed-out' },
    busy: 'none',
    issue: { area: 'identity', message: 'Revocation failed', reasonCode: 'SDK_REALM_HTTP_REQUEST_FAILED' },
    pendingRevocation: true,
    webView: null,
  };
  let state = applySnapshotState(INITIAL_WEB_SESSION_VIEW_STATE, connectedSnap);
  state = applySnapshotState(state, failedExplicitSignOut);
  assert.equal(state.view, null);
  assert.equal(state.revoked, true);

  // Once server revocation finishes, nimi:state-change-only explicit signed-out clears the latch
  const completedExplicitSignOut: NimiAppSessionSnapshot = {
    identity: { status: 'signed-out' },
    runtime: { status: 'disconnected', reason: 'signed-out' },
    busy: 'none',
    issue: null,
    pendingRevocation: false,
    webView: null,
  };
  state = applySnapshotState(state, completedExplicitSignOut);
  assert.equal(state.view, null);
  assert.equal(state.revoked, false);
  assert.equal(state.lastViewKey, null);

  // nimi:revoked -> follow-up connecting snapshot with stale webView MUST NOT resurrect view
  state = applySnapshotState(INITIAL_WEB_SESSION_VIEW_STATE, connectedSnap);
  state = applyRevokedEvent(state);
  assert.equal(state.revoked, true);
  const recheckingSnap: NimiAppSessionSnapshot = {
    ...connectedSnap,
    runtime: { status: 'connecting' },
    issue: null,
    webView: { viewKey: 'web-1-1', scope: null },
  };
  state = applySnapshotState(state, recheckingSnap);
  assert.equal(state.view, null);
  assert.equal(state.revoked, true);

  // Unexpected sign-out without runtime.reason === 'signed-out' keeps revocation latch
  state = applySnapshotState(state, {
    identity: { status: 'signed-out' },
    runtime: { status: 'disconnected' },
    busy: 'none',
    issue: null,
    pendingRevocation: false,
    webView: null,
  });
  assert.equal(state.view, null);
  assert.equal(state.revoked, true);

  // Explicit signed-out via nimi:state-change-only after revoked clears latch
  state = applySnapshotState(state, completedExplicitSignOut);
  assert.equal(state.view, null);
  assert.equal(state.revoked, false);
  assert.equal(state.lastViewKey, null);
});

test('runtime unavailable, aborted scope, and cross-account viewKey change never retain stale views', () => {
  const scopeA = makeScope('connection-a');
  const snapA = signedInConnected(scopeA, 'web-1-1');
  let state = applySnapshotState(INITIAL_WEB_SESSION_VIEW_STATE, snapA);
  assert.equal(state.view?.viewKey, 'web-1-1');

  // runtime.status === 'unavailable' clears view immediately
  const unavailableState = applySnapshotState(state, {
    ...snapA,
    runtime: { status: 'unavailable' },
    webView: { viewKey: 'web-1-1', scope: null },
  });
  assert.equal(unavailableState.view, null);

  // Aborted scope is never mounted as connected
  const abortedScope = makeScope('connection-aborted', true);
  const abortedState = applySnapshotState(
    INITIAL_WEB_SESSION_VIEW_STATE,
    signedInConnected(abortedScope, 'web-1-2'),
  );
  assert.equal(abortedState.view, null);

  // Mismatched viewKey during transient-disconnect refuses retention
  const mismatchedDisconnect = applyScopeChangeEvent(
    state,
    { scope: null, viewKey: 'web-2-1', retained: true, reason: 'transient-disconnect' },
    {
      ...snapA,
      runtime: { status: 'disconnected' },
      webView: { viewKey: 'web-2-1', scope: null },
    },
  );
  assert.equal(mismatchedDisconnect.view, null);
  assert.equal(mismatchedDisconnect.lastViewKey, null);

  // New account connects with distinct viewKey -> remount trigger via new viewKey
  const scopeB = makeScope('connection-b');
  const snapB = signedInConnected(scopeB, 'web-2-1');
  state = applyScopeChangeEvent(
    state,
    { scope: scopeB, viewKey: 'web-2-1', retained: false, reason: 'connected' },
    snapB,
  );
  assert.equal(state.view?.viewKey, 'web-2-1');
  assert.equal(state.view?.scope, scopeB);
  assert.equal(state.lastViewKey, 'web-2-1');
});
