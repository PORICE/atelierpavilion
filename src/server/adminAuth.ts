import type express from 'express';
import {
  type AdminAction,
  type AdminModuleId,
  type AdminRole,
  roleCanAccessModule,
  roleCanPerformAction,
  tokenScopeRole,
} from '../shared/adminRbac';
import {
  findSession,
  findUserById,
  type AdminSessionRecord,
  type AdminUserRecord,
} from './adminStore';
import { parseCookieHeader, safeEqualString } from './security';

export const ADMIN_SESSION_COOKIE = 'ap_admin_session';

type TokenScope = 'admin' | 'finance' | 'operations';

export interface SessionPrincipal {
  kind: 'session';
  user: AdminUserRecord;
  session: AdminSessionRecord;
  role: AdminRole;
  modules: AdminModuleId[];
  actions: AdminAction[];
  mfaVerified: boolean;
  isDemo: boolean;
  csrfToken: string;
}

export interface TokenPrincipal {
  kind: 'token';
  scope: TokenScope;
  role: AdminRole;
  modules: AdminModuleId[];
  actions: AdminAction[];
  mfaVerified: true;
  isDemo: false;
  csrfToken: null;
}

export type AdminPrincipal = SessionPrincipal | TokenPrincipal;

function sessionRoles(user: AdminUserRecord): { modules: AdminModuleId[]; actions: AdminAction[] } {
  const modules = (user.modules.length ? user.modules : (['overview'] as AdminModuleId[])).filter(
    (module) => roleCanAccessModule(user.role, module)
  );
  const actions = (user.permissions.length ? user.permissions : (['view'] as AdminAction[])).filter(
    (action) => roleCanPerformAction(user.role, action)
  );
  return { modules, actions };
}

function tokenPolicy(scope: TokenScope): { role: AdminRole; modules: AdminModuleId[]; actions: AdminAction[] } {
  const role = tokenScopeRole(scope);
  if (scope === 'admin') {
    return { role, modules: [], actions: [] };
  }
  if (scope === 'finance') {
    return {
      role: 'FINANCE_ADMIN',
      modules: ['overview', 'suppliers', 'subscriptions', 'finance', 'transactions', 'refunds', 'supplier_payouts', 'analytics', 'audit', 'legal'],
      actions: ['view', 'edit', 'approve', 'reject', 'refund', 'payout', 'export'],
    };
  }
  return {
    role: 'SUPER_ADMIN',
    modules: ['overview', 'suppliers', 'listings', 'categories', 'moderation', 'verification', 'staff', 'roles', 'audit', 'settings'],
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'configure', 'export'],
  };
}

export function getTokenScope(req: express.Request): TokenScope | null {
  const header = req.headers['x-platform-admin-token'];
  if (typeof header !== 'string' || !header.trim()) return null;
  const token = header.trim();
  const matches = (
    expected: string | undefined,
    scope: TokenScope
  ): TokenScope | null => {
    if (!expected?.trim()) return null;
    return safeEqualString(expected.trim(), token) ? scope : null;
  };
  return (
    matches(process.env.PLATFORM_ADMIN_TOKEN, 'admin') ??
    matches(process.env.PLATFORM_FINANCE_TOKEN, 'finance') ??
    matches(process.env.PLATFORM_OPERATIONS_TOKEN, 'operations')
  );
}

export function getSessionPrincipal(req: express.Request): SessionPrincipal | null {
  const cookie = parseCookieHeader(req.headers.cookie)[ADMIN_SESSION_COOKIE];
  if (!cookie) return null;
  const separator = cookie.indexOf('.');
  if (separator < 1) return null;
  const sessionId = cookie.slice(0, separator);
  const token = cookie.slice(separator + 1);
  if (!token) return null;

  const session = findSession(sessionId, token);
  if (!session || session.revokedAt) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) return null;
  const user = findUserById(session.userId);
  if (!user?.isActive) return null;

  const policy = sessionRoles(user);
  return {
    kind: 'session',
    user,
    session,
    role: user.role,
    modules: policy.modules,
    actions: policy.actions,
    mfaVerified: Boolean(session.mfaVerifiedAt) || user.isDemo,
    isDemo: user.isDemo,
    csrfToken: session.csrfToken,
  };
}

export function getPrincipal(req: express.Request): AdminPrincipal | null {
  const sessionPrincipal = getSessionPrincipal(req);
  if (sessionPrincipal) return sessionPrincipal;
  const scope = getTokenScope(req);
  if (!scope) return null;
  const policy = tokenPolicy(scope);
  return {
    kind: 'token',
    scope,
    role: policy.role,
    modules: policy.modules,
    actions: policy.actions,
    mfaVerified: true,
    isDemo: false,
    csrfToken: null,
  };
}

export function hasAdminPermission(
  principal: AdminPrincipal,
  module: AdminModuleId,
  action: AdminAction
): boolean {
  if (!roleCanAccessModule(principal.role, module)) return false;
  if (!roleCanPerformAction(principal.role, action)) return false;
  if (principal.kind === 'token') {
    const moduleAllowed = principal.modules.length === 0 || principal.modules.includes(module);
    const actionAllowed = principal.actions.length === 0 || principal.actions.includes(action);
    return moduleAllowed && actionAllowed;
  }
  return principal.modules.includes(module) && principal.actions.includes(action);
}

export function principalActor(principal: AdminPrincipal): {
  id: string | null;
  name: string;
  role: string;
  isDemo: boolean;
} {
  if (principal.kind === 'token') {
    return {
      id: null,
      name: `platform_${principal.scope}_token`,
      role: principal.role,
      isDemo: false,
    };
  }
  return {
    id: principal.user.id,
    name: principal.user.name,
    role: principal.user.role,
    isDemo: principal.user.isDemo,
  };
}

export function isValidCsrf(principal: AdminPrincipal, req: express.Request): boolean {
  if (principal.kind === 'token') return true;
  const provided = req.header('x-csrf-token');
  return Boolean(provided && safeEqualString(principal.csrfToken, provided));
}

export function isDemoMutation(principal: AdminPrincipal): boolean {
  return principal.isDemo;
}

export function sessionCookie(
  session: AdminSessionRecord,
  token: string,
  secure: boolean
): string {
  const parts = [
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(`${session.id}.${token}`)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${Math.max(1, Math.floor((new Date(session.expiresAt).getTime() - Date.now()) / 1000))}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearedSessionCookie(secure: boolean): string {
  const parts = [
    `${ADMIN_SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
