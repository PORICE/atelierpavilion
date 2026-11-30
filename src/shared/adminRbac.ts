/**
 * Server-authoritative administrative RBAC vocabulary.
 *
 * This module is intentionally React-free so Express and the browser import the
 * same role, module and action definitions. The server remains the source of
 * truth; these values are used for request validation and UI filtering only.
 */

export type AdminRole =
  | 'SUPER_ADMIN'
  | 'FINANCE_ADMIN'
  | 'MODERATOR'
  | 'CUSTOMER_CARE_ADMIN';

export type AdminModuleId =
  | 'overview'
  | 'customers'
  | 'suppliers'
  | 'listings'
  | 'categories'
  | 'bookings'
  | 'rfqs'
  | 'subscriptions'
  | 'finance'
  | 'transactions'
  | 'refunds'
  | 'supplier_payouts'
  | 'moderation'
  | 'customer_care'
  | 'verification'
  | 'marketing'
  | 'analytics'
  | 'legal'
  | 'staff'
  | 'roles'
  | 'audit'
  | 'settings';

export type AdminAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'reject'
  | 'refund'
  | 'payout'
  | 'configure'
  | 'export';

export const ADMIN_ROLES: AdminRole[] = [
  'SUPER_ADMIN',
  'FINANCE_ADMIN',
  'MODERATOR',
  'CUSTOMER_CARE_ADMIN',
];

export const ADMIN_MODULES: AdminModuleId[] = [
  'overview',
  'customers',
  'suppliers',
  'listings',
  'categories',
  'bookings',
  'rfqs',
  'subscriptions',
  'finance',
  'transactions',
  'refunds',
  'supplier_payouts',
  'moderation',
  'customer_care',
  'verification',
  'marketing',
  'analytics',
  'legal',
  'staff',
  'roles',
  'audit',
  'settings',
];

export const ADMIN_ACTIONS: AdminAction[] = [
  'view',
  'create',
  'edit',
  'delete',
  'approve',
  'reject',
  'refund',
  'payout',
  'configure',
  'export',
];

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super Administrator',
  FINANCE_ADMIN: 'Finance Administrator',
  MODERATOR: 'Moderator',
  CUSTOMER_CARE_ADMIN: 'Customer Care Administrator',
};

export const ADMIN_ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Unrestricted platform administration within authorised superadmin permissions.',
  FINANCE_ADMIN: 'Revenue, transactions, refunds, invoices and financial reporting. No staff, security or moderation controls.',
  MODERATOR: 'Listing review, reported content, verification review and escalation. No finance, billing or staff controls.',
  CUSTOMER_CARE_ADMIN: 'Customer and supplier support, tickets, disputes and resolution notes. No finance, settings or staff controls.',
};

const ALL_MODULES = new Set<AdminModuleId>(ADMIN_MODULES);
const ALL_ACTIONS = new Set<AdminAction>(ADMIN_ACTIONS);

interface RolePolicy {
  modules: Set<AdminModuleId>;
  actions: Set<AdminAction>;
}

const FINANCE_MODULES: AdminModuleId[] = [
  'overview',
  'suppliers',
  'subscriptions',
  'finance',
  'transactions',
  'refunds',
  'supplier_payouts',
  'analytics',
  'legal',
];

const MODERATION_MODULES: AdminModuleId[] = [
  'overview',
  'suppliers',
  'listings',
  'categories',
  'moderation',
  'verification',
  'analytics',
  'legal',
];

const SUPPORT_MODULES: AdminModuleId[] = [
  'overview',
  'customers',
  'suppliers',
  'bookings',
  'rfqs',
  'customer_care',
  'analytics',
  'legal',
];

export const ADMIN_ROLE_POLICIES: Record<AdminRole, RolePolicy> = {
  SUPER_ADMIN: {
    modules: new Set(ALL_MODULES),
    actions: new Set(ALL_ACTIONS),
  },
  FINANCE_ADMIN: {
    modules: new Set(FINANCE_MODULES),
    actions: new Set<AdminAction>(['view', 'edit', 'approve', 'reject', 'refund', 'payout', 'export']),
  },
  MODERATOR: {
    modules: new Set(MODERATION_MODULES),
    actions: new Set<AdminAction>(['view', 'create', 'edit', 'approve', 'reject', 'delete', 'export']),
  },
  CUSTOMER_CARE_ADMIN: {
    modules: new Set(SUPPORT_MODULES),
    actions: new Set<AdminAction>(['view', 'create', 'edit', 'export']),
  },
};

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && (ADMIN_ROLES as string[]).includes(value);
}

export function isAdminModule(value: unknown): value is AdminModuleId {
  return typeof value === 'string' && (ADMIN_MODULES as string[]).includes(value);
}

export function isAdminAction(value: unknown): value is AdminAction {
  return typeof value === 'string' && (ADMIN_ACTIONS as string[]).includes(value);
}

export function roleCanAccessModule(role: AdminRole, module: AdminModuleId): boolean {
  return ADMIN_ROLE_POLICIES[role].modules.has(module);
}

export function roleCanPerformAction(role: AdminRole, action: AdminAction, module?: AdminModuleId): boolean {
  const policy = ADMIN_ROLE_POLICIES[role];
  if (!policy.actions.has(action)) return false;
  return module ? policy.modules.has(module) : true;
}

export function modulesForRole(role: AdminRole): AdminModuleId[] {
  return ADMIN_MODULES.filter((module) => roleCanAccessModule(role, module));
}

export function actionsForRole(role: AdminRole): AdminAction[] {
  return ADMIN_ACTIONS.filter((action) => roleCanPerformAction(role, action));
}

/** Maps the legacy static-token scopes onto the closest supported role policy. */
export function tokenScopeRole(scope: 'admin' | 'finance' | 'operations'): AdminRole {
  if (scope === 'admin') return 'SUPER_ADMIN';
  if (scope === 'finance') return 'FINANCE_ADMIN';
  // Legacy operations tokens could configure platform settings and manage
  // staff, so they map to a restricted super-administrator policy rather than
  // the narrower moderator policy.
  return 'SUPER_ADMIN';
}

export interface AdminUserView {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  department: string;
  permissions: AdminAction[];
  modules: AdminModuleId[];
  isActive: boolean;
  isDemo: boolean;
  mfaEnabled: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}
