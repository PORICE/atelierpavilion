import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  ADMIN_ROLE_LABELS,
  actionsForRole,
  modulesForRole,
  type AdminAction,
  type AdminModuleId,
  type AdminRole,
  type AdminUserView,
  isAdminRole,
} from '../shared/adminRbac';
import {
  generateTotpSecret,
  hashPassword,
  hashValue,
  maskEmail,
  randomToken,
} from './security';

export interface AdminUserRecord {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  department: string;
  permissions: AdminAction[];
  modules: AdminModuleId[];
  passwordHash: string;
  mfaSecret: string | null;
  mfaEnabled: boolean;
  isActive: boolean;
  isDemo: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  failedAttempts: number;
  lockedUntil: string | null;
}

export interface AdminSessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  csrfToken: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  mfaVerifiedAt: string | null;
  ipHash: string | null;
  userAgentHash: string | null;
}

export interface AdminAuditRecord {
  id: string;
  at: string;
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  severity: 'info' | 'warning' | 'critical';
  isDemo: boolean;
  hash: string;
  prevHash: string;
}

export interface MfaChallenge {
  id: string;
  userId: string;
  secret: string;
  enrollment: boolean;
  expiresAt: number;
  attempts: number;
}

const DB_PATH = path.resolve(
  process.env.AP_DB_PATH ?? path.resolve(process.cwd(), 'data', 'atelier-pavilion.db')
);
const SESSION_TTL_HOURS = readPositiveInt(process.env.ADMIN_SESSION_TTL_HOURS, 8);
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

let database: DatabaseSync | null = null;
const mfaChallenges = new Map<string, MfaChallenge>();

function readPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export function isDemoLoginEnabled(): boolean {
  const explicit = process.env.ENABLE_ADMIN_DEMO_LOGIN?.trim().toLowerCase();
  if (explicit === 'true') return true;
  if (explicit === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

export function getDatabase(): DatabaseSync {
  if (database) return database;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL,
      permissions TEXT NOT NULL,
      modules TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      mfa_secret TEXT,
      mfa_enabled INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_login_at TEXT,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      csrf_token TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      mfa_verified_at TEXT,
      ip_hash TEXT,
      user_agent_hash TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions(user_id);

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL UNIQUE,
      at TEXT NOT NULL,
      actor_id TEXT,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details TEXT NOT NULL,
      severity TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      hash TEXT NOT NULL,
      prev_hash TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_admin_audit_at ON admin_audit_logs(at DESC);

    CREATE TABLE IF NOT EXISTS admin_login_history (
      id TEXT PRIMARY KEY,
      at TEXT NOT NULL,
      user_id TEXT,
      email_masked TEXT NOT NULL,
      outcome TEXT NOT NULL,
      reason TEXT NOT NULL,
      ip_hash TEXT,
      user_agent_hash TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_admin_login_at ON admin_login_history(at DESC);
  `);
  database = db;
  return db;
}

export function closeDatabase(): void {
  if (database) {
    database.close();
    database = null;
  }
  mfaChallenges.clear();
}

function parseJsonArray<T>(value: unknown): T[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function toUserRecord(row: Record<string, unknown>): AdminUserRecord {
  const role = isAdminRole(row.role) ? row.role : 'CUSTOMER_CARE_ADMIN';
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role,
    department: String(row.department),
    permissions: parseJsonArray<AdminAction>(row.permissions),
    modules: parseJsonArray<AdminModuleId>(row.modules),
    passwordHash: String(row.password_hash ?? ''),
    mfaSecret: row.mfa_secret == null ? null : String(row.mfa_secret),
    mfaEnabled: Number(row.mfa_enabled) === 1,
    isActive: Number(row.is_active) === 1,
    isDemo: Number(row.is_demo) === 1,
    createdAt: String(row.created_at),
    lastLoginAt: row.last_login_at == null ? null : String(row.last_login_at),
    failedAttempts: Number(row.failed_attempts ?? 0),
    lockedUntil: row.locked_until == null ? null : String(row.locked_until),
  };
}

function toSessionRecord(row: Record<string, unknown>): AdminSessionRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    tokenHash: String(row.token_hash),
    csrfToken: String(row.csrf_token),
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
    revokedAt: row.revoked_at == null ? null : String(row.revoked_at),
    mfaVerifiedAt: row.mfa_verified_at == null ? null : String(row.mfa_verified_at),
    ipHash: row.ip_hash == null ? null : String(row.ip_hash),
    userAgentHash: row.user_agent_hash == null ? null : String(row.user_agent_hash),
  };
}

export function toAdminUserView(record: AdminUserRecord): AdminUserView {
  return {
    id: record.id,
    email: record.email,
    name: record.name,
    role: record.role,
    department: record.department,
    permissions: record.permissions.length ? record.permissions : actionsForRole(record.role),
    modules: record.modules.length ? record.modules : modulesForRole(record.role),
    isActive: record.isActive,
    isDemo: record.isDemo,
    mfaEnabled: record.mfaEnabled,
    createdAt: record.createdAt,
    lastLoginAt: record.lastLoginAt,
  };
}

export function findUserByEmail(email: string): AdminUserRecord | null {
  const row = getDatabase()
    .prepare('SELECT * FROM admin_users WHERE email = ? COLLATE NOCASE')
    .get(email.trim()) as Record<string, unknown> | undefined;
  return row ? toUserRecord(row) : null;
}

export function findUserById(id: string): AdminUserRecord | null {
  const row = getDatabase().prepare('SELECT * FROM admin_users WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? toUserRecord(row) : null;
}

export function listUsers(): AdminUserRecord[] {
  const rows = getDatabase()
    .prepare('SELECT * FROM admin_users ORDER BY is_demo ASC, role ASC, name ASC')
    .all() as Record<string, unknown>[];
  return rows.map(toUserRecord);
}

interface CreateUserInput {
  email: string;
  name: string;
  role: AdminRole;
  department: string;
  password: string;
  isDemo?: boolean;
  mfaEnabled?: boolean;
  mfaSecret?: string | null;
  permissions?: AdminAction[];
  modules?: AdminModuleId[];
}

export function createUser(input: CreateUserInput): AdminUserRecord {
  const now = new Date().toISOString();
  const id = `admin_${randomToken(12)}`;
  getDatabase()
    .prepare(`
      INSERT INTO admin_users (
        id, email, name, role, department, permissions, modules, password_hash,
        mfa_secret, mfa_enabled, is_active, is_demo, created_at, failed_attempts
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 0)
    `)
    .run(
      id,
      input.email.trim().toLowerCase(),
      input.name.trim(),
      input.role,
      input.department,
      JSON.stringify(input.permissions ?? actionsForRole(input.role)),
      JSON.stringify(input.modules ?? modulesForRole(input.role)),
      hashPassword(input.password),
      input.mfaSecret ?? null,
      input.mfaEnabled ? 1 : 0,
      input.isDemo ? 1 : 0,
      now
    );
  return findUserById(id)!;
}

export function updateUser(
  id: string,
  patch: Partial<{
    name: string;
    role: AdminRole;
    department: string;
    permissions: AdminAction[];
    modules: AdminModuleId[];
    isActive: boolean;
    mfaEnabled: boolean;
    password: string;
  }>
): AdminUserRecord | null {
  const current = findUserById(id);
  if (!current) return null;
  const role = patch.role ?? current.role;
  getDatabase()
    .prepare(`
      UPDATE admin_users SET
        name = ?, role = ?, department = ?, permissions = ?, modules = ?,
        is_active = ?, mfa_enabled = ?, password_hash = ?
      WHERE id = ?
    `)
    .run(
      patch.name?.trim() || current.name,
      role,
      patch.department?.trim() || current.department,
      JSON.stringify(patch.permissions ?? actionsForRole(role)),
      JSON.stringify(patch.modules ?? modulesForRole(role)),
      patch.isActive == null ? (current.isActive ? 1 : 0) : patch.isActive ? 1 : 0,
      patch.mfaEnabled == null ? (current.mfaEnabled ? 1 : 0) : patch.mfaEnabled ? 1 : 0,
      patch.password ? hashPassword(patch.password) : current.passwordHash,
      id
    );
  return findUserById(id);
}

export function setFailedAttempts(id: string, attempts: number, lockedUntil: string | null): void {
  getDatabase()
    .prepare('UPDATE admin_users SET failed_attempts = ?, locked_until = ? WHERE id = ?')
    .run(attempts, lockedUntil, id);
}

export function markLoginSuccess(id: string): void {
  getDatabase()
    .prepare(
      'UPDATE admin_users SET last_login_at = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?'
    )
    .run(new Date().toISOString(), id);
}

export function recordLoginAttempt(input: {
  userId: string | null;
  email: string;
  outcome: 'success' | 'failed' | 'mfa_required' | 'mfa_failed';
  reason: string;
  ipHash?: string | null;
  userAgentHash?: string | null;
}): void {
  getDatabase()
    .prepare(`
      INSERT INTO admin_login_history (
        id, at, user_id, email_masked, outcome, reason, ip_hash, user_agent_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      `login_${randomToken(12)}`,
      new Date().toISOString(),
      input.userId,
      maskEmail(input.email),
      input.outcome,
      input.reason.slice(0, 200),
      input.ipHash ?? null,
      input.userAgentHash ?? null
    );
}

export function listLoginHistory(limit = 100): Record<string, unknown>[] {
  const safeLimit = Math.min(500, Math.max(1, Math.floor(limit)));
  return getDatabase()
    .prepare('SELECT * FROM admin_login_history ORDER BY at DESC LIMIT ?')
    .all(safeLimit) as Record<string, unknown>[];
}

export function createSession(input: {
  userId: string;
  token: string;
  ip?: string | null;
  userAgent?: string | null;
  mfaVerified?: boolean;
}): AdminSessionRecord {
  const now = new Date();
  const id = `sess_${randomToken(12)}`;
  const expiresAt = new Date(now.getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000);
  getDatabase()
    .prepare(`
      INSERT INTO admin_sessions (
        id, user_id, token_hash, csrf_token, created_at, expires_at, mfa_verified_at, ip_hash, user_agent_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      id,
      input.userId,
      hashValue(input.token),
      randomToken(24),
      now.toISOString(),
      expiresAt.toISOString(),
      input.mfaVerified ? now.toISOString() : null,
      input.ip ? hashValue(input.ip) : null,
      input.userAgent ? hashValue(input.userAgent) : null
    );
  return findSession(id, input.token)!;
}

export function findSession(id: string, token: string): AdminSessionRecord | null {
  const row = getDatabase()
    .prepare('SELECT * FROM admin_sessions WHERE id = ? AND token_hash = ?')
    .get(id, hashValue(token)) as Record<string, unknown> | undefined;
  return row ? toSessionRecord(row) : null;
}

export function revokeSession(id: string): void {
  getDatabase()
    .prepare('UPDATE admin_sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
    .run(new Date().toISOString(), id);
}

export function revokeAllUserSessions(userId: string): number {
  const result = getDatabase()
    .prepare('UPDATE admin_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
    .run(new Date().toISOString(), userId);
  return Number(result.changes ?? 0);
}

export function purgeExpiredSessions(): void {
  getDatabase()
    .prepare('DELETE FROM admin_sessions WHERE expires_at < ?')
    .run(new Date().toISOString());
}

export function markSessionMfaVerified(id: string): void {
  getDatabase()
    .prepare('UPDATE admin_sessions SET mfa_verified_at = ? WHERE id = ?')
    .run(new Date().toISOString(), id);
}

export function createMfaChallenge(user: AdminUserRecord, enrollment: boolean): MfaChallenge {
  const secret = user.mfaSecret ?? generateTotpSecret();
  const challenge: MfaChallenge = {
    id: `mfa_${randomToken(16)}`,
    userId: user.id,
    secret,
    enrollment,
    expiresAt: Date.now() + 5 * 60 * 1000,
    attempts: 0,
  };
  mfaChallenges.set(challenge.id, challenge);
  if (mfaChallenges.size > 500) {
    const now = Date.now();
    for (const [key, value] of mfaChallenges) {
      if (value.expiresAt < now) mfaChallenges.delete(key);
    }
  }
  return challenge;
}

export function getMfaChallenge(id: string): MfaChallenge | null {
  const challenge = mfaChallenges.get(id);
  if (!challenge) return null;
  if (challenge.expiresAt < Date.now()) {
    mfaChallenges.delete(id);
    return null;
  }
  return challenge;
}

export function incrementMfaChallengeAttempt(id: string): number {
  const challenge = mfaChallenges.get(id);
  if (!challenge) return 0;
  challenge.attempts += 1;
  return challenge.attempts;
}

export function consumeMfaChallenge(id: string): void {
  mfaChallenges.delete(id);
}

export function enableUserMfa(userId: string, secret: string): void {
  getDatabase()
    .prepare('UPDATE admin_users SET mfa_secret = ?, mfa_enabled = 1 WHERE id = ?')
    .run(secret, userId);
}

function lastAuditHash(): string {
  const row = getDatabase()
    .prepare('SELECT hash FROM admin_audit_logs ORDER BY seq DESC LIMIT 1')
    .get() as Record<string, unknown> | undefined;
  return row ? String(row.hash) : 'GENESIS';
}

export function recordAudit(input: {
  actorId?: string | null;
  actorName?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string;
  severity?: 'info' | 'warning' | 'critical';
  isDemo?: boolean;
}): AdminAuditRecord {
  const at = new Date().toISOString();
  const id = `AUD-${randomToken(12)}`;
  const prevHash = lastAuditHash();
  const base = {
    id,
    at,
    actorId: input.actorId ?? null,
    actorName: (input.actorName ?? 'system').slice(0, 160),
    actorRole: (input.actorRole ?? 'system').slice(0, 80),
    action: input.action.slice(0, 120),
    entityType: input.entityType.slice(0, 80),
    entityId: input.entityId.slice(0, 160),
    details: (input.details ?? '').slice(0, 500),
    severity: input.severity ?? 'info',
    isDemo: Boolean(input.isDemo),
    prevHash,
  };
  const hash = createHash('sha256')
    .update(`${prevHash}|${JSON.stringify(base)}`)
    .digest('hex');
  getDatabase()
    .prepare(`
      INSERT INTO admin_audit_logs (
        id, at, actor_id, actor_name, actor_role, action, entity_type, entity_id,
        details, severity, is_demo, hash, prev_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      base.id,
      base.at,
      base.actorId,
      base.actorName,
      base.actorRole,
      base.action,
      base.entityType,
      base.entityId,
      base.details,
      base.severity,
      base.isDemo ? 1 : 0,
      hash,
      base.prevHash
    );
  return { ...base, hash } as AdminAuditRecord;
}

export function listAdminAuditLogs(limit = 200): AdminAuditRecord[] {
  const safeLimit = Math.min(1000, Math.max(1, Math.floor(limit)));
  const rows = getDatabase()
    .prepare('SELECT * FROM admin_audit_logs ORDER BY seq DESC LIMIT ?')
    .all(safeLimit) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    at: String(row.at),
    actorId: row.actor_id == null ? null : String(row.actor_id),
    actorName: String(row.actor_name),
    actorRole: String(row.actor_role),
    action: String(row.action),
    entityType: String(row.entity_type),
    entityId: String(row.entity_id),
    details: String(row.details),
    severity: String(row.severity) as 'info' | 'warning' | 'critical',
    isDemo: Number(row.is_demo) === 1,
    hash: String(row.hash),
    prevHash: String(row.prev_hash),
  }));
}

export function verifyAuditChain(): boolean {
  const rows = getDatabase()
    .prepare('SELECT * FROM admin_audit_logs ORDER BY seq ASC')
    .all() as Record<string, unknown>[];
  let previous = 'GENESIS';
  for (const row of rows) {
    const base = {
      id: String(row.id),
      at: String(row.at),
      actorId: row.actor_id == null ? null : String(row.actor_id),
      actorName: String(row.actor_name),
      actorRole: String(row.actor_role),
      action: String(row.action),
      entityType: String(row.entity_type),
      entityId: String(row.entity_id),
      details: String(row.details),
      severity: String(row.severity),
      isDemo: Number(row.is_demo) === 1,
      prevHash: String(row.prev_hash),
    };
    if (base.prevHash !== previous) return false;
    const expected = createHash('sha256')
      .update(`${previous}|${JSON.stringify(base)}`)
      .digest('hex');
    if (expected !== String(row.hash)) return false;
    previous = expected;
  }
  return true;
}

export function isAccountLocked(user: AdminUserRecord): boolean {
  if (!user.lockedUntil) return false;
  return new Date(user.lockedUntil).getTime() > Date.now();
}

export function registerFailedAttempt(user: AdminUserRecord): void {
  const attempts = user.failedAttempts + 1;
  const lockedUntil =
    attempts >= MAX_FAILED_ATTEMPTS
      ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000).toISOString()
      : null;
  setFailedAttempts(user.id, attempts >= MAX_FAILED_ATTEMPTS ? 0 : attempts, lockedUntil);
}

