import type express from 'express';
import {
  ADMIN_ACTIONS,
  ADMIN_MODULES,
  ADMIN_ROLE_LABELS,
  ADMIN_ROLES,
  isAdminAction,
  isAdminModule,
  isAdminRole,
  type AdminAction,
  type AdminModuleId,
  type AdminRole,
  type AdminUserView,
  actionsForRole,
  modulesForRole,
} from '../shared/adminRbac';
import {
  ADMIN_SESSION_COOKIE,
  clearedSessionCookie,
  getPrincipal,
  getSessionPrincipal,
  hasAdminPermission,
  isDemoMutation,
  isValidCsrf,
  sessionCookie,
  type AdminPrincipal,
} from './adminAuth';
import {
  consumeMfaChallenge,
  createMfaChallenge,
  createSession,
  createUser,
  enableUserMfa,
  findUserByEmail,
  findUserById,
  getMfaChallenge,
  incrementMfaChallengeAttempt,
  isAccountLocked,
  isDemoLoginEnabled,
  listAdminAuditLogs,
  listLoginHistory,
  listUsers,
  markLoginSuccess,
  recordAudit,
  recordLoginAttempt,
  registerFailedAttempt,
  revokeAllUserSessions,
  revokeSession,
  seedAdminAccounts,
  toAdminUserView,
  updateUser,
  verifyAuditChain,
} from './adminStore';
import {
  hashValue,
  randomToken,
  totpUri,
  verifyPassword,
  verifyTotp,
} from './security';

type Request = express.Request;
type Response = express.Response;
type NextFunction = express.NextFunction;

interface RateBucket {
  count: number;
  resetAt: number;
}

const loginBuckets = new Map<string, RateBucket>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 12;

function clientKey(req: Request, suffix: string): string {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return `${hashValue(ip)}:${suffix}`;
}

function rateLimited(req: Request, suffix: string): boolean {
  const key = clientKey(req, suffix);
  const now = Date.now();
  const bucket = loginBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    loginBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    if (loginBuckets.size > 1000) {
      for (const [entryKey, entry] of loginBuckets) {
        if (entry.resetAt <= now) loginBuckets.delete(entryKey);
      }
    }
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT;
}

function body(req: Request): Record<string, unknown> {
  return req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
}

function text(value: unknown, max = 200): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

