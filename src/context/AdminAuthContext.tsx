import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  type AdminAction,
  type AdminModuleId,
  type AdminRole,
  type AdminUserView,
} from '../shared/adminRbac';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface MfaChallengeState {
  challengeId: string;
  enrollment: boolean;
  secret?: string;
  otpauthUri?: string;
  email: string;
}

interface SessionPayload {
  user: AdminUserView;
  csrfToken: string;
  modules: AdminModuleId[];
  actions: AdminAction[];
  session?: { id: string; expiresAt: string; mfaVerified: boolean };
  demoLoginEnabled?: boolean;
}

interface LoginPayload {
  mfaRequired?: boolean;
  enrollment?: boolean;
  challengeId?: string;
  secret?: string;
  otpauthUri?: string;
  message?: string;
}

interface ApiError extends Error {
  code?: string;
  status?: number;
}

interface AdminAuthValue {
  status: AuthStatus;
  user: AdminUserView | null;
  csrfToken: string | null;
  modules: AdminModuleId[];
  actions: AdminAction[];
  demoLoginEnabled: boolean;
  challenge: MfaChallengeState | null;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ mfaRequired: boolean }>;
  demoLogin: (role: AdminRole) => Promise<void>;
  verifyMfa: (code: string) => Promise<void>;
  cancelChallenge: () => void;
  logout: () => Promise<void>;
  can: (module: AdminModuleId, action: AdminAction) => boolean;
  authFetch: <T>(path: string, init?: RequestInit) => Promise<T>;
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

async function readResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let payload: Record<string, unknown> = {};
  if (text) {
    try {
      payload = JSON.parse(text) as Record<string, unknown>;
    } catch {
      payload = {};
    }
  }
  if (!response.ok) {
    const error = new Error(
      typeof payload.message === 'string' ? payload.message : 'The request could not be completed.'
    ) as ApiError;
    error.code = typeof payload.error === 'string' ? payload.error : undefined;
    error.status = response.status;
    throw error;
  }
  return payload as T;
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [demoLoginEnabled, setDemoLoginEnabled] = useState(false);
  const [challenge, setChallenge] = useState<MfaChallengeState | null>(null);

  const applySession = useCallback((payload: SessionPayload) => {
    setSession(payload);
    setStatus('authenticated');
    setChallenge(null);
    if (typeof payload.demoLoginEnabled === 'boolean') {
      setDemoLoginEnabled(payload.demoLoginEnabled);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/auth/status', {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const payload = await readResponse<{
        authenticated: boolean;
        demoLoginEnabled: boolean;
        user: AdminUserView | null;
        csrfToken: string | null;
      }>(response);
      setDemoLoginEnabled(payload.demoLoginEnabled);
      if (!payload.authenticated || !payload.user || !payload.csrfToken) {
        setSession(null);
        setStatus('anonymous');
        return;
      }
      const me = await readResponse<SessionPayload>(
        await fetch('/api/admin/auth/me', {
          credentials: 'include',
          headers: { Accept: 'application/json' },
        })
      );
      applySession({ ...me, demoLoginEnabled: payload.demoLoginEnabled });
    } catch {
      setSession(null);
      setStatus('anonymous');
    }
  }, [applySession]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const payload = await readResponse<LoginPayload>(
        await fetch('/api/admin/auth/login', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ email, password }),
        })
      );
      if (payload.mfaRequired && payload.challengeId) {
        setChallenge({
          challengeId: payload.challengeId,
          enrollment: Boolean(payload.enrollment),
          secret: payload.secret,
          otpauthUri: payload.otpauthUri,
          email,
        });
        return { mfaRequired: true };
      }
      await refresh();
      return { mfaRequired: false };
    },
    [refresh]
  );

  const demoLogin = useCallback(
    async (role: AdminRole) => {
      const payload = await readResponse<SessionPayload & { demo?: boolean }>(
        await fetch('/api/admin/auth/demo', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ role }),
        })
      );
      await refresh();
    },
    [refresh]
  );

  const verifyMfa = useCallback(
    async (code: string) => {
      if (!challenge) throw new Error('No verification is in progress.');
      const payload = await readResponse<SessionPayload>(
        await fetch('/api/admin/auth/mfa/verify', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ challengeId: challenge.challengeId, code }),
        })
      );
      await refresh();
    },
    [refresh, challenge]
  );

  const cancelChallenge = useCallback(() => setChallenge(null), []);

  const logout = useCallback(async () => {
    await fetch('/api/admin/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    }).catch(() => undefined);
    setSession(null);
    setChallenge(null);
    setStatus('anonymous');
  }, []);

  const can = useCallback(
    (module: AdminModuleId, action: AdminAction) => {
      if (!session) return false;
      const modules = session.modules.length ? session.modules : (['overview'] as AdminModuleId[]);
      const actions = session.actions.length ? session.actions : (['view'] as AdminAction[]);
      return modules.includes(module) && actions.includes(action);
    },
    [session]
  );

  const authFetch = useCallback(
    async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
      const method = (init.method ?? 'GET').toUpperCase();
      const headers = new Headers(init.headers);
      headers.set('Accept', 'application/json');
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (method !== 'GET' && session?.csrfToken) {
        headers.set('X-CSRF-Token', session.csrfToken);
      }
      return readResponse<T>(
        await fetch(path, { ...init, method, headers, credentials: 'include' })
      );
    },
    [session?.csrfToken]
  );

  const value = useMemo<AdminAuthValue>(
    () => ({
      status,
      user: session?.user ?? null,
      csrfToken: session?.csrfToken ?? null,
      modules: session?.modules ?? [],
      actions: session?.actions ?? [],
      demoLoginEnabled,
      challenge,
      refresh,
      login,
      demoLogin,
      verifyMfa,
      cancelChallenge,
      logout,
      can,
      authFetch,
    }),
    [
      status,
      session,
      demoLoginEnabled,
      challenge,
      refresh,
      login,
      demoLogin,
      verifyMfa,
      cancelChallenge,
      logout,
      can,
      authFetch,
    ]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
};

export function useAdminAuth(): AdminAuthValue {
  const context = useContext(AdminAuthContext);
  if (!context) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return context;
}