interface DemoSeed {
  role: AdminRole;
  email: string;
  name: string;
}

const DEMO_SEEDS: DemoSeed[] = [
  {
    role: 'SUPER_ADMIN',
    email: 'superadmin.demo@atelier.local',
    name: 'Demo Super Administrator',
  },
  {
    role: 'FINANCE_ADMIN',
    email: 'finance.demo@atelier.local',
    name: 'Demo Finance Administrator',
  },
  {
    role: 'MODERATOR',
    email: 'moderator.demo@atelier.local',
    name: 'Demo Moderator',
  },
  {
    role: 'CUSTOMER_CARE_ADMIN',
    email: 'customercare.demo@atelier.local',
    name: 'Demo Customer Care Administrator',
  },
];

/** Idempotent server-side seeding. Demo accounts use unguessable random passwords. */
export function seedAdminAccounts(): void {
  getDatabase();
  const demoEnabled = isDemoLoginEnabled();
  if (!demoEnabled) {
    getDatabase().prepare('DELETE FROM admin_users WHERE is_demo = 1').run();
  } else {
    for (const seed of DEMO_SEEDS) {
      if (findUserByEmail(seed.email)) continue;
      createUser({
        email: seed.email,
        name: seed.name,
        role: seed.role,
        department: ADMIN_ROLE_LABELS[seed.role],
        password: randomToken(32),
        isDemo: true,
        mfaEnabled: false,
      });
    }
  }

  const bootstrapEmail = (
    process.env.ADMIN_BOOTSTRAP_EMAIL ?? 'admin@atelier.local'
  ).trim();
  const bootstrapPassword =
    process.env.ADMIN_BOOTSTRAP_PASSWORD ??
    (process.env.NODE_ENV === 'production' ? '' : 'ChangeMeAdmin2026!');
  if (bootstrapEmail && bootstrapPassword && !findUserByEmail(bootstrapEmail)) {
    const configuredSecret = process.env.ADMIN_BOOTSTRAP_MFA_SECRET?.trim();
    createUser({
      email: bootstrapEmail,
      name: 'Atelier Administrator',
      role: 'SUPER_ADMIN',
      department: 'Executive Management',
      password: bootstrapPassword,
      mfaSecret: configuredSecret || null,
      mfaEnabled: Boolean(configuredSecret),
    });
    recordAudit({
      actorName: 'system',
      actorRole: 'system',
      action: 'seeded_bootstrap_administrator',
      entityType: 'admin_user',
      entityId: bootstrapEmail,
      details: 'Bootstrap administrator created from server environment.',
      severity: 'warning',
    });
  }
  purgeExpiredSessions();
}
