import type {
  NimiAppScope,
  NimiAppSessionSnapshot,
  NimiAppWebView,
  NimiScopeChangeReason,
} from '@nimiplatform/app-shell';

export const REVOCATION_REASON_CODES: ReadonlySet<string> = new Set([
  'RUNTIME_CLIENT_SOURCE_PAUSED',
  'RUNTIME_CLIENT_NOT_ADMITTED',
  'SOURCE_NOT_ALLOWED',
  'RUNTIME_CLIENT_CONTEXT_INVALID',
  'PRIMARY_RUNTIME_BINDING_CHANGED',
  'RUNTIME_CLIENT_SOURCE_CHANGED',
]);

export interface WebSessionScopeChangeDetail {
  readonly scope: NimiAppScope | null;
  readonly viewKey: string | null;
  readonly retained: boolean;
  readonly reason: NimiScopeChangeReason;
}

export interface WebSessionViewState {
  readonly view: NimiAppWebView | null;
  readonly revoked: boolean;
  readonly lastViewKey: string | null;
  readonly hadPrivateSession: boolean;
}

export const INITIAL_WEB_SESSION_VIEW_STATE: WebSessionViewState = Object.freeze({
  view: null,
  revoked: false,
  lastViewKey: null,
  hadPrivateSession: false,
});

export function isRevocationReasonCode(reasonCode: string | null | undefined): boolean {
  return typeof reasonCode === 'string' && REVOCATION_REASON_CODES.has(reasonCode);
}

export function isSnapshotRevoked(snapshot: NimiAppSessionSnapshot): boolean {
  return snapshot.pendingRevocation || isRevocationReasonCode(snapshot.issue?.reasonCode);
}

export function resolveStableViewKey(options: {
  readonly detailViewKey?: string | null;
  readonly snapshot?: NimiAppSessionSnapshot | null;
  readonly scope?: NimiAppScope | null;
}): string | null {
  const { detailViewKey, snapshot, scope } = options;
  const activeScope =
    scope !== undefined
      ? scope
      : snapshot?.runtime.status === 'connected'
        ? snapshot.runtime.scope
        : snapshot?.webView?.scope ?? null;
  return detailViewKey ?? snapshot?.webView?.viewKey ?? activeScope?.viewKey ?? null;
}

function sameView(
  current: NimiAppWebView | null,
  viewKey: string,
  scope: NimiAppScope | null,
): NimiAppWebView {
  if (current && current.viewKey === viewKey && current.scope === scope) {
    return current;
  }
  return { viewKey, scope };
}

function clearedState(
  state: WebSessionViewState,
  revoked: boolean,
  hadPrivateSession: boolean,
): WebSessionViewState {
  if (
    state.view === null &&
    state.revoked === revoked &&
    state.lastViewKey === null &&
    state.hadPrivateSession === hadPrivateSession
  ) {
    return state;
  }
  return { view: null, revoked, lastViewKey: null, hadPrivateSession };
}

export function applyRevokedEvent(state: WebSessionViewState): WebSessionViewState {
  return clearedState(state, true, false);
}

export function applyScopeChangeEvent(
  state: WebSessionViewState,
  detail: WebSessionScopeChangeDetail,
  snapshot: NimiAppSessionSnapshot,
): WebSessionViewState {
  // Check pendingRevocation and all 6 @nimiplatform/app-shell revocation reason codes FIRST.
  if (detail.reason === 'revoked' || isSnapshotRevoked(snapshot)) {
    return clearedState(state, true, false);
  }
  if (
    detail.reason === 'signed-out' ||
    (snapshot.identity.status === 'signed-out' &&
      snapshot.runtime.status === 'disconnected' &&
      snapshot.runtime.reason === 'signed-out')
  ) {
    // Explicit sign-out clears any prior revocation latch and drops account-scoped view state.
    return clearedState(state, false, false);
  }
  if (snapshot.identity.status === 'signed-out') {
    const unexpected = state.hadPrivateSession || state.view !== null;
    return clearedState(state, state.revoked || unexpected, false);
  }
  if (detail.reason === 'manual-disconnect' || detail.reason === 'session-changed') {
    return clearedState(state, state.revoked, state.hadPrivateSession);
  }
  if (snapshot.identity.status !== 'signed-in' || snapshot.runtime.status === 'unavailable') {
    return clearedState(state, state.revoked, state.hadPrivateSession);
  }

  if (detail.reason === 'transient-disconnect') {
    if (state.revoked || !detail.retained) {
      return clearedState(state, state.revoked, state.hadPrivateSession);
    }
    const retainedKey = resolveStableViewKey({
      detailViewKey: detail.viewKey,
      snapshot,
      scope: null,
    });
    if (!retainedKey || (state.lastViewKey !== null && state.lastViewKey !== retainedKey)) {
      return clearedState(state, false, state.hadPrivateSession);
    }
    const nextView = sameView(state.view, retainedKey, null);
    if (state.view === nextView && !state.revoked && state.lastViewKey === retainedKey) {
      return state;
    }
    return {
      view: nextView,
      revoked: false,
      lastViewKey: retainedKey,
      hadPrivateSession: state.hadPrivateSession,
    };
  }

  // reason === 'connected'
  const liveScope =
    detail.scope ??
    (snapshot.runtime.status === 'connected'
      ? snapshot.runtime.scope
      : snapshot.webView?.scope ?? null);
  const nextViewKey = resolveStableViewKey({
    detailViewKey: detail.viewKey,
    snapshot,
    scope: liveScope,
  });
  if (!liveScope || !nextViewKey || liveScope.signal.aborted) {
    return clearedState(state, state.revoked, state.hadPrivateSession);
  }
  const nextView = sameView(state.view, nextViewKey, liveScope);
  if (
    state.view === nextView &&
    !state.revoked &&
    state.lastViewKey === nextViewKey &&
    state.hadPrivateSession
  ) {
    return state;
  }
  return {
    view: nextView,
    revoked: false,
    lastViewKey: nextViewKey,
    hadPrivateSession: true,
  };
}