function actorFrom(principal: AdminPrincipal) {
  if (principal.kind === 'token') {
    return {
      id: null as string | null,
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

function requestMetadata(req: Request): { ipHash: string; userAgentHash: string } {
  return {
    ipHash: hashValue(req.ip || req.socket.remoteAddress || 'unknown'),
    userAgentHash: hashValue(req.header('user-agent') || 'unknown'),
  };
}

function issueSession(
  res: Response,
  req: Request,
  user: ReturnType<typeof findUserById>,
  isProduction: boolean
): { csrfToken: string; user: AdminUserView } {
  if (!user) throw new Error('Cannot issue session for missing user');
  const token = randomToken(32);
  const metadata = requestMetadata(req);
  const session = createSession({
    userId: user.id,
    token,
    ip: req.ip || req.socket.remoteAddress,
    userAgent: req.header('user-agent'),
    mfaVerified: true,
  });
  res.setHeader(
    'Set-Cookie',
    sessionCookie(session, token, isProduction || process.env.ADMIN_COOKIE_SECURE === 'true')
  );
  markLoginSuccess(user.id);
  recordLoginAttempt({
    userId: user.id,
    email: user.email,
    outcome: 'success',
    reason: user.isDemo ? 'Demo one-tap authentication' : 'Password and MFA verified',
    ...metadata,
  });
  recordAudit({
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: user.isDemo ? 'demo_admin_login' : 'admin_login',
    entityType: 'admin_session',
    entityId: session.id,
    details: user.isDemo ? `Demo ${user.role} session` : 'Authenticated admin session created',
    severity: user.isDemo ? 'warning' : 'info',
    isDemo: user.isDemo,
  });
  return { csrfToken: session.csrfToken, user: toAdminUserView(user) };
}

function requirePrincipal(req: Request, res: Response, next: NextFunction): void {
  const principal = getPrincipal(req);
  if (!principal) {
    res.status(401).json({ error: 'AUTHENTICATION_REQUIRED', message: 'Sign in to continue.' });
    return;
  }
  (req as Request & { adminPrincipal?: AdminPrincipal }).adminPrincipal = principal;
  next();
}

function requirePermission(module: AdminModuleId, action: AdminAction) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const principal = getPrincipal(req);
    if (!principal) {
      res.status(401).json({ error: 'AUTHENTICATION_REQUIRED', message: 'Sign in to continue.' });
      return;
    }
    if (!hasAdminPermission(principal, module, action)) {
      res.status(403).json({
        error: 'INSUFFICIENT_PERMISSION',
        message: `Missing ${action} permission for ${module}.`,
      });
      return;
    }
    if (req.method !== 'GET' && !isValidCsrf(principal, req)) {
      res.status(403).json({ error: 'INVALID_CSRF_TOKEN', message: 'Security token mismatch.' });
      return;
    }
    if (req.method !== 'GET' && isDemoMutation(principal)) {
      res.status(403).json({
        error: 'DEMO_READ_ONLY',
        message: 'Demo administrators have read-only access. No transactions are performed.',
      });
      return;
    }
    (req as Request & { adminPrincipal?: AdminPrincipal }).adminPrincipal = principal;
    next();
  };
}

function validGrants(
  permissions: unknown,
  modules: unknown,
  role: AdminRole
): { permissions: AdminAction[]; modules: AdminModuleId[] } | null {
  const permissionList = permissions == null ? actionsForRole(role) : permissions;
  const moduleList = modules == null ? modulesForRole(role) : modules;
  if (!Array.isArray(permissionList) || !Array.isArray(moduleList)) return null;
  if (!permissionList.every(isAdminAction) || !moduleList.every(isAdminModule)) return null;
  const roleActions = new Set(actionsForRole(role));
  const roleModules = new Set(modulesForRole(role));
  if (!permissionList.every((item) => roleActions.has(item))) return null;
  if (!moduleList.every((item) => roleModules.has(item))) return null;
  return {
    permissions: Array.from(new Set(permissionList)) as AdminAction[],
    modules: Array.from(new Set(moduleList)) as AdminModuleId[],
  };
}

function uniqueSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

export function registerAdminRoutes(app: express.Express, isProduction: boolean): void {
  seedAdminAccounts();

  app.get('/api/admin/auth/status', (req, res) => {
    const session = getSessionPrincipal(req);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      authenticated: Boolean(session),
      demoLoginEnabled: isDemoLoginEnabled(),
      user: session ? toAdminUserView(session.user) : null,
      csrfToken: session?.csrfToken ?? null,
    });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    if (rateLimited(req, 'login')) {
      res.status(429).json({ error: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' });
      return;
    }
    const payload = body(req);
    const email = text(payload.email, 200)?.toLowerCase();
    const password = typeof payload.password === 'string' ? payload.password : '';
    const metadata = requestMetadata(req);
    if (!email || !password || password.length > 200) {
      res.status(400).json({ error: 'INVALID_CREDENTIALS', message: 'Email and password required.' });
      return;
    }
    const user = findUserByEmail(email);
    if (!user) {
      recordLoginAttempt({
        userId: null,
        email,
        outcome: 'failed',
        reason: 'Unknown administrator',
        ...metadata,
      });
      recordAudit({
        action: 'admin_login_failed',
        entityType: 'admin_auth',
        entityId: email,
        details: 'Unknown administrator',
        severity: 'warning',
      });
      res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' });
      return;
    }
    if (user.isDemo) {
      res.status(403).json({
        error: 'DEMO_USE_ONE_TAP',
        message: 'Demo accounts authenticate through the one-tap demo controls only.',
      });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ error: 'ACCOUNT_DISABLED', message: 'This account is disabled.' });
      return;
    }
    if (isAccountLocked(user)) {
      res.status(423).json({ error: 'ACCOUNT_LOCKED', message: 'Account temporarily locked.' });
      return;
    }
    if (!verifyPassword(password, user.passwordHash)) {
      registerFailedAttempt(user);
      recordLoginAttempt({
        userId: user.id,
        email,
        outcome: 'failed',
        reason: 'Incorrect password',
        ...metadata,
      });
      recordAudit({
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        action: 'admin_login_failed',
        entityType: 'admin_auth',
        entityId: user.id,
        details: 'Incorrect password',
        severity: 'warning',
      });
      res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' });
      return;
    }

    const challenge = createMfaChallenge(user, !user.mfaEnabled);
    recordLoginAttempt({
      userId: user.id,
      email,
      outcome: user.mfaEnabled ? 'mfa_required' : 'mfa_required',
      reason: user.mfaEnabled ? 'MFA verification required' : 'MFA enrollment required',
      ...metadata,
    });
    recordAudit({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: user.mfaEnabled ? 'admin_mfa_challenge' : 'admin_mfa_enrollment_required',
      entityType: 'admin_auth',
      entityId: user.id,
      details: 'Password verified; second factor required before session issue.',
      severity: 'warning',
    });
    res.json({
      mfaRequired: true,
      enrollment: !user.mfaEnabled,
      challengeId: challenge.id,
      secret: !user.mfaEnabled ? challenge.secret : undefined,
      otpauthUri: !user.mfaEnabled ? totpUri(challenge.secret, user.email) : undefined,
      message: user.mfaEnabled
        ? 'Enter your six-digit authenticator code.'
        : 'Enrol an authenticator app to secure this administrator account.',
    });
  });

  app.post('/api/admin/auth/demo', (req, res) => {
    if (!isDemoLoginEnabled()) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Demo access is disabled.' });
      return;
    }
    if (rateLimited(req, 'demo')) {
      res.status(429).json({ error: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' });
      return;
    }
    const requestedRole = text(body(req).role, 40);
    const role = ADMIN_ROLES.find((item) => item === requestedRole);
    if (!role) {
      res.status(400).json({ error: 'INVALID_ROLE', message: 'Unsupported demo role.' });
      return;
    }
    const email = {
      SUPER_ADMIN: 'superadmin.demo@atelier.local',
      FINANCE_ADMIN: 'finance.demo@atelier.local',
      MODERATOR: 'moderator.demo@atelier.local',
      CUSTOMER_CARE_ADMIN: 'customercare.demo@atelier.local',
    }[role];
    const user = findUserByEmail(email);
    if (!user?.isDemo || user.role !== role || !user.isActive) {
      res.status(503).json({ error: 'DEMO_NOT_READY', message: 'Demo administrator is unavailable.' });
      return;
    }
    const result = issueSession(res, req, user, isProduction);
    res.json({
      ...result,
      demo: true,
      role,
      roleLabel: ADMIN_ROLE_LABELS[role],
      message: `Signed in as ${ADMIN_ROLE_LABELS[role]} demo.`,
    });
  });

  app.post('/api/admin/auth/mfa/verify', (req, res) => {
    if (rateLimited(req, 'mfa')) {
      res.status(429).json({ error: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' });
      return;
    }
    const payload = body(req);
    const challengeId = text(payload.challengeId, 120);
    const code = typeof payload.code === 'string' ? payload.code.trim() : '';
    if (!challengeId || !/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'INVALID_MFA', message: 'A six-digit code is required.' });
      return;
    }
    const challenge = getMfaChallenge(challengeId);
    if (!challenge) {
      res.status(410).json({ error: 'CHALLENGE_EXPIRED', message: 'Verification expired. Sign in again.' });
      return;
    }
    if (challenge.attempts >= 5) {
      consumeMfaChallenge(challengeId);
      res.status(429).json({ error: 'MFA_LOCKED', message: 'Too many code attempts. Sign in again.' });
      return;
    }
    if (!verifyTotp(challenge.secret, code)) {
      incrementMfaChallengeAttempt(challengeId);
      recordLoginAttempt({
        userId: challenge.userId,
        email: findUserById(challenge.userId)?.email ?? 'unknown@atelier.local',
        outcome: 'mfa_failed',
        reason: 'Invalid authenticator code',
        ...requestMetadata(req),
      });
      res.status(401).json({ error: 'INVALID_MFA', message: 'Authenticator code is invalid.' });
      return;
    }
    consumeMfaChallenge(challengeId);
    if (challenge.enrollment) {
      enableUserMfa(challenge.userId, challenge.secret);
      recordAudit({
        actorId: challenge.userId,
        actorName: findUserById(challenge.userId)?.name ?? 'administrator',
        actorRole: findUserById(challenge.userId)?.role ?? 'unknown',
        action: 'admin_mfa_enabled',
        entityType: 'admin_auth',
        entityId: challenge.userId,
        details: 'Authenticator enrollment completed.',
        severity: 'warning',
      });
    }
    const user = findUserById(challenge.userId);
    if (!user?.isActive || user.isDemo) {
      res.status(403).json({ error: 'ACCOUNT_UNAVAILABLE', message: 'Account is unavailable.' });
      return;
    }
    const result = issueSession(res, req, user, isProduction);
    res.json({ ...result, mfaVerified: true });
  });

  app.get('/api/admin/auth/me', requirePrincipal, (req, res) => {
    const principal = (req as Request & { adminPrincipal: AdminPrincipal }).adminPrincipal;
    if (principal.kind !== 'session') {
      res.status(400).json({ error: 'SESSION_ONLY', message: 'This endpoint requires a browser session.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      user: toAdminUserView(principal.user),
      csrfToken: principal.csrfToken,
      demoLoginEnabled: isDemoLoginEnabled(),
      modules: principal.modules,
      actions: principal.actions,
      session: {
        id: principal.session.id,
        expiresAt: principal.session.expiresAt,
        mfaVerified: principal.mfaVerified,
      },
    });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    const principal = getSessionPrincipal(req);
    if (principal) {
      revokeSession(principal.session.id);
      recordAudit({
        actorId: principal.user.id,
        actorName: principal.user.name,
        actorRole: principal.user.role,
        action: 'admin_logout',
        entityType: 'admin_session',
        entityId: principal.session.id,
        details: 'Administrator signed out.',
        isDemo: principal.user.isDemo,
      });
    }
    res.setHeader(
      'Set-Cookie',
      clearedSessionCookie(isProduction || process.env.ADMIN_COOKIE_SECURE === 'true')
    );
    res.json({ signedOut: true });
  });

  app.get('/api/admin/users', requirePermission('staff', 'view'), (_req, res) => {
    res.json({
      users: listUsers().map(toAdminUserView),
      roles: ADMIN_ROLES,
      actions: ADMIN_ACTIONS,
      modules: ADMIN_MODULES,
    });
  });

  app.post('/api/admin/users', requirePermission('staff', 'create'), (req, res) => {
    const payload = body(req);
    const name = text(payload.name, 120);
    const email = text(payload.email, 200)?.toLowerCase();
    const role = text(payload.role, 40);
    const department = text(payload.department, 80);
    const password = typeof payload.password === 'string' ? payload.password : '';
    if (!name || !email || !isAdminRole(role) || !department || password.length < 12) {
      res.status(400).json({
        error: 'INVALID_ADMIN',
        message: 'Name, email, role, department and a password of at least 12 characters are required.',
      });
      return;
    }
    if (findUserByEmail(email)) {
      res.status(409).json({ error: 'EMAIL_EXISTS', message: 'An administrator with that email exists.' });
      return;
    }
    const grants = validGrants(payload.permissions, payload.modules, role);
    if (!grants) {
      res.status(400).json({ error: 'INVALID_GRANTS', message: 'Permissions must be valid for the role.' });
      return;
    }
    const user = createUser({
      name,
      email,
      role,
      department,
      password,
      permissions: grants.permissions,
      modules: grants.modules,
    });
    const principal = (req as Request & { adminPrincipal: AdminPrincipal }).adminPrincipal;
    const actor = actorFrom(principal);
    recordAudit({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'admin_user_created',
      entityType: 'admin_user',
      entityId: user.id,
      details: `${role} administrator ${email} created`,
      severity: 'warning',
      isDemo: actor.isDemo,
    });
    res.status(201).json({ user: toAdminUserView(user) });
  });

  app.patch('/api/admin/users/:id', requirePermission('staff', 'edit'), (req, res) => {
    const id = String(req.params.id ?? '');
    const existing = findUserById(id);
    if (!existing) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Administrator not found.' });
      return;
    }
    const payload = body(req);
    const role = payload.role == null ? existing.role : text(payload.role, 40);
    if (!role || !isAdminRole(role)) {
      res.status(400).json({ error: 'INVALID_ROLE', message: 'Unsupported role.' });
      return;
    }
    const grants = validGrants(
      payload.permissions ?? existing.permissions,
      payload.modules ?? existing.modules,
      role
    );
    if (!grants) {
      res.status(400).json({ error: 'INVALID_GRANTS', message: 'Permissions must be valid for the role.' });
      return;
    }
    const password = typeof payload.password === 'string' ? payload.password : '';
    if (password && password.length < 12) {
      res.status(400).json({ error: 'WEAK_PASSWORD', message: 'Password must be at least 12 characters.' });
      return;
    }
    if (payload.mfaEnabled === true) {
      res.status(400).json({
        error: 'MFA_ENROLLMENT_REQUIRED',
        message: 'MFA can only be enabled by completing authenticator enrolment at sign-in.',
      });
      return;
    }
    const updated = updateUser(id, {
      name: text(payload.name, 120) || undefined,
      role,
      department: text(payload.department, 80) || undefined,
      permissions: grants.permissions,
      modules: grants.modules,
      isActive: typeof payload.isActive === 'boolean' ? payload.isActive : undefined,
      mfaEnabled: payload.mfaEnabled === false ? false : password ? false : undefined,
      password: password || undefined,
    });
    if (password) revokeAllUserSessions(id);
    if (typeof payload.isActive === 'boolean' && !payload.isActive) revokeAllUserSessions(id);
    if (role !== existing.role || JSON.stringify(grants) !== JSON.stringify({
      permissions: existing.permissions,
      modules: existing.modules,
    })) {
      revokeAllUserSessions(id);
    }
    const principal = (req as Request & { adminPrincipal: AdminPrincipal }).adminPrincipal;
    const actor = actorFrom(principal);
    recordAudit({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'admin_user_updated',
      entityType: 'admin_user',
      entityId: id,
      details: `${password ? 'Password reset; ' : ''}Role ${existing.role} -> ${role}; active=${updated?.isActive}; mfa=${updated?.mfaEnabled}`,
      severity: 'warning',
      isDemo: actor.isDemo,
    });
    res.json({ user: updated ? toAdminUserView(updated) : null });
  });

  app.post('/api/admin/users/:id/revoke-sessions', requirePermission('staff', 'edit'), (req, res) => {
    const id = String(req.params.id ?? '');
    if (!findUserById(id)) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Administrator not found.' });
      return;
    }
    const count = revokeAllUserSessions(id);
    const principal = (req as Request & { adminPrincipal: AdminPrincipal }).adminPrincipal;
    const actor = actorFrom(principal);
    recordAudit({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'admin_sessions_revoked',
      entityType: 'admin_user',
      entityId: id,
      details: `${count} active session(s) revoked`,
      severity: 'critical',
      isDemo: actor.isDemo,
    });
    res.json({ revoked: count });
  });

  app.get('/api/admin/users/:id/activity', requirePermission('audit', 'view'), (req, res) => {
    const id = String(req.params.id ?? '');
    const audit = listAdminAuditLogs(1000).filter((entry) => entry.actorId === id);
    const logins = listLoginHistory(500).filter(
      (entry) => String(entry.user_id ?? '') === id
    );
    const principal = (req as Request & { adminPrincipal: AdminPrincipal }).adminPrincipal;
    const actor = actorFrom(principal);
    recordAudit({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'sensitive_record_access',
      entityType: 'admin_user_activity',
      entityId: id,
      details: 'Administrator login and audit history viewed',
      severity: 'warning',
      isDemo: actor.isDemo,
    });
    res.json({ audit, logins });
  });

  app.get('/api/admin/audit', requirePermission('audit', 'view'), (req, res) => {
    const raw = Number(req.query.limit);
    const limit = Number.isFinite(raw) ? Math.min(1000, Math.max(1, Math.floor(raw))) : 200;
    const entries = listAdminAuditLogs(limit);
    res.json({
      entries,
      chainValid: verifyAuditChain(),
    });
  });

  app.get('/api/admin/login-history', requirePermission('audit', 'view'), (req, res) => {
    const raw = Number(req.query.limit);
    const limit = Number.isFinite(raw) ? Math.min(500, Math.max(1, Math.floor(raw))) : 100;
    res.json({ entries: listLoginHistory(limit) });
  });
}

export { ADMIN_SESSION_COOKIE, uniqueSlug };