export function applySnapshotState(
  state: WebSessionViewState,
  snapshot: NimiAppSessionSnapshot,
): WebSessionViewState {
  // Check pendingRevocation and all 6 @nimiplatform/app-shell revocation reason codes FIRST.
  if (isSnapshotRevoked(snapshot)) {
    return clearedState(state, true, false);
  }
  // Explicit sign-out (including nimi:state-change-only after manual-disconnect or revoked)
  // clears the revocation latch and drops all private state.
  if (
    snapshot.identity.status === 'signed-out' &&
    snapshot.runtime.status === 'disconnected' &&
    snapshot.runtime.reason === 'signed-out'
  ) {
    return clearedState(state, false, false);
  }
  // Unexpected sign-out after a private session latches revocation.
  if (snapshot.identity.status === 'signed-out') {
    const unexpected = state.hadPrivateSession || state.view !== null;
    return clearedState(state, state.revoked || unexpected, false);
  }
  if (snapshot.identity.status !== 'signed-in') {
    return clearedState(state, state.revoked, state.hadPrivateSession);
  }
  if (snapshot.runtime.status === 'disconnected' && snapshot.runtime.reason) {
    const isSignedOut = snapshot.runtime.reason === 'signed-out';
    return clearedState(
      state,
      isSignedOut ? false : state.revoked,
      isSignedOut ? false : state.hadPrivateSession,
    );
  }
  if (snapshot.runtime.status === 'unavailable') {
    return clearedState(state, state.revoked, state.hadPrivateSession);
  }
  if (snapshot.runtime.status === 'connected') {
    const liveScope = snapshot.runtime.scope;
    if (liveScope.signal.aborted) {
      return clearedState(state, state.revoked, state.hadPrivateSession);
    }
    const viewKey = resolveStableViewKey({ snapshot, scope: liveScope });
    if (!viewKey) {
      return clearedState(state, state.revoked, state.hadPrivateSession);
    }
    const nextView = sameView(state.view, viewKey, liveScope);
    if (
      state.view === nextView &&
      !state.revoked &&
      state.lastViewKey === viewKey &&
      state.hadPrivateSession
    ) {
      return state;
    }
    return {
      view: nextView,
      revoked: false,
      lastViewKey: viewKey,
      hadPrivateSession: true,
    };
  }
  if (state.revoked) {
    return clearedState(state, true, false);
  }
  if (snapshot.webView) {
    const scope =
      snapshot.webView.scope && !snapshot.webView.scope.signal.aborted
        ? snapshot.webView.scope
        : null;
    const viewKey = resolveStableViewKey({ snapshot, scope });
    if (!viewKey) {
      return clearedState(state, false, state.hadPrivateSession);
    }
    if (state.lastViewKey !== null && state.lastViewKey !== viewKey && scope === null) {
      return clearedState(state, false, state.hadPrivateSession);
    }
    const nextView = sameView(state.view, viewKey, scope);
    const nextHadPrivate = state.hadPrivateSession || scope !== null;
    if (
      state.view === nextView &&
      !state.revoked &&
      state.lastViewKey === viewKey &&
      state.hadPrivateSession === nextHadPrivate
    ) {
      return state;
    }
    return {
      view: nextView,
      revoked: false,
      lastViewKey: viewKey,
      hadPrivateSession: nextHadPrivate,
    };
  }
  return clearedState(state, false, state.hadPrivateSession);
}
