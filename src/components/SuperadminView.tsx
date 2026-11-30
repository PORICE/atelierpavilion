import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  ADMIN_ACTIONS,
  ADMIN_ROLES,
  ADMIN_ROLE_LABELS,
  actionsForRole,
  modulesForRole,
  type AdminAction,
  type AdminModuleId,
  type AdminRole,
  type AdminUserView,
} from '../shared/adminRbac';
import type {
  ApprovalRequest,
  InternalTask,
  ModerationCase,
  PlatformEmployee,
  PlatformPermission,
  PlatformRole,
  SupportTicket,
} from '../types/rental';
import { formatCurrency } from '../utils/pricing';

type DeptId = 'executive' | 'finance' | 'moderation' | 'support' | 'operations';
type ViewId =
  | 'executive-overview'
  | 'supplier-performance'
  | 'revenue-analytics'
  | 'rfq-payments'
  | 'refunds-credits'
  | 'approvals'
  | 'pricing-config'
  | 'invoices-exports'
  | 'moderation-queue'
  | 'fraud-flags'
  | 'distribution-limits'
  | 'support-tickets'
  | 'alerts'
  | 'employees-rbac'
  | 'internal-tasks'
  | 'announcements'
  | 'notifications'
  | 'audit-log'
  | 'ai-assistant';

interface NavItem {
  id: ViewId;
  label: string;
  dept: DeptId;
}

interface NavGroup {
  id: DeptId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'executive',
    label: 'Executive Management',
    icon: LayoutDashboard,
    items: [
      { id: 'executive-overview', label: 'Executive Overview', dept: 'executive' },
      { id: 'supplier-performance', label: 'Supplier Performance', dept: 'executive' },
      { id: 'revenue-analytics', label: 'Revenue Analytics', dept: 'executive' },
    ],
  },
  {
    id: 'finance',
    label: 'Finance & Revenue',
    icon: Wallet,
    items: [
      { id: 'rfq-payments', label: 'RFQ Payment Verification', dept: 'finance' },
      { id: 'refunds-credits', label: 'Refunds & Credits', dept: 'finance' },
      { id: 'approvals', label: 'Approval Centre', dept: 'finance' },
      { id: 'pricing-config', label: 'Plans & Pricing Config', dept: 'finance' },
      { id: 'invoices-exports', label: 'Invoices & Exports', dept: 'finance' },
    ],
  },
  {
    id: 'moderation',
    label: 'Marketplace Moderation & Trust',
    icon: ShieldCheck,
    items: [
      { id: 'moderation-queue', label: 'Moderation Queue', dept: 'moderation' },
      { id: 'fraud-flags', label: 'Fraud Flags', dept: 'moderation' },
      { id: 'distribution-limits', label: 'Distribution Limits', dept: 'moderation' },
    ],
  },
  {
    id: 'support',
    label: 'Customer Care & Support',
    icon: MessageSquare,
    items: [
      { id: 'support-tickets', label: 'Support Tickets', dept: 'support' },
      { id: 'alerts', label: 'Alerts', dept: 'support' },
    ],
  },
  {
    id: 'operations',
    label: 'Platform Operations & Administration',
    icon: Building2,
    items: [
      { id: 'employees-rbac', label: 'Employees & RBAC', dept: 'operations' },
      { id: 'internal-tasks', label: 'Internal Tasks', dept: 'operations' },
      { id: 'announcements', label: 'Announcements', dept: 'operations' },
      { id: 'notifications', label: 'Role Notifications', dept: 'operations' },
      { id: 'audit-log', label: 'Audit Log', dept: 'operations' },
      { id: 'ai-assistant', label: 'AI Operations Assistant', dept: 'operations' },
    ],
  },
];

const VIEW_ACCESS: Record<ViewId, AdminModuleId> = {
  'executive-overview': 'overview',
  'supplier-performance': 'suppliers',
  'revenue-analytics': 'analytics',
  'rfq-payments': 'finance',
  'refunds-credits': 'refunds',
  approvals: 'finance',
  'pricing-config': 'settings',
  'invoices-exports': 'finance',
  'moderation-queue': 'moderation',
  'fraud-flags': 'moderation',
  'distribution-limits': 'moderation',
  'support-tickets': 'customer_care',
  alerts: 'customer_care',
  'employees-rbac': 'staff',
  'internal-tasks': 'settings',
  announcements: 'settings',
  notifications: 'settings',
  'audit-log': 'audit',
  'ai-assistant': 'overview',
};

const NAVY = '#1E3A5F';
const NAVY_HOVER = '#162D4A';

const ui = {
  page: 'min-h-screen bg-[#F3F0EA] dark:bg-[#111318] text-[#20232B] dark:text-[#F4F5F7]',
  shell: 'mx-auto flex w-full flex-col min-h-screen max-w-[1600px] lg:flex-row',
  sidebar:
    'w-full lg:w-[290px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#CBD2DE] dark:border-[#272B36] bg-[#FBFAF7] dark:bg-[#181B22] lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto',
  main: 'flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 lg:py-8',
  card: 'rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FCFBF8] dark:bg-[#181B22]',
  panel: 'rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] dark:bg-[#111318]',
  input:
    'w-full rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] dark:bg-[#111318] px-3 py-2.5 text-sm text-[#20232B] dark:text-[#F4F5F7] placeholder:text-[#525C6E] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20',
  btnPrimary:
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#1E3A5F] hover:bg-[#162D4A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  btnSecondary:
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 min-h-[44px] text-sm font-semibold border border-[#CBD2DE] dark:border-[#272B36] bg-[#FCFBF8] dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  btnDanger:
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 min-h-[44px] text-sm font-semibold border border-[#B42318]/35 text-[#B42318] dark:text-[#FCA5A5] bg-[#FCFBF8] dark:bg-[#181B22] hover:bg-[#B42318]/8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  label: 'block text-xs font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF] mb-1.5',
  mono: 'font-mono tabular-nums',
  serif: 'font-serif',
};

const ALL_PERMISSIONS: PlatformPermission[] = [
  'view',
  'create',
  'edit',
  'approve',
  'reject',
  'refund',
  'export',
  'delete',
  'suspend',
  'configure',
];

const ROLES: PlatformRole[] = [
  'superadmin',
  'executive',
  'finance_manager',
  'finance_officer',
  'moderator_manager',
  'moderator',
  'customer_care_manager',
  'customer_care_agent',
  'operations_manager',
  'technical_administrator',
];

const ADMIN_ROLE_TO_PLATFORM_ROLE: Record<AdminRole, PlatformRole> = {
  SUPER_ADMIN: 'superadmin',
  FINANCE_ADMIN: 'finance_manager',
  MODERATOR: 'moderator',
  CUSTOMER_CARE_ADMIN: 'customer_care_manager',
};

const PLATFORM_ROLE_TO_ADMIN_ROLE: Partial<Record<PlatformRole, AdminRole>> = {
  superadmin: 'SUPER_ADMIN',
  executive: 'SUPER_ADMIN',
  technical_administrator: 'SUPER_ADMIN',
  finance_manager: 'FINANCE_ADMIN',
  finance_officer: 'FINANCE_ADMIN',
  moderator_manager: 'MODERATOR',
  moderator: 'MODERATOR',
  customer_care_manager: 'CUSTOMER_CARE_ADMIN',
  customer_care_agent: 'CUSTOMER_CARE_ADMIN',
};

const ADMIN_DEPARTMENT_TO_PLATFORM_DEPARTMENT: Record<
  string,
  PlatformEmployee['department']
> = {
  'Super Administrator': 'Executive',
  'Finance Administrator': 'Finance',
  Moderator: 'Moderation',
  'Customer Care Administrator': 'Customer Care',
};

function adminDepartmentForRole(role: AdminRole): string {
  return ADMIN_ROLE_LABELS[role];
}

interface AuditRow {
  id: string;
  at: string;
  actorName: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  severity?: 'info' | 'warning' | 'critical';
}

interface UserActivity {
  audit: AuditRow[];
  logins: Record<string, unknown>[];
}

function adminUserToEmployee(user: AdminUserView): PlatformEmployee {
  const permissionSet = new Set<PlatformPermission>(ALL_PERMISSIONS);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    department:
      ADMIN_DEPARTMENT_TO_PLATFORM_DEPARTMENT[user.department] ?? 'Platform Operations',
    role: ADMIN_ROLE_TO_PLATFORM_ROLE[user.role],
    permissions: user.permissions.filter((permission): permission is PlatformPermission & AdminAction =>
      (permissionSet as Set<string>).has(permission)
    ),
    isActive: user.isActive,
    mfaEnabled: user.mfaEnabled,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt ?? undefined,
  };
}

function employeeRoleToAdminRole(role: PlatformRole): AdminRole {
  return PLATFORM_ROLE_TO_ADMIN_ROLE[role] ?? 'CUSTOMER_CARE_ADMIN';
}

function formatDate(value?: string): string {
  if (!value) return 'Not set';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(value?: string): string {
  if (!value) return 'Not set';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-KE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function downloadCsv(filename: string, rows: unknown[][]): void {
  const escape = (cell: unknown) => {
    const str = cell === null || cell === undefined ? '' : String(cell);
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csv = rows.map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function StatusPill({
  tone,
  children,
}: {
  tone: 'neutral' | 'good' | 'warn' | 'bad' | 'info';
  children: React.ReactNode;
}) {
  const tones = {
    neutral: 'bg-[#E8EAEE] text-[#20232B] dark:bg-[#272B36] dark:text-[#E5E7EB]',
    good: 'bg-[#1E3A5F]/12 text-[#162D4A] dark:bg-[#1E3A5F]/20 dark:text-[#A8CCF5]',
    warn: 'bg-[#B45309]/12 text-[#92400E] dark:bg-[#B45309]/20 dark:text-[#FCD34D]',
    bad: 'bg-[#B42318]/12 text-[#991B1B] dark:bg-[#B42318]/20 dark:text-[#FCA5A5]',
    info: 'bg-[#1E3A5F]/12 text-[#1E3A5F] dark:bg-[#1E3A5F]/30 dark:text-[#A8CCF5]',
  } as const;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        <h2 className={`${ui.serif} text-2xl sm:text-3xl font-semibold tracking-tight text-[#20232B] dark:text-[#F4F5F7]`}>
          {title}
        </h2>
        <p className="mt-1 text-sm text-[#525C6E] dark:text-[#9CA3AF] max-w-3xl">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function KpiCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className={`${ui.card} p-5`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">{label}</p>
      <p className={`mt-2 text-2xl font-semibold text-[#20232B] dark:text-[#F4F5F7] ${ui.mono}`}>{value}</p>
      <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">{detail}</p>
    </div>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className={`${ui.panel} p-6 text-center`}>
      <p className="text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">{title}</p>
      <p className="mt-1 text-sm text-[#525C6E] dark:text-[#9CA3AF]">{detail}</p>
    </div>
  );
}

export function SuperadminView({ user: adminUser }: { user: AdminUserView }): React.JSX.Element {
  const {
    platformAnalytics,
    vendors,
    products,
    quoteRequests,
    rfqPayments,
    refundRecords,
    supportTickets,
    moderationCases,
    approvalRequests,
    auditLogs,
    internalTasks,
    announcements,
    platformNotifications,
    platformConfig,
    syncPlatformConfigFromServer,
    updatePlatformPlan,
    updateRfqConfig,
    verifyRfqPayment,
    failRfqPayment,
    requestRfqRefund,
    decideApprovalRequest,
    updateSupportTicket,
    addSupportTicketMessage,
    createModerationCase,
    updateModerationCase,
    invitePlatformEmployee,
    updatePlatformEmployee,
    createInternalTask,
    updateInternalTask,
    createAnnouncement,
    showToast,
  } = useMarketplace();

  const { can, authFetch, logout } = useAdminAuth();
  const [activeView, setActiveView] = useState<ViewId>('executive-overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [serverAdminUsers, setServerAdminUsers] = useState<AdminUserView[]>([]);
  const [serverAudit, setServerAudit] = useState<{ entries: AuditRow[]; chainValid: boolean } | null>(null);
  const [serverLoginHistory, setServerLoginHistory] = useState<Record<string, unknown>[]>([]);

  const employeesForUi = useMemo(
    () => (serverAdminUsers.length ? serverAdminUsers.map(adminUserToEmployee) : [adminUserToEmployee(adminUser)]),
    [serverAdminUsers, adminUser]
  );

  const reloadServerEmployees = useCallback(async () => {
    if (!can('staff', 'view')) return;
    try {
      const payload = await authFetch<{ users: AdminUserView[] }>('/api/admin/users');
      setServerAdminUsers(payload.users);
    } catch {
      setServerAdminUsers([]);
    }
  }, [authFetch, can]);

  useEffect(() => {
    void reloadServerEmployees();
  }, [reloadServerEmployees]);

  useEffect(() => {
    if (!can('audit', 'view')) return;
    void (async () => {
      try {
        const audit = await authFetch<{ entries: AuditRow[]; chainValid: boolean }>('/api/admin/audit?limit=200');
        const logins = await authFetch<{ entries: Record<string, unknown>[] }>('/api/admin/login-history?limit=100');
        setServerAudit(audit);
        setServerLoginHistory(logins.entries);
      } catch {
        setServerAudit(null);
        setServerLoginHistory([]);
      }
    })();
  }, [authFetch, can]);

  const activeVendors = vendors.filter((v) => (v.subscriptionStatus ?? 'active') !== 'expired');
  const activeListings = products.filter((p) => p.isActive);
  const pendingPayments = rfqPayments.filter((p) => p.status === 'pending_verification');
  const failedPayments = rfqPayments.filter((p) => p.status === 'failed');
  const refundedPayments = rfqPayments.filter((p) => p.status === 'refunded');
  const pendingApprovals = approvalRequests.filter((a) => a.status === 'pending');
  const openTickets = supportTickets.filter((t) => !['resolved', 'closed'].includes(t.status));
  const openModeration = moderationCases.filter((c) => ['pending', 'in_review', 'escalated'].includes(c.status));

  const supplierRows = useMemo(() => {
    return vendors.map((vendor) => {
      const vendorQuotes = quoteRequests.filter((q) => q.vendorId === vendor.id);
      const accepted = vendorQuotes.filter((q) => q.status === 'accepted');
      const unlocked = vendorQuotes.filter((q) => q.isUnlockedBySeller);
      const revenue = vendor.billingTransactions
        .filter((t) => (t.category === 'subscription' || t.category === 'rfq') && t.status !== 'failed' && t.status !== 'refunded')
        .reduce((sum, t) => sum + Math.abs(t.amountKes), 0);
      const listingCount = products.filter((p) => p.vendorId === vendor.id && p.isActive).length;
      return {
        vendor,
        quoteCount: vendorQuotes.length,
        acceptedCount: accepted.length,
        unlockedCount: unlocked.length,
        revenue,
        listingCount,
        conversion: vendorQuotes.length ? Math.round((accepted.length / vendorQuotes.length) * 100) : 0,
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [vendors, quoteRequests, products]);

  const totalRefundAmount = refundRecords.reduce((sum, r) => sum + r.amountKes, 0);
  const rfqRevenue = platformAnalytics.rfqRevenue;
  const subscriptionRevenue = platformAnalytics.subscriptionRevenue;

  const planChanges = useMemo(() => {
    const counts = { new: 0, cancelled: 0, upgrades: 0, downgrades: 0 };
    const rank: Record<string, number> = { free: 0, starter: 1, growth: 2, enterprise: 3 };
    for (const vendor of vendors) {
      const planTxns = [...vendor.billingTransactions]
        .filter((t) => t.type === 'plan_subscription')
        .sort((a, b) => a.date.localeCompare(b.date));
      if (planTxns.length === 0) continue;
      const first = planTxns[0];
      if (first.planId && first.planId !== 'free') counts.new += 1;
      for (let i = 1; i < planTxns.length; i++) {
        const prev = planTxns[i - 1].planId;
        const curr = planTxns[i].planId;
        if (!prev || !curr) continue;
        if (curr === 'free' && prev !== 'free') counts.cancelled += 1;
        else if ((rank[curr] ?? 0) > (rank[prev] ?? 0)) counts.upgrades += 1;
        else if ((rank[curr] ?? 0) < (rank[prev] ?? 0)) counts.downgrades += 1;
      }
    }
    return counts;
  }, [vendors]);

  const visibleNavGroups = useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => can(VIEW_ACCESS[item.id], 'view')),
      })).filter((group) => group.items.length > 0),
    [can]
  );

  const visibleViewIds = useMemo(
    () => visibleNavGroups.flatMap((group) => group.items.map((item) => item.id)),
    [visibleNavGroups]
  );

  useEffect(() => {
    if (!visibleViewIds.includes(activeView) && visibleViewIds.length > 0) {
      setActiveView(visibleViewIds[0]);
    }
  }, [activeView, visibleViewIds]);

  const currentNav =
    visibleNavGroups.flatMap((group) => group.items).find((item) => item.id === activeView) ??
    visibleNavGroups[0]?.items[0] ??
    NAV_GROUPS[0].items[0];

  const handleNav = (id: ViewId) => {
    setActiveView(id);
    setMobileNavOpen(false);
  };

  const fontHeading: React.CSSProperties = { fontFamily: '"Cormorant Garamond", Georgia, serif' };
  const fontBody: React.CSSProperties = { fontFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' };
  const fontMono: React.CSSProperties = { fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace' };

  const authorizeServerAction = async (
    action: string,
    entityType: string,
    entityId: string,
    details: string
  ): Promise<boolean> => {
    try {
      await authFetch('/api/platform/authorize-action', {
        method: 'POST',
        body: JSON.stringify({ action, entityType, entityId, details }),
      });
      return true;
    } catch (error) {
      showToast(
        error instanceof Error && error.message.includes('Demo')
          ? error.message
          : 'Server authorization failed; no change was applied.'
      );
      return false;
    }
  };

  const guardedVerifyPayment = async (
    id: string,
    evidenceReference?: string
  ): Promise<boolean> => verifyRfqPayment(id, evidenceReference);

  const guardedFailPayment = async (id: string, reason: string): Promise<boolean> =>
    failRfqPayment(id, reason);

  const guardedRefundRequest = async (id: string, reason: string): Promise<boolean> =>
    requestRfqRefund(id, reason);

  const guardedDecision = async (
    id: string,
    decision: 'approved' | 'rejected',
    note?: string
  ): Promise<boolean> => decideApprovalRequest(id, decision, note);

  const guardedUpdatePlan = async (
    id: Parameters<typeof updatePlatformPlan>[0],
    patch: Parameters<typeof updatePlatformPlan>[1]
  ): Promise<boolean> => {
    if (!(await authorizeServerAction('update_platform_config', 'listing_plan', String(id), JSON.stringify(patch)))) {
      return false;
    }
    return updatePlatformPlan(id, patch);
  };

  const guardedUpdateRfq = async (
    patch: Parameters<typeof updateRfqConfig>[0]
  ): Promise<boolean> => {
    if (!(await authorizeServerAction('update_platform_config', 'rfq_config', 'main', JSON.stringify(patch)))) {
      return false;
    }
    return updateRfqConfig(patch);
  };

  const staffError = (error: unknown): string =>
    error instanceof Error ? error.message : 'The administrator change could not be completed.';

  const handleInviteEmployee = async (input: EmployeeInviteInput): Promise<boolean> => {
    try {
      const response = await authFetch<{ user: AdminUserView }>('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: input.name,
          email: input.email,
          role: input.role,
          department: adminDepartmentForRole(input.role),
          password: input.password,
          permissions: actionsForRole(input.role),
          modules: modulesForRole(input.role),
        }),
      });
      setServerAdminUsers((current) =>
        [...current, response.user].sort((a, b) => a.name.localeCompare(b.name))
      );
      showToast('Administrator created. MFA enrolment is required at first sign-in.');
      return true;
    } catch (error) {
      showToast(staffError(error));
      return false;
    }
  };

  const handleUpdateEmployee = async (
    id: string,
    patch: Partial<AdminUserView>
  ): Promise<boolean> => {
    if (patch.mfaEnabled === true) {
      showToast('MFA can only be enabled by completing authenticator enrolment at sign-in.');
      return false;
    }
    const existing = serverAdminUsers.find((user) => user.id === id);
    if (!existing) {
      showToast('This administrator is not in the server-side staff directory.');
      return false;
    }
    const role = patch.role ?? existing.role;
    const roleChanged = role !== existing.role;
    const payload: Record<string, unknown> = {
      role,
      department: adminDepartmentForRole(role),
      permissions: patch.permissions ?? (roleChanged ? actionsForRole(role) : existing.permissions),
      modules: patch.modules ?? (roleChanged ? modulesForRole(role) : existing.modules),
    };
    if (patch.name) payload.name = patch.name;
    if (typeof patch.isActive === 'boolean') payload.isActive = patch.isActive;
    if (patch.mfaEnabled === false) payload.mfaEnabled = false;
    try {
      const response = await authFetch<{ user: AdminUserView | null }>(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!response.user) throw new Error('Administrator could not be loaded after update.');
      setServerAdminUsers((current) =>
        current.map((user) => (user.id === id ? response.user! : user))
      );
      showToast('Administrator permissions updated.');
      return true;
    } catch (error) {
      showToast(staffError(error));
      void reloadServerEmployees();
      return false;
    }
  };

  const handleResetPassword = async (id: string, password: string): Promise<boolean> => {
    try {
      const response = await authFetch<{ user: AdminUserView | null }>(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ password, mfaEnabled: false }),
      });
      if (!response.user) throw new Error('Administrator could not be loaded after reset.');
      setServerAdminUsers((current) =>
        current.map((user) => (user.id === id ? response.user! : user))
      );
      showToast('Password reset. Sessions revoked and MFA re-enrolment required.');
      return true;
    } catch (error) {
      showToast(staffError(error));
      return false;
    }
  };

  const handleRevokeSessions = async (id: string): Promise<void> => {
    try {
      const response = await authFetch<{ revoked: number }>(`/api/admin/users/${encodeURIComponent(id)}/revoke-sessions`, {
        method: 'POST',
      });
      showToast(`${response.revoked} active session(s) revoked.`);
    } catch (error) {
      showToast(staffError(error));
    }
  };

  const handleViewActivity = async (id: string): Promise<UserActivity> => {
    return authFetch<UserActivity>(`/api/admin/users/${encodeURIComponent(id)}/activity`);
  };

  return (
    <div className={ui.page} style={fontBody}>
      <div className={ui.shell}>
        <aside className={ui.sidebar} aria-label="Superadmin navigation">
          <div className="px-5 py-5 border-b border-[#CBD2DE] dark:border-[#272B36]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1E3A5F] dark:text-[#A8CCF5]">
                  Atelier Pavilion
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#20232B] dark:text-[#F4F5F7]" style={fontHeading}>
                  Superadmin Command Centre
                </h1>
              </div>
              <button
                type="button"
                className={`${ui.btnSecondary} lg:hidden px-3`}
                onClick={() => setMobileNavOpen((v) => !v)}
                aria-expanded={mobileNavOpen}
                aria-controls="superadmin-nav"
              >
                {mobileNavOpen ? 'Close' : 'Menu'}
              </button>
            </div>
            <div className={`${ui.panel} mt-4 p-3`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className={ui.label}>Authenticated administrator</p>
                  <p className="text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                    {adminUser.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>
                    {adminUser.email}
                  </p>
                </div>
                {adminUser.isDemo && (
                  <span className="shrink-0 rounded-full border border-[#1E3A5F]/35 bg-[#1E3A5F]/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1E3A5F] dark:border-[#A8CCF5]/35 dark:text-[#A8CCF5]">
                    Demo account
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                Role: <span className={ui.mono} style={fontMono}>{ADMIN_ROLE_LABELS[adminUser.role]}</span>
                {' · '}Modules: <span className={ui.mono} style={fontMono}>{adminUser.modules.length}</span>
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                Identity, permissions and session expiry are enforced by the server. Demo sessions
                are read-only; no financial transactions are performed.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  className={`${ui.btnSecondary} w-full`}
                  onClick={() => {
                    void syncPlatformConfigFromServer().then((ok) =>
                      showToast(
                        ok
                          ? 'Server pricing configuration loaded'
                          : 'Server configuration unavailable; local configuration retained'
                      )
                    );
                  }}
                >
                  Sync server pricing
                </button>
                <button
                  type="button"
                  className={`${ui.btnSecondary} w-full`}
                  onClick={() => void logout()}
                >
                  <Lock className="h-4 w-4" aria-hidden="true" /> Sign out
                </button>
              </div>
            </div>
          </div>

          <nav
            id="superadmin-nav"
            className={`${mobileNavOpen ? 'block' : 'hidden'} lg:block px-3 py-4 space-y-4`}
          >
            {visibleNavGroups.map((group) => {
              const GroupIcon = group.icon;
              return (
                <div key={group.id}>
                  <div className="flex items-center gap-2 px-2 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
                    <GroupIcon className="h-4 w-4" aria-hidden="true" />
                    <span>{group.label}</span>
                  </div>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const active = item.id === activeView;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNav(item.id)}
                          className={`w-full min-h-[44px] rounded-xl px-3 py-2.5 text-left text-sm font-medium flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-[#1E3A5F] text-white'
                              : 'text-[#20232B] dark:text-[#E5E7EB] hover:bg-[#E8EAEE] dark:hover:bg-[#1F242D]'
                          }`}
                          aria-current={active ? 'page' : undefined}
                        >
                          <span>{item.label}</span>
                          {active ? <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </aside>

        <main className={ui.main}>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] dark:text-[#A8CCF5]">
                {visibleNavGroups.find((g) => g.id === currentNav.dept)?.label}
              </p>
              <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF]">
                Live platform data from MarketplaceContext. All figures are derived from current state.
              </p>
            </div>
            <div className={`${ui.panel} px-3 py-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]`}>
              <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">Signed in:</span>{' '}
              <span style={fontMono} className={ui.mono}>{adminUser.email}</span>
            </div>
          </div>

          {activeView === 'executive-overview' && (
            <ExecutiveOverview
              ui={ui}
              fontMono={fontMono}
              fontHeading={fontHeading}
              platformAnalytics={platformAnalytics}
              vendors={vendors}
              activeVendors={activeVendors}
              activeListings={activeListings}
              quoteRequests={quoteRequests}
              pendingPayments={pendingPayments}
              failedPayments={failedPayments}
              openTickets={openTickets}
              openModeration={openModeration}
              planChanges={planChanges}
            />
          )}
          {activeView === 'supplier-performance' && (
            <SupplierPerformance ui={ui} fontMono={fontMono} rows={supplierRows} />
          )}
          {activeView === 'revenue-analytics' && (
            <RevenueAnalytics
              ui={ui}
              fontMono={fontMono}
              platformAnalytics={platformAnalytics}
              subscriptionRevenue={subscriptionRevenue}
              rfqRevenue={rfqRevenue}
              totalRefundAmount={totalRefundAmount}
              failedPayments={failedPayments}
              refundedPayments={refundedPayments}
              quoteRequests={quoteRequests}
            />
          )}
          {activeView === 'rfq-payments' && (
            <RfqPayments
              ui={ui}
              fontMono={fontMono}
              rfqPayments={rfqPayments}
              vendors={vendors}
              quoteRequests={quoteRequests}
              onVerify={guardedVerifyPayment}
              onFail={guardedFailPayment}
              onRefundRequest={guardedRefundRequest}
            />
          )}
          {activeView === 'refunds-credits' && (
            <RefundsCredits
              ui={ui}
              fontMono={fontMono}
              refundRecords={refundRecords}
              vendors={vendors}
              rfqPayments={rfqPayments}
            />
          )}
          {activeView === 'approvals' && (
            <ApprovalsCentre
              ui={ui}
              fontMono={fontMono}
              approvalRequests={approvalRequests}
              activeEmployeeId={adminUser.id}
              onDecide={guardedDecision}
            />
          )}
          {activeView === 'pricing-config' && (
            <PricingConfig
              ui={ui}
              fontMono={fontMono}
              platformConfig={platformConfig}
              onUpdatePlan={guardedUpdatePlan}
              onUpdateRfq={guardedUpdateRfq}
            />
          )}
          {activeView === 'invoices-exports' && (
            <InvoicesExports
              ui={ui}
              fontMono={fontMono}
              vendors={vendors}
              rfqPayments={rfqPayments}
              refundRecords={refundRecords}
              platformAnalytics={platformAnalytics}
            />
          )}
          {activeView === 'moderation-queue' && (
            <ModerationQueue
              ui={ui}
              fontMono={fontMono}
              moderationCases={moderationCases}
              quoteRequests={quoteRequests}
              vendors={vendors}
              products={products}
              onCreate={createModerationCase}
              onUpdate={updateModerationCase}
              activeEmployeeName={adminUser.name}
            />
          )}
          {activeView === 'fraud-flags' && (
            <FraudFlags
              ui={ui}
              fontMono={fontMono}
              quoteRequests={quoteRequests}
              moderationCases={moderationCases}
              vendors={vendors}
            />
          )}
          {activeView === 'distribution-limits' && (
            <DistributionLimits
              ui={ui}
              fontMono={fontMono}
              vendors={vendors}
              quoteRequests={quoteRequests}
              platformConfig={platformConfig}
            />
          )}
          {activeView === 'support-tickets' && (
            <SupportTicketsView
              ui={ui}
              fontMono={fontMono}
              tickets={supportTickets}
              employees={employeesForUi}
              onUpdate={updateSupportTicket}
              onAddMessage={addSupportTicketMessage}
            />
          )}
          {activeView === 'alerts' && (
            <AlertsView
              ui={ui}
              fontMono={fontMono}
              notifications={platformNotifications}
              activeEmployeeId={adminUser.id}
            />
          )}
          {activeView === 'employees-rbac' && (
            <EmployeesRbac
              ui={ui}
              fontMono={fontMono}
              users={serverAdminUsers.length ? serverAdminUsers : [adminUser]}
              onInvite={handleInviteEmployee}
              onUpdate={handleUpdateEmployee}
              onResetPassword={handleResetPassword}
              onRevokeSessions={handleRevokeSessions}
              onViewActivity={handleViewActivity}
            />
          )}
          {activeView === 'internal-tasks' && (
            <InternalTasksView
              ui={ui}
              fontMono={fontMono}
              tasks={internalTasks}
              employees={employeesForUi}
              onCreate={createInternalTask}
              onUpdate={updateInternalTask}
            />
          )}
          {activeView === 'announcements' && (
            <AnnouncementsView
              ui={ui}
              fontMono={fontMono}
              announcements={announcements}
              onCreate={createAnnouncement}
            />
          )}
          {activeView === 'notifications' && (
            <NotificationsView
              ui={ui}
              fontMono={fontMono}
              notifications={platformNotifications}
              activeEmployeeId={adminUser.id}
            />
          )}
          {activeView === 'audit-log' && (
            <AuditLogView
              ui={ui}
              fontMono={fontMono}
              auditLogs={serverAudit?.entries ?? auditLogs.map((log) => ({
                id: log.id,
                at: log.at,
                actorName: log.actorName,
                actorId: log.actorId,
                action: log.action,
                entityType: log.entityType,
                entityId: log.entityId,
                details: log.details,
              }))}
              chainValid={serverAudit?.chainValid}
              loginHistory={serverLoginHistory}
            />
          )}
          {activeView === 'ai-assistant' && (
            <AiAssistantView
              ui={ui}
              fontMono={fontMono}
              platformAnalytics={platformAnalytics}
              pendingPayments={pendingPayments}
              failedPayments={failedPayments}
              pendingApprovals={pendingApprovals}
              openTickets={openTickets}
              openModeration={openModeration}
              quoteRequests={quoteRequests}
            />
          )}
        </main>
      </div>
    </div>
  );
}

type Ui = typeof ui;

function ExecutiveOverview({
  ui,
  fontMono,
  fontHeading,
  platformAnalytics,
  vendors,
  activeVendors,
  activeListings,
  quoteRequests,
  pendingPayments,
  failedPayments,
  openTickets,
  openModeration,
  planChanges,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  fontHeading: React.CSSProperties;
  platformAnalytics: ReturnType<typeof useMarketplace>['platformAnalytics'];
  vendors: ReturnType<typeof useMarketplace>['vendors'];
  activeVendors: ReturnType<typeof useMarketplace>['vendors'];
  activeListings: ReturnType<typeof useMarketplace>['products'];
  quoteRequests: ReturnType<typeof useMarketplace>['quoteRequests'];
  pendingPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
  failedPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
  openTickets: ReturnType<typeof useMarketplace>['supportTickets'];
  openModeration: ReturnType<typeof useMarketplace>['moderationCases'];
  planChanges: { new: number; cancelled: number; upgrades: number; downgrades: number };
}) {
  const accepted = quoteRequests.filter((q) => q.status === 'accepted').length;
  const mrr = vendors.reduce((sum, v) => {
    if ((v.subscriptionStatus ?? 'active') === 'expired') return sum;
    const plan = platformAnalytics.revenueByPlan[v.planId] ? null : null;
    void plan;
    return sum;
  }, 0);
  // Derive MRR from active plan pricing in config-like way through vendor plan IDs and analytics revenue is cumulative; compute from vendors by plan monthly prices from platformAnalytics not exposing plan prices directly.
  const mrrEstimate = Object.entries(platformAnalytics.activeByPlan).reduce((sum, [planId, count]) => {
    const price = planId === 'starter' ? 1000 : planId === 'growth' ? 2500 : planId === 'enterprise' ? 4000 : 0;
    return sum + price * count;
  }, 0);

  return (
    <section aria-labelledby="executive-overview-title">
      <SectionHeader
        title="Executive Overview"
        description="Live marketplace health, revenue movement, and operational workload derived from current platform state."
      />
      <h3 id="executive-overview-title" className="sr-only">Executive overview metrics</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <KpiCard label="Active Suppliers" value={String(activeVendors.length)} detail={`${vendors.length} total registered suppliers`} />
        <KpiCard label="Active Listings" value={String(activeListings.length)} detail="Listings currently visible/active in catalog data" />
        <KpiCard label="RFQs Received" value={String(platformAnalytics.rfqsReceived)} detail={`${platformAnalytics.rfqsUnlocked} unlocked, ${accepted} accepted`} />
        <KpiCard label="Estimated MRR" value={formatCurrency(mrrEstimate)} detail="Derived from active suppliers by current plan tier" />
        <KpiCard label="Subscription Revenue" value={formatCurrency(platformAnalytics.subscriptionRevenue)} detail="Recorded subscription/card plan transactions" />
        <KpiCard label="RFQ Revenue" value={formatCurrency(platformAnalytics.rfqRevenue)} detail={`Average unlock fee ${formatCurrency(platformAnalytics.averageUnlockFee)}`} />
        <KpiCard label="Pending Verifications" value={String(pendingPayments.length)} detail={`${failedPayments.length} failed payments`} />
        <KpiCard label="Operations Load" value={String(openTickets.length + openModeration.length)} detail={`${openTickets.length} open tickets, ${openModeration.length} moderation cases`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className={`${ui.card} p-5 xl:col-span-2`}>
          <h3 className="text-base font-semibold text-[#20232B] dark:text-[#F4F5F7]" style={fontHeading}>Monthly Revenue Series</h3>
          <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF] mb-4">Subscription and RFQ revenue by month from platform analytics.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <caption className="sr-only">Monthly subscription and RFQ revenue series</caption>
              <thead>
                <tr className="border-b border-[#CBD2DE] dark:border-[#272B36] text-left">
                  <th scope="col" className="py-2.5 pr-3 font-semibold">Month</th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">Subscription</th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">RFQ</th>
                  <th scope="col" className="py-2.5 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {platformAnalytics.monthlySeries.map((m) => (
                  <tr key={m.month} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70">
                    <td className="py-2.5 pr-3 font-medium">{m.month}</td>
                    <td className="py-2.5 pr-3"><span className={ui.mono} style={fontMono}>{formatCurrency(m.subscription)}</span></td>
                    <td className="py-2.5 pr-3"><span className={ui.mono} style={fontMono}>{formatCurrency(m.rfq)}</span></td>
                    <td className="py-2.5"><span className={ui.mono} style={fontMono}>{formatCurrency(m.subscription + m.rfq)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className={`${ui.card} p-5`}>
          <h3 className="text-base font-semibold text-[#20232B] dark:text-[#F4F5F7]" style={fontHeading}>Plan Movement</h3>
          <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF] mb-4">Derived from plan subscription transaction history.</p>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt>New paid subscriptions</dt><dd className={ui.mono} style={fontMono}>{planChanges.new}</dd></div>
            <div className="flex justify-between"><dt>Upgrades</dt><dd className={ui.mono} style={fontMono}>{planChanges.upgrades}</dd></div>
            <div className="flex justify-between"><dt>Downgrades</dt><dd className={ui.mono} style={fontMono}>{planChanges.downgrades}</dd></div>
            <div className="flex justify-between"><dt>Cancellations to Free</dt><dd className={ui.mono} style={fontMono}>{planChanges.cancelled}</dd></div>
          </dl>
          <div className={`${ui.panel} mt-4 p-3 text-xs text-[#525C6E] dark:text-[#9CA3AF]`}>
            Counts reflect recorded plan subscription transactions. If your data model adds explicit churn events, this block can be extended without changing the layout.
          </div>
        </div>
      </div>
    </section>
  );
}

function SupplierPerformance({
  ui,
  fontMono,
  rows,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  rows: Array<{
    vendor: ReturnType<typeof useMarketplace>['vendors'][number];
    quoteCount: number;
    acceptedCount: number;
    unlockedCount: number;
    revenue: number;
    listingCount: number;
    conversion: number;
  }>;
}) {
  return (
    <section>
      <SectionHeader
        title="Supplier Performance"
        description="Supplier activity, RFQ conversion, listing footprint, and recorded revenue contribution from live data."
      />
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm border-collapse min-w-[900px]">
          <caption className="sr-only">Supplier performance metrics by vendor</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Supplier</th>
              <th scope="col" className="px-4 py-3 font-semibold">Plan</th>
              <th scope="col" className="px-4 py-3 font-semibold">KYC</th>
              <th scope="col" className="px-4 py-3 font-semibold">Active Listings</th>
              <th scope="col" className="px-4 py-3 font-semibold">RFQs</th>
              <th scope="col" className="px-4 py-3 font-semibold">Accepted</th>
              <th scope="col" className="px-4 py-3 font-semibold">Conversion</th>
              <th scope="col" className="px-4 py-3 font-semibold">Recorded Revenue</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.vendor.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70 align-top">
                <th scope="row" className="px-4 py-3 text-left font-medium text-[#20232B] dark:text-[#F4F5F7]">
                  <div>{row.vendor.name}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{row.vendor.id}</div>
                </th>
                <td className="px-4 py-3"><span style={fontMono} className={ui.mono}>{row.vendor.planId}</span></td>
                <td className="px-4 py-3">
                  <StatusPill tone={row.vendor.kycStatus === 'verified' ? 'good' : 'warn'}>
                    {row.vendor.kycStatus}
                  </StatusPill>
                </td>
                <td className="px-4 py-3" style={fontMono}>{row.listingCount}</td>
                <td className="px-4 py-3" style={fontMono}>{row.quoteCount}</td>
                <td className="px-4 py-3" style={fontMono}>{row.acceptedCount}</td>
                <td className="px-4 py-3" style={fontMono}>{row.conversion}%</td>
                <td className="px-4 py-3" style={fontMono}>{formatCurrency(row.revenue)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td className="px-4 py-6" colSpan={8}><EmptyState title="No suppliers found" detail="Supplier records will appear when vendors exist in context." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RevenueAnalytics({
  ui,
  fontMono,
  platformAnalytics,
  subscriptionRevenue,
  rfqRevenue,
  totalRefundAmount,
  failedPayments,
  refundedPayments,
  quoteRequests,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  platformAnalytics: ReturnType<typeof useMarketplace>['platformAnalytics'];
  subscriptionRevenue: number;
  rfqRevenue: number;
  totalRefundAmount: number;
  failedPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
  refundedPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
  quoteRequests: ReturnType<typeof useMarketplace>['quoteRequests'];
}) {
  const unlocked = quoteRequests.filter((q) => q.isUnlockedBySeller).length;
  const conversion = quoteRequests.length ? Math.round((unlocked / quoteRequests.length) * 100) : 0;
  return (
    <section>
      <SectionHeader
        title="Revenue Analytics"
        description="MRR indicators, plan revenue, RFQ revenue, conversion, and payment outcomes from platform records."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <KpiCard label="MRR Estimate" value={formatCurrency(Object.entries(platformAnalytics.activeByPlan).reduce((s, [id, c]) => s + c * (id === 'starter' ? 1000 : id === 'growth' ? 2500 : id === 'enterprise' ? 4000 : 0), 0))} detail="Active suppliers by plan monthly price" />
        <KpiCard label="Subscription Revenue" value={formatCurrency(subscriptionRevenue)} detail="Recorded plan/subscription transactions" />
        <KpiCard label="RFQ Revenue" value={formatCurrency(rfqRevenue)} detail="Verified/pending RFQ unlock charges as recorded" />
        <KpiCard label="Unlock Conversion" value={`${conversion}%`} detail={`${unlocked} unlocked of ${quoteRequests.length} RFQs`} />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`${ui.card} p-5`}>
          <h3 className="text-base font-semibold mb-4" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>Revenue by Plan</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Revenue and active suppliers by subscription plan</caption>
              <thead><tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]"><th scope="col" className="py-2 pr-3">Plan</th><th scope="col" className="py-2 pr-3">Active Suppliers</th><th scope="col" className="py-2">Recorded Revenue</th></tr></thead>
              <tbody>
                {(Object.keys(platformAnalytics.revenueByPlan) as Array<keyof typeof platformAnalytics.revenueByPlan>).map((planId) => (
                  <tr key={planId} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70">
                    <th scope="row" className="py-2 pr-3 text-left font-medium"><span style={fontMono} className={ui.mono}>{planId}</span></th>
                    <td className="py-2 pr-3" style={fontMono}>{platformAnalytics.activeByPlan[planId]}</td>
                    <td className="py-2" style={fontMono}>{formatCurrency(platformAnalytics.revenueByPlan[planId])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className={`${ui.card} p-5`}>
          <h3 className="text-base font-semibold mb-4" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>Failures, Refunds & Credits</h3>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt>Failed payments</dt><dd style={fontMono} className={ui.mono}>{failedPayments.length}</dd></div>
            <div className="flex justify-between"><dt>Refunded RFQ payments</dt><dd style={fontMono} className={ui.mono}>{refundedPayments.length}</dd></div>
            <div className="flex justify-between"><dt>Total refund amount</dt><dd style={fontMono} className={ui.mono}>{formatCurrency(totalRefundAmount)}</dd></div>
            <div className="flex justify-between"><dt>Payment failures (analytics)</dt><dd style={fontMono} className={ui.mono}>{platformAnalytics.paymentFailures}</dd></div>
          </dl>
          <div className={`${ui.panel} mt-4 p-3 text-xs text-[#525C6E] dark:text-[#9CA3AF]`}>
            Credits and refunds are tracked through refund records and billing transaction status. All values are sourced from context records.
          </div>
        </div>
      </div>
    </section>
  );
}

function RfqPayments({
  ui,
  fontMono,
  rfqPayments,
  vendors,
  quoteRequests,
  onVerify,
  onFail,
  onRefundRequest,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  rfqPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
  vendors: ReturnType<typeof useMarketplace>['vendors'];
  quoteRequests: ReturnType<typeof useMarketplace>['quoteRequests'];
  onVerify: (id: string, evidenceReference: string) => void;
  onFail: (id: string, reason: string) => void;
  onRefundRequest: (id: string, reason: string) => void;
}) {
  const [failReasons, setFailReasons] = useState<Record<string, string>>({});
  const [evidenceRefs, setEvidenceRefs] = useState<Record<string, string>>({});
  const vendorName = (id: string) => vendors.find((v) => v.id === id)?.name ?? id;
  const quoteRef = (id: string) => quoteRequests.find((q) => q.id === id)?.eventContext.eventName ?? id;
  return (
    <section>
      <SectionHeader
        title="RFQ Payment Verification"
        description="Review pending unlock payments. Verification opens RFQ details only through the platform payment verification action."
      />
      <div className={`${ui.panel} p-4 mb-4 text-sm text-[#525C6E] dark:text-[#9CA3AF] flex gap-3`}>
        <Lock className="h-5 w-5 text-[#1E3A5F] dark:text-[#A8CCF5] shrink-0" aria-hidden="true" />
        <p>Payment verification is an administrative action. Frontend quote views must not unlock RFQ contacts without a verified payment record.</p>
      </div>
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[1050px]">
          <caption className="sr-only">RFQ payment verification queue and payment records</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Payment</th>
              <th scope="col" className="px-4 py-3 font-semibold">Supplier</th>
              <th scope="col" className="px-4 py-3 font-semibold">RFQ</th>
              <th scope="col" className="px-4 py-3 font-semibold">Fee</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Requested</th>
              <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rfqPayments.map((payment) => (
              <tr key={payment.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70 align-top">
                <th scope="row" className="px-4 py-3 text-left font-medium">
                  <div style={fontMono} className={ui.mono}>{payment.id}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">{payment.method} · <span style={fontMono}>{payment.reference}</span></div>
                </th>
                <td className="px-4 py-3">{vendorName(payment.vendorId)}</td>
                <td className="px-4 py-3">
                  <div>{quoteRef(payment.quoteId)}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{payment.quoteId}</div>
                </td>
                <td className="px-4 py-3" style={fontMono}>{formatCurrency(payment.feeKes)}</td>
                <td className="px-4 py-3">
                  <StatusPill tone={payment.status === 'verified' ? 'good' : payment.status === 'pending_verification' ? 'warn' : payment.status === 'refunded' ? 'info' : 'bad'}>
                    {payment.status}
                  </StatusPill>
                </td>
                <td className="px-4 py-3 text-xs text-[#525C6E] dark:text-[#9CA3AF]">{formatDateTime(payment.requestedAt)}</td>
                <td className="px-4 py-3">
                  {payment.status === 'pending_verification' && payment.method === 'manual' ? (
                    <div className="space-y-2 min-w-[240px]">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={ui.btnPrimary}
                          onClick={() =>
                            onVerify(
                              payment.id,
                              evidenceRefs[payment.id]?.trim() || payment.reference
                            )
                          }
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Verify
                        </button>
                      </div>
                      <label className="block">
                        <span className="sr-only">Payment evidence reference for {payment.id}</span>
                        <input
                          className={`${ui.input} min-h-[44px]`}
                          value={evidenceRefs[payment.id] ?? ''}
                          onChange={(e) => setEvidenceRefs((p) => ({ ...p, [payment.id]: e.target.value }))}
                          placeholder="Bank or payment evidence reference"
                        />
                      </label>
                      <label className="block">
                        <span className="sr-only">Failure reason for {payment.id}</span>
                        <input
                          className={`${ui.input} min-h-[44px]`}
                          value={failReasons[payment.id] ?? ''}
                          onChange={(e) => setFailReasons((p) => ({ ...p, [payment.id]: e.target.value }))}
                          placeholder="Failure reason"
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={ui.btnDanger}
                          onClick={() => onFail(payment.id, failReasons[payment.id]?.trim() || 'Payment could not be verified')}
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" /> Mark Failed
                        </button>
                        <button
                          type="button"
                          className={ui.btnSecondary}
                          onClick={() => onRefundRequest(payment.id, failReasons[payment.id]?.trim() || 'Refund requested by administrator')}
                        >
                          Request Refund
                        </button>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                      {payment.status === 'failed' ? payment.failureReason || 'Failed' : payment.status === 'verified' ? `Verified ${formatDateTime(payment.verifiedAt)}` : 'No action'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {rfqPayments.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6"><EmptyState title="No RFQ payments" detail="RFQ unlock payment records will appear here." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RefundsCredits({
  ui,
  fontMono,
  refundRecords,
  vendors,
  rfqPayments,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  refundRecords: ReturnType<typeof useMarketplace>['refundRecords'];
  vendors: ReturnType<typeof useMarketplace>['vendors'];
  rfqPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
}) {
  const vendorName = (id?: string) => vendors.find((v) => v.id === id)?.name ?? id ?? 'Unknown vendor';
  return (
    <section>
      <SectionHeader
        title="Refunds & Credits"
        description="Track refund requests, approvals, and processed amounts. Credit/refund records come from the platform state."
      />
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[900px]">
          <caption className="sr-only">Refund and credit records</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Refund</th>
              <th scope="col" className="px-4 py-3 font-semibold">Vendor</th>
              <th scope="col" className="px-4 py-3 font-semibold">Payment</th>
              <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Reason</th>
              <th scope="col" className="px-4 py-3 font-semibold">Created</th>
            </tr>
          </thead>
          <tbody>
            {refundRecords.map((r) => {
              const payment = rfqPayments.find((p) => p.id === r.paymentId);
              return (
                <tr key={r.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70 align-top">
                  <th scope="row" className="px-4 py-3 text-left font-medium" style={fontMono}>{r.id}</th>
                  <td className="px-4 py-3">{vendorName(r.vendorId)}</td>
                  <td className="px-4 py-3" style={fontMono}>{payment?.id ?? r.paymentId ?? 'N/A'}</td>
                  <td className="px-4 py-3" style={fontMono}>{formatCurrency(r.amountKes)}</td>
                  <td className="px-4 py-3"><StatusPill tone={r.status === 'processed' || r.status === 'approved' ? 'good' : r.status === 'rejected' ? 'bad' : 'warn'}>{r.status}</StatusPill></td>
                  <td className="px-4 py-3">{r.reason}</td>
                  <td className="px-4 py-3 text-xs text-[#525C6E] dark:text-[#9CA3AF]">{formatDateTime(r.createdAt)}</td>
                </tr>
              );
            })}
            {refundRecords.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6"><EmptyState title="No refund records" detail="Refund and credit requests will appear here when created." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ApprovalsCentre({
  ui,
  fontMono,
  approvalRequests,
  activeEmployeeId,
  onDecide,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  approvalRequests: ApprovalRequest[];
  activeEmployeeId?: string;
  onDecide: (id: string, decision: 'approved' | 'rejected', note?: string) => void;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  return (
    <section>
      <SectionHeader
        title="Approval Centre"
        description="Approve or reject requests that require administrative oversight. Decisions are recorded through platform actions."
      />
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[980px]">
          <caption className="sr-only">Approval requests requiring administrative decision</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Request</th>
              <th scope="col" className="px-4 py-3 font-semibold">Type</th>
              <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Decision</th>
            </tr>
          </thead>
          <tbody>
            {approvalRequests.map((req) => {
              const hasDecided = req.decisions.some((d) => d.employeeId === activeEmployeeId);
              return (
                <tr key={req.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70 align-top">
                  <th scope="row" className="px-4 py-3 text-left">
                    <div className="font-medium">{req.subject}</div>
                    <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-1">{req.description}</div>
                    <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-1" style={fontMono}>{req.id} · {req.department}</div>
                  </th>
                  <td className="px-4 py-3"><span style={fontMono} className={ui.mono}>{req.type}</span></td>
                  <td className="px-4 py-3" style={fontMono}>{req.amountKes ? formatCurrency(req.amountKes) : 'N/A'}</td>
                  <td className="px-4 py-3">
                    <StatusPill tone={req.status === 'approved' ? 'good' : req.status === 'rejected' ? 'bad' : 'warn'}>{req.status}</StatusPill>
                    <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-1" style={fontMono}>
                      {req.decisions.length}/{req.requiredApprovals} approvals
                    </div>
                  </td>
                  <td className="px-4 py-3 min-w-[260px]">
                    {req.status === 'pending' ? (
                      <div className="space-y-2">
                        <label className="block">
                          <span className="sr-only">Decision note for {req.id}</span>
                          <input
                            className={`${ui.input} min-h-[44px]`}
                            value={notes[req.id] ?? ''}
                            onChange={(e) => setNotes((p) => ({ ...p, [req.id]: e.target.value }))}
                            placeholder="Optional note"
                          />
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className={ui.btnPrimary} disabled={hasDecided} onClick={() => onDecide(req.id, 'approved', notes[req.id])}>
                            Approve
                          </button>
                          <button type="button" className={ui.btnDanger} disabled={hasDecided} onClick={() => onDecide(req.id, 'rejected', notes[req.id])}>
                            Reject
                          </button>
                        </div>
                        {hasDecided && <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">You have already recorded a decision.</p>}
                      </div>
                    ) : (
                      <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">{req.resolvedAt ? `Resolved ${formatDateTime(req.resolvedAt)}` : 'Resolved'}</p>
                    )}
                  </td>
                </tr>
              );
            })}
            {approvalRequests.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6"><EmptyState title="No approval requests" detail="Requests requiring approval will appear here." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PricingConfig({
  ui,
  fontMono,
  platformConfig,
  onUpdatePlan,
  onUpdateRfq,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  platformConfig: ReturnType<typeof useMarketplace>['platformConfig'];
  onUpdatePlan: ReturnType<typeof useMarketplace>['updatePlatformPlan'];
  onUpdateRfq: ReturnType<typeof useMarketplace>['updateRfqConfig'];
}) {
  const [draftPlans, setDraftPlans] = useState(() =>
    Object.fromEntries(
      platformConfig.plans.map((p) => [
        p.id,
        {
          monthlyPriceKes: p.monthlyPriceKes,
          maxActiveProducts: p.maxActiveProducts ?? 0,
          unlimited: p.maxActiveProducts === null,
          maxStaffAccounts: p.maxStaffAccounts,
          maxLocations: p.maxLocations,
        },
      ])
    ) as Record<string, { monthlyPriceKes: number; maxActiveProducts: number; unlimited: boolean; maxStaffAccounts: number; maxLocations: number }>
  );
  const [rfqDraft, setRfqDraft] = useState({
    ratePercent: platformConfig.rfq.rate * 100,
    minFeeKes: platformConfig.rfq.minFeeKes,
    maxFeeKes: platformConfig.rfq.maxFeeKes,
    distributionLimit: platformConfig.rfq.distributionLimit,
    requireModerationApproval: platformConfig.rfq.requireModerationApproval,
  });

  return (
    <section>
      <SectionHeader
        title="Plans & Pricing Configuration"
        description="Edit central subscription plans and RFQ unlock configuration. Changes apply through platform config actions."
      />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-4">
        {platformConfig.plans.map((plan) => {
          const draft = draftPlans[plan.id];
          if (!draft) return null;
          return (
            <div key={plan.id} className={`${ui.card} p-5`}>
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-semibold" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>{plan.name}</h3>
                  <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{plan.id}</p>
                </div>
                <StatusPill tone={plan.isActive ? 'good' : 'neutral'}>{plan.isActive ? 'Active' : 'Inactive'}</StatusPill>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className={ui.label}>Monthly Price (KES)</span>
                  <input type="number" min={0} className={`${ui.input} min-h-[44px]`} style={fontMono} value={draft.monthlyPriceKes}
                    onChange={(e) => setDraftPlans((p) => ({ ...p, [plan.id]: { ...draft, monthlyPriceKes: Number(e.target.value) } }))} />
                </label>
                <label className="block">
                  <span className={ui.label}>Max Staff Accounts</span>
                  <input type="number" min={1} className={`${ui.input} min-h-[44px]`} style={fontMono} value={draft.maxStaffAccounts}
                    onChange={(e) => setDraftPlans((p) => ({ ...p, [plan.id]: { ...draft, maxStaffAccounts: Number(e.target.value) } }))} />
                </label>
                <label className="block">
                  <span className={ui.label}>Max Locations</span>
                  <input type="number" min={1} className={`${ui.input} min-h-[44px]`} style={fontMono} value={draft.maxLocations}
                    onChange={(e) => setDraftPlans((p) => ({ ...p, [plan.id]: { ...draft, maxLocations: Number(e.target.value) } }))} />
                </label>
                <label className="block">
                  <span className={ui.label}>Max Active Products</span>
                  <input type="number" min={0} disabled={draft.unlimited} className={`${ui.input} min-h-[44px] disabled:opacity-50`} style={fontMono} value={draft.maxActiveProducts}
                    onChange={(e) => setDraftPlans((p) => ({ ...p, [plan.id]: { ...draft, maxActiveProducts: Number(e.target.value) } }))} />
                </label>
              </div>
              <label className="mt-3 inline-flex items-center gap-2 min-h-[44px] text-sm">
                <input type="checkbox" checked={draft.unlimited} onChange={(e) => setDraftPlans((p) => ({ ...p, [plan.id]: { ...draft, unlimited: e.target.checked } }))} />
                <span>Unlimited active products</span>
              </label>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={ui.btnPrimary}
                  onClick={() =>
                    onUpdatePlan(plan.id, {
                      monthlyPriceKes: Math.max(0, draft.monthlyPriceKes),
                      maxActiveProducts: draft.unlimited ? null : Math.max(0, draft.maxActiveProducts),
                      maxStaffAccounts: Math.max(1, draft.maxStaffAccounts),
                      maxLocations: Math.max(1, draft.maxLocations),
                    })
                  }
                >
                  Save Plan
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className={`${ui.card} p-5`}>
        <h3 className="text-lg font-semibold mb-4" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>RFQ Fee Configuration</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <label className="block">
            <span className={ui.label}>Rate (%)</span>
            <input type="number" min={0} step={0.01} className={`${ui.input} min-h-[44px]`} style={fontMono} value={rfqDraft.ratePercent}
              onChange={(e) => setRfqDraft((p) => ({ ...p, ratePercent: Number(e.target.value) }))} />
          </label>
          <label className="block">
            <span className={ui.label}>Minimum Fee (KES)</span>
            <input type="number" min={0} className={`${ui.input} min-h-[44px]`} style={fontMono} value={rfqDraft.minFeeKes}
              onChange={(e) => setRfqDraft((p) => ({ ...p, minFeeKes: Number(e.target.value) }))} />
          </label>
          <label className="block">
            <span className={ui.label}>Maximum Fee (KES)</span>
            <input type="number" min={0} className={`${ui.input} min-h-[44px]`} style={fontMono} value={rfqDraft.maxFeeKes}
              onChange={(e) => setRfqDraft((p) => ({ ...p, maxFeeKes: Number(e.target.value) }))} />
          </label>
          <label className="block">
            <span className={ui.label}>Distribution Limit</span>
            <input type="number" min={1} className={`${ui.input} min-h-[44px]`} style={fontMono} value={rfqDraft.distributionLimit}
              onChange={(e) => setRfqDraft((p) => ({ ...p, distributionLimit: Number(e.target.value) }))} />
          </label>
        </div>
        <label className="mt-3 inline-flex items-center gap-2 min-h-[44px] text-sm">
          <input type="checkbox" checked={rfqDraft.requireModerationApproval}
            onChange={(e) => setRfqDraft((p) => ({ ...p, requireModerationApproval: e.target.checked }))} />
          <span>Require moderation approval before paid RFQ unlock</span>
        </label>
        <div className="mt-4">
          <button
            type="button"
            className={ui.btnPrimary}
            onClick={() =>
              onUpdateRfq({
                rate: Math.max(0, rfqDraft.ratePercent) / 100,
                minFeeKes: Math.max(0, rfqDraft.minFeeKes),
                maxFeeKes: Math.max(0, rfqDraft.maxFeeKes),
                distributionLimit: Math.max(1, Math.round(rfqDraft.distributionLimit)),
                requireModerationApproval: rfqDraft.requireModerationApproval,
              })
            }
          >
            Save RFQ Configuration
          </button>
        </div>
      </div>
    </section>
  );
}

function InvoicesExports({
  ui,
  fontMono,
  vendors,
  rfqPayments,
  refundRecords,
  platformAnalytics,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  vendors: ReturnType<typeof useMarketplace>['vendors'];
  rfqPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
  refundRecords: ReturnType<typeof useMarketplace>['refundRecords'];
  platformAnalytics: ReturnType<typeof useMarketplace>['platformAnalytics'];
}) {
  const exportInvoices = () => {
    const rows: unknown[][] = [['Invoice ID', 'Receipt ID', 'Vendor', 'Type', 'Date', 'Amount KES', 'Status', 'Reference']];
    for (const vendor of vendors) {
      for (const t of vendor.billingTransactions) {
        rows.push([t.invoiceId ?? '', t.receiptId ?? '', vendor.name, t.type, t.date, t.amountKes, t.status ?? '', t.reference ?? '']);
      }
    }
    downloadCsv('platform-invoices-receipts.csv', rows);
  };
  const exportPayments = () => {
    const rows: unknown[][] = [['Payment ID', 'Quote ID', 'Vendor', 'Fee KES', 'Method', 'Status', 'Requested At', 'Verified At', 'Reference']];
    for (const p of rfqPayments) {
      const vendor = vendors.find((v) => v.id === p.vendorId);
      rows.push([p.id, p.quoteId, vendor?.name ?? p.vendorId, p.feeKes, p.method, p.status, p.requestedAt, p.verifiedAt ?? '', p.reference]);
    }
    downloadCsv('rfq-payments.csv', rows);
  };
  const exportRefunds = () => {
    const rows: unknown[][] = [['Refund ID', 'Payment ID', 'Vendor', 'Amount KES', 'Status', 'Reason', 'Created At']];
    for (const r of refundRecords) {
      const vendor = vendors.find((v) => v.id === r.vendorId);
      rows.push([r.id, r.paymentId ?? '', vendor?.name ?? r.vendorId ?? '', r.amountKes, r.status, r.reason, r.createdAt]);
    }
    downloadCsv('refunds-credits.csv', rows);
  };

  return (
    <section>
      <SectionHeader
        title="Invoices & Exports"
        description="Export platform financial records for accounting, reconciliation, and reporting."
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className={`${ui.card} p-5`}>
          <FileText className="h-5 w-5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
          <h3 className="mt-3 font-semibold">Invoices & Receipts</h3>
          <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF] mt-1">All vendor billing transactions with invoice/receipt IDs.</p>
          <button type="button" className={`${ui.btnPrimary} mt-4 w-full`} onClick={exportInvoices}><Download className="h-4 w-4" aria-hidden="true" />Export CSV</button>
        </div>
        <div className={`${ui.card} p-5`}>
          <CreditCard className="h-5 w-5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
          <h3 className="mt-3 font-semibold">RFQ Payments</h3>
          <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF] mt-1">Payment verification, failures, and references.</p>
          <button type="button" className={`${ui.btnPrimary} mt-4 w-full`} onClick={exportPayments}><Download className="h-4 w-4" aria-hidden="true" />Export CSV</button>
        </div>
        <div className={`${ui.card} p-5`}>
          <Wallet className="h-5 w-5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
          <h3 className="mt-3 font-semibold">Refunds & Credits</h3>
          <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF] mt-1">Refund records and processing status.</p>
          <button type="button" className={`${ui.btnPrimary} mt-4 w-full`} onClick={exportRefunds}><Download className="h-4 w-4" aria-hidden="true" />Export CSV</button>
        </div>
      </div>
      <div className={`${ui.card} p-5`}>
        <h3 className="font-semibold mb-3" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>Finance Snapshot</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 text-sm">
          <div><dt className="text-[#525C6E] dark:text-[#9CA3AF]">Subscription revenue</dt><dd className={`${ui.mono} font-semibold`} style={fontMono}>{formatCurrency(platformAnalytics.subscriptionRevenue)}</dd></div>
          <div><dt className="text-[#525C6E] dark:text-[#9CA3AF]">RFQ revenue</dt><dd className={`${ui.mono} font-semibold`} style={fontMono}>{formatCurrency(platformAnalytics.rfqRevenue)}</dd></div>
          <div><dt className="text-[#525C6E] dark:text-[#9CA3AF]">Refunds</dt><dd className={`${ui.mono} font-semibold`} style={fontMono}>{formatCurrency(platformAnalytics.refunds)}</dd></div>
          <div><dt className="text-[#525C6E] dark:text-[#9CA3AF]">Payment failures</dt><dd className={`${ui.mono} font-semibold`} style={fontMono}>{platformAnalytics.paymentFailures}</dd></div>
        </dl>
      </div>
    </section>
  );
}

function ModerationQueue({
  ui,
  fontMono,
  moderationCases,
  quoteRequests,
  vendors,
  products,
  onCreate,
  onUpdate,
  activeEmployeeName,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  moderationCases: ModerationCase[];
  quoteRequests: ReturnType<typeof useMarketplace>['quoteRequests'];
  vendors: ReturnType<typeof useMarketplace>['vendors'];
  products: ReturnType<typeof useMarketplace>['products'];
  onCreate: ReturnType<typeof useMarketplace>['createModerationCase'];
  onUpdate: ReturnType<typeof useMarketplace>['updateModerationCase'];
  activeEmployeeName: string;
}) {
  const [subjectType, setSubjectType] = useState<ModerationCase['type']>('rfq');
  const [subjectId, setSubjectId] = useState('');
  const [risk, setRisk] = useState<ModerationCase['risk']>('medium');
  const [notes, setNotes] = useState('');

  const subjectOptions = useMemo(() => {
    if (subjectType === 'rfq') return quoteRequests.map((q) => ({ id: q.id, label: `${q.id} - ${q.eventContext.eventName}` }));
    if (subjectType === 'supplier_verification') return vendors.map((v) => ({ id: v.id, label: `${v.name} (${v.kycStatus})` }));
    if (subjectType === 'listing') return products.map((p) => ({ id: p.id, label: `${p.name} - ${p.category}` }));
    return vendors.map((v) => ({ id: v.id, label: `${v.name} report` }));
  }, [subjectType, quoteRequests, vendors, products]);

  const selectedLabel = subjectOptions.find((o) => o.id === subjectId)?.label ?? subjectId;

  return (
    <section>
      <SectionHeader
        title="Moderation Queue"
        description="Review RFQ quality, supplier verification, listings, and user reports. Decisions are logged through moderation actions."
      />
      <div className={`${ui.card} p-5 mb-4`}>
        <h3 className="font-semibold mb-3" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>Create Moderation Case</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <label className="block">
            <span className={ui.label}>Case Type</span>
            <select className={`${ui.input} min-h-[44px]`} value={subjectType} onChange={(e) => { setSubjectType(e.target.value as ModerationCase['type']); setSubjectId(''); }}>
              <option value="rfq">RFQ quality</option>
              <option value="supplier_verification">Supplier/KYC</option>
              <option value="listing">Listing review</option>
              <option value="user_report">User report</option>
            </select>
          </label>
          <label className="block xl:col-span-2">
            <span className={ui.label}>Subject</span>
            <select className={`${ui.input} min-h-[44px]`} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">Select a subject</option>
              {subjectOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={ui.label}>Risk</span>
            <select className={`${ui.input} min-h-[44px]`} value={risk} onChange={(e) => setRisk(e.target.value as ModerationCase['risk'])}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>
        <label className="block mt-3">
          <span className={ui.label}>Notes</span>
          <textarea className={`${ui.input} min-h-[96px]`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add moderation context, evidence, or requested action" />
        </label>
        <div className="mt-3">
          <button
            type="button"
            className={ui.btnPrimary}
            disabled={!subjectId}
            onClick={() => {
              onCreate({
                type: subjectType,
                subjectId,
                subjectLabel: selectedLabel || subjectId,
                submittedBy: activeEmployeeName,
                risk,
                notes: notes.trim() || 'No notes provided',
              });
              setNotes('');
              setSubjectId('');
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Create Case
          </button>
        </div>
      </div>

      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[980px]">
          <caption className="sr-only">Moderation cases and decisions</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Case</th>
              <th scope="col" className="px-4 py-3 font-semibold">Type</th>
              <th scope="col" className="px-4 py-3 font-semibold">Risk</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {moderationCases.map((item) => (
              <tr key={item.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70 align-top">
                <th scope="row" className="px-4 py-3 text-left">
                  <div className="font-medium">{item.subjectLabel}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{item.id} · {item.subjectId}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-1">{item.notes}</div>
                </th>
                <td className="px-4 py-3" style={fontMono}>{item.type}</td>
                <td className="px-4 py-3"><StatusPill tone={item.risk === 'high' ? 'bad' : item.risk === 'medium' ? 'warn' : 'neutral'}>{item.risk}</StatusPill></td>
                <td className="px-4 py-3"><StatusPill tone={item.status === 'approved' ? 'good' : item.status === 'rejected' ? 'bad' : item.status === 'escalated' ? 'warn' : 'info'}>{item.status}</StatusPill></td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={ui.btnSecondary} onClick={() => onUpdate(item.id, { status: 'in_review' })}>In Review</button>
                    <button type="button" className={ui.btnPrimary} onClick={() => onUpdate(item.id, { status: 'approved', resolution: 'Approved by administrator' })}>Approve</button>
                    <button type="button" className={ui.btnDanger} onClick={() => onUpdate(item.id, { status: 'rejected', resolution: 'Rejected by administrator' })}>Reject</button>
                  </div>
                </td>
              </tr>
            ))}
            {moderationCases.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6"><EmptyState title="No moderation cases" detail="Create a case from RFQs, suppliers, listings, or reports." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FraudFlags({
  ui,
  fontMono,
  quoteRequests,
  moderationCases,
  vendors,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  quoteRequests: ReturnType<typeof useMarketplace>['quoteRequests'];
  moderationCases: ModerationCase[];
  vendors: ReturnType<typeof useMarketplace>['vendors'];
}) {
  const flaggedQuotes = quoteRequests.filter((q) => q.qualityStatus === 'flagged' || q.qualityStatus === 'rejected' || q.duplicateOf);
  const highRiskCases = moderationCases.filter((c) => c.risk === 'high' || c.status === 'escalated');
  const vendorName = (id: string) => vendors.find((v) => v.id === id)?.name ?? id;
  return (
    <section>
      <SectionHeader
        title="Fraud Flags"
        description="Signals requiring trust review, including flagged RFQs, duplicates, and high-risk moderation cases."
      />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`${ui.card} p-5`}>
          <h3 className="font-semibold mb-3" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>Flagged RFQs</h3>
          <div className="space-y-3">
            {flaggedQuotes.map((q) => (
              <div key={q.id} className={`${ui.panel} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{q.eventContext.eventName}</p>
                    <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{q.id} · {vendorName(q.vendorId)}</p>
                  </div>
                  <StatusPill tone={q.qualityStatus === 'rejected' ? 'bad' : 'warn'}>{q.qualityStatus ?? 'flagged'}</StatusPill>
                </div>
                <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF] mt-2">{q.qualityNotes || 'Flagged by quality checks.'}</p>
                {q.duplicateOf && <p className="text-xs mt-2" style={fontMono}>Duplicate of: {q.duplicateOf}</p>}
              </div>
            ))}
            {flaggedQuotes.length === 0 && <EmptyState title="No flagged RFQs" detail="RFQs flagged by quality checks or duplicates will appear here." />}
          </div>
        </div>
        <div className={`${ui.card} p-5`}>
          <h3 className="font-semibold mb-3" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>High-Risk Moderation Cases</h3>
          <div className="space-y-3">
            {highRiskCases.map((c) => (
              <div key={c.id} className={`${ui.panel} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{c.subjectLabel}</p>
                    <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{c.id} · {c.type}</p>
                  </div>
                  <StatusPill tone="bad">{c.risk}</StatusPill>
                </div>
                <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF] mt-2">{c.notes}</p>
              </div>
            ))}
            {highRiskCases.length === 0 && <EmptyState title="No high-risk cases" detail="Escalated or high-risk moderation cases will appear here." />}
          </div>
        </div>
      </div>
    </section>
  );
}

function DistributionLimits({
  ui,
  fontMono,
  vendors,
  quoteRequests,
  platformConfig,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  vendors: ReturnType<typeof useMarketplace>['vendors'];
  quoteRequests: ReturnType<typeof useMarketplace>['quoteRequests'];
  platformConfig: ReturnType<typeof useMarketplace>['platformConfig'];
}) {
  return (
    <section>
      <SectionHeader
        title="Supplier Distribution Limits"
        description="Monitor how RFQs are distributed relative to the platform distribution limit and supplier capacity."
      />
      <div className={`${ui.panel} p-4 mb-4 text-sm text-[#525C6E] dark:text-[#9CA3AF]`}>
        Current RFQ distribution limit: <span className={ui.mono} style={fontMono}>{platformConfig.rfq.distributionLimit}</span> suppliers per RFQ.
      </div>
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[900px]">
          <caption className="sr-only">Supplier RFQ distribution and capacity metrics</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Supplier</th>
              <th scope="col" className="px-4 py-3 font-semibold">Plan</th>
              <th scope="col" className="px-4 py-3 font-semibold">Assigned RFQs</th>
              <th scope="col" className="px-4 py-3 font-semibold">Unlocked RFQs</th>
              <th scope="col" className="px-4 py-3 font-semibold">Daily RFQ Limit</th>
              <th scope="col" className="px-4 py-3 font-semibold">Monthly RFQ Limit</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((vendor) => {
              const assigned = quoteRequests.filter((q) => q.vendorId === vendor.id);
              const unlocked = assigned.filter((q) => q.isUnlockedBySeller);
              return (
                <tr key={vendor.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70">
                  <th scope="row" className="px-4 py-3 text-left font-medium">{vendor.name}</th>
                  <td className="px-4 py-3" style={fontMono}>{vendor.planId}</td>
                  <td className="px-4 py-3" style={fontMono}>{assigned.length}</td>
                  <td className="px-4 py-3" style={fontMono}>{unlocked.length}</td>
                  <td className="px-4 py-3" style={fontMono}>{formatCurrency(vendor.dailyRfqLimitKes ?? 3000)}</td>
                  <td className="px-4 py-3" style={fontMono}>{formatCurrency(vendor.monthlyRfqLimitKes ?? 30000)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SupportTicketsView({
  ui,
  fontMono,
  tickets,
  employees,
  onUpdate,
  onAddMessage,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  tickets: SupportTicket[];
  employees: PlatformEmployee[];
  onUpdate: ReturnType<typeof useMarketplace>['updateSupportTicket'];
  onAddMessage: ReturnType<typeof useMarketplace>['addSupportTicketMessage'];
}) {
  const [selectedId, setSelectedId] = useState<string>(tickets[0]?.id ?? '');
  const selected = tickets.find((t) => t.id === selectedId) ?? tickets[0];
  const [reply, setReply] = useState('');
  const [internal, setInternal] = useState(false);

  return (
    <section>
      <SectionHeader
        title="Support Tickets"
        description="Triage customer and supplier issues, assign owners, update status, and record public or internal replies."
      />
      <div className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-4">
        <div className={`${ui.card} p-3 max-h-[720px] overflow-y-auto`}>
          <div className="space-y-2">
            {tickets.map((ticket) => {
              const active = selected?.id === ticket.id;
              return (
                <button
                  key={ticket.id}
                  type="button"
                  className={`w-full text-left rounded-xl border px-3 py-3 min-h-[44px] ${active ? 'border-[#1E3A5F] bg-[#1E3A5F]/8 dark:bg-[#1E3A5F]/20' : 'border-[#CBD2DE] dark:border-[#272B36] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]'}`}
                  onClick={() => setSelectedId(ticket.id)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm">{ticket.subject}</span>
                    <StatusPill tone={['resolved', 'closed'].includes(ticket.status) ? 'good' : ticket.priority === 'urgent' ? 'bad' : 'warn'}>{ticket.status}</StatusPill>
                  </div>
                  <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-1" style={fontMono}>{ticket.id} · {ticket.requesterType}</p>
                </button>
              );
            })}
            {tickets.length === 0 && <EmptyState title="No support tickets" detail="Tickets created by customers or suppliers will appear here." />}
          </div>
        </div>

        <div className={`${ui.card} p-5 min-w-0`}>
          {selected ? (
            <>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <h3 className="text-xl font-semibold" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>{selected.subject}</h3>
                  <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF]">{selected.requesterName} · {selected.requesterEmail}</p>
                  <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-1" style={fontMono}>{selected.id} · {formatDateTime(selected.createdAt)}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full lg:w-[360px]">
                  <label className="block">
                    <span className={ui.label}>Status</span>
                    <select className={`${ui.input} min-h-[44px]`} value={selected.status} onChange={(e) => onUpdate(selected.id, { status: e.target.value as SupportTicket['status'] })}>
                      {['new','assigned','in_progress','waiting_customer','waiting_department','escalated','resolved','closed'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className={ui.label}>Priority</span>
                    <select className={`${ui.input} min-h-[44px]`} value={selected.priority} onChange={(e) => onUpdate(selected.id, { priority: e.target.value as SupportTicket['priority'] })}>
                      {['low','normal','high','urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </label>
                  <label className="block sm:col-span-2">
                    <span className={ui.label}>Assignee</span>
                    <select className={`${ui.input} min-h-[44px]`} value={selected.assignedTo ?? ''} onChange={(e) => onUpdate(selected.id, { assignedTo: e.target.value || undefined })}>
                      <option value="">Unassigned</option>
                      {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                    </select>
                  </label>
                </div>
              </div>

              <div className="mt-5 space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {selected.messages.map((msg) => (
                  <div key={msg.id} className={`${ui.panel} p-4`}>
                    <div className="flex flex-wrap items-center gap-2 justify-between">
                      <p className="text-sm font-medium">{msg.author} {msg.isInternal ? <span className="text-[#1E3A5F] dark:text-[#A8CCF5]">(Internal)</span> : null}</p>
                      <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{formatDateTime(msg.at)}</p>
                    </div>
                    <p className="text-sm mt-2 text-[#20232B] dark:text-[#E5E7EB]">{msg.body}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
                <label className="block">
                  <span className={ui.label}>Reply</span>
                  <textarea className={`${ui.input} min-h-[96px]`} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a public reply or internal note" />
                </label>
                <div className="mt-3 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                  <label className="inline-flex items-center gap-2 min-h-[44px] text-sm">
                    <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
                    <span>Internal note (not visible to requester)</span>
                  </label>
                  <button
                    type="button"
                    className={ui.btnPrimary}
                    disabled={!reply.trim()}
                    onClick={() => {
                      onAddMessage(selected.id, reply, internal);
                      setReply('');
                    }}
                  >
                    Send Message
                  </button>
                </div>
              </div>
            </>
          ) : (
            <EmptyState title="No ticket selected" detail="Select a ticket to view details and respond." />
          )}
        </div>
      </div>
    </section>
  );
}

function AlertsView({
  ui,
  fontMono,
  notifications,
  activeEmployeeId,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  notifications: ReturnType<typeof useMarketplace>['platformNotifications'];
  activeEmployeeId: string;
}) {
  const critical = notifications.filter((n) => n.severity === 'critical');
  return (
    <section>
      <SectionHeader
        title="Alerts"
        description="Platform alerts requiring attention. This view highlights severity and read state for the active administrator."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <KpiCard label="Critical Alerts" value={String(critical.length)} detail="Severity marked critical" />
        <KpiCard label="Total Notifications" value={String(notifications.length)} detail="All platform notifications" />
        <KpiCard label="Unread for You" value={String(notifications.filter((n) => !n.readBy.includes(activeEmployeeId)).length)} detail="Based on active administrator read state" />
      </div>
      <div className={`${ui.card} p-5`}>
        <div className="space-y-3">
          {notifications.map((n) => (
            <div key={n.id} className={`${ui.panel} p-4`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{n.title}</p>
                  <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF] mt-1">{n.message}</p>
                  <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-2" style={fontMono}>{n.department} · {formatDateTime(n.createdAt)}{n.entityRef ? ` · ${n.entityRef}` : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill tone={n.severity === 'critical' ? 'bad' : n.severity === 'warning' ? 'warn' : 'info'}>{n.severity}</StatusPill>
                  <StatusPill tone={n.readBy.includes(activeEmployeeId) ? 'neutral' : 'good'}>{n.readBy.includes(activeEmployeeId) ? 'Read' : 'Unread'}</StatusPill>
                </div>
              </div>
            </div>
          ))}
          {notifications.length === 0 && <EmptyState title="No alerts" detail="Platform notifications and alerts will appear here." />}
        </div>
      </div>
    </section>
  );
}

interface EmployeeInviteInput {
  name: string;
  email: string;
  role: AdminRole;
  password: string;
}

function EmployeesRbac({
  ui,
  fontMono,
  users,
  onInvite,
  onUpdate,
  onResetPassword,
  onRevokeSessions,
  onViewActivity,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  users: AdminUserView[];
  onInvite: (input: EmployeeInviteInput) => Promise<boolean>;
  onUpdate: (id: string, patch: Partial<AdminUserView>) => Promise<boolean>;
  onResetPassword: (id: string, password: string) => Promise<boolean>;
  onRevokeSessions: (id: string) => Promise<void>;
  onViewActivity: (id: string) => Promise<UserActivity>;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('CUSTOMER_CARE_ADMIN');
  const [password, setPassword] = useState('');
  const [resetPasswords, setResetPasswords] = useState<Record<string, string>>({});
  const [activity, setActivity] = useState<UserActivity | null>(null);
  const [activityUser, setActivityUser] = useState<AdminUserView | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <section>
      <SectionHeader
        title="Employees & RBAC"
        description="Create server-authenticated administrators, manage role-bound permissions, reset credentials and review attributable activity."
      />
      <div className={`${ui.card} p-5 mb-4`}>
        <h3 className="font-semibold mb-3" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>Create administrator</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <label className="block"><span className={ui.label}>Full name</span><input className={`${ui.input} min-h-[44px]`} value={name} onChange={(e) => setName(e.target.value)} required /></label>
          <label className="block"><span className={ui.label}>Work email</span><input type="email" className={`${ui.input} min-h-[44px]`} value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="block">
            <span className={ui.label}>Role</span>
            <select className={`${ui.input} min-h-[44px]`} value={role} onChange={(e) => setRole(e.target.value as AdminRole)}>
              {ADMIN_ROLES.map((item) => <option key={item} value={item}>{ADMIN_ROLE_LABELS[item]}</option>)}
            </select>
          </label>
          <label className="block"><span className={ui.label}>Initial password</span><input type="password" autoComplete="new-password" className={`${ui.input} min-h-[44px]`} value={password} onChange={(e) => setPassword(e.target.value)} minLength={12} required /></label>
        </div>
        <p className="mt-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
          Use a password of at least 12 characters. Share it privately; MFA enrolment is required at first sign-in.
        </p>
        <div className="mt-3">
          <button
            type="button"
            className={ui.btnPrimary}
            disabled={busy || !name.trim() || !email.trim() || password.length < 12}
            onClick={async () => {
              setBusy(true);
              const ok = await onInvite({ name: name.trim(), email: email.trim(), role, password });
              setBusy(false);
              if (ok) { setName(''); setEmail(''); setPassword(''); }
            }}
          >
            <UserCog className="h-4 w-4" aria-hidden="true" /> Create administrator
          </button>
        </div>
      </div>

      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[1280px]">
          <caption className="sr-only">Server-side administrators, roles, MFA status and permissions</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Administrator</th>
              <th scope="col" className="px-4 py-3 font-semibold">Role</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">MFA</th>
              <th scope="col" className="px-4 py-3 font-semibold">Permissions</th>
              <th scope="col" className="px-4 py-3 font-semibold">Credentials &amp; history</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70 align-top">
                <th scope="row" className="px-4 py-3 text-left">
                  <div className="font-medium">{user.name}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{user.email}</div>
                  {user.isDemo && <div className="mt-1"><StatusPill tone="info">Demo account</StatusPill></div>}
                </th>
                <td className="px-4 py-3">
                  <select
                    className={`${ui.input} min-h-[44px]`}
                    value={user.role}
                    aria-label={`Role for ${user.name}`}
                    disabled={user.isDemo}
                    onChange={(e) => void onUpdate(user.id, { role: e.target.value as AdminRole })}
                  >
                    {ADMIN_ROLES.map((item) => <option key={item} value={item}>{ADMIN_ROLE_LABELS[item]}</option>)}
                  </select>
                  <div className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{user.department}</div>
                </td>
                <td className="px-4 py-3">
                  <label className="inline-flex items-center gap-2 min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={user.isActive}
                      disabled={user.isDemo}
                      onChange={(e) => void onUpdate(user.id, { isActive: e.target.checked })}
                    />
                    <span>{user.isActive ? 'Active' : 'Suspended'}</span>
                  </label>
                </td>
                <td className="px-4 py-3">
                  <label className="inline-flex items-center gap-2 min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={user.mfaEnabled}
                      disabled={user.isDemo || !user.mfaEnabled}
                      onChange={() => void onUpdate(user.id, { mfaEnabled: false })}
                    />
                    <span>{user.mfaEnabled ? 'Enrolled' : 'Not enrolled'}</span>
                  </label>
                  <p className="mt-1 max-w-[180px] text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                    Clearing enrolment revokes sessions; the administrator re-enrols at next sign-in.
                  </p>
                </td>
                <td className="px-4 py-3">
                  <div className="grid grid-cols-2 gap-2 min-w-[260px]">
                    {ADMIN_ACTIONS.map((permission) => (
                      <label key={permission} className="inline-flex items-center gap-2 min-h-[36px] text-xs">
                        <input
                          type="checkbox"
                          checked={user.permissions.includes(permission)}
                          disabled={user.isDemo}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? Array.from(new Set([...user.permissions, permission]))
                              : user.permissions.filter((item) => item !== permission);
                            void onUpdate(user.id, { permissions: next });
                          }}
                        />
                        <span style={fontMono}>{permission}</span>
                      </label>
                    ))}
                  </div>
                  <p className="mt-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>
                    {user.modules.length} modules in scope
                  </p>
                </td>
                <td className="px-4 py-3">
                  <div className="min-w-[230px] space-y-2">
                    <input
                      type="password"
                      autoComplete="new-password"
                      aria-label={`New password for ${user.name}`}
                      placeholder="New password (12+ characters)"
                      className={`${ui.input} min-h-[44px]`}
                      value={resetPasswords[user.id] ?? ''}
                      disabled={user.isDemo}
                      onChange={(e) => setResetPasswords((current) => ({ ...current, [user.id]: e.target.value }))}
                    />
                    <button
                      type="button"
                      className={`${ui.btnSecondary} w-full`}
                      disabled={user.isDemo || (resetPasswords[user.id] ?? '').length < 12}
                      onClick={async () => {
                        const value = resetPasswords[user.id];
                        if (!value) return;
                        setBusy(true);
                        const ok = await onResetPassword(user.id, value);
                        setBusy(false);
                        if (ok) setResetPasswords((current) => ({ ...current, [user.id]: '' }));
                      }}
                    >
                      Reset password
                    </button>
                    <button
                      type="button"
                      className={`${ui.btnSecondary} w-full`}
                      disabled={user.isDemo}
                      onClick={() => void onRevokeSessions(user.id)}
                    >
                      Revoke sessions
                    </button>
                    <button
                      type="button"
                      className={`${ui.btnSecondary} w-full`}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          setActivityUser(user);
                          setActivity(await onViewActivity(user.id));
                        } catch {
                          setActivity({ audit: [], logins: [] });
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      View activity
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {activity && activityUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onClick={() => setActivity(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-activity-title"
            className={`${ui.card} max-h-[85vh] w-full max-w-3xl overflow-y-auto p-5`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="admin-activity-title" className="text-xl font-semibold" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>
                  Activity: {activityUser.name}
                </h3>
                <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{activityUser.email}</p>
              </div>
              <button type="button" className={ui.btnSecondary} onClick={() => setActivity(null)}>Close</button>
            </div>
            <h4 className="mt-5 text-sm font-semibold">Administrative audit</h4>
            <div className="mt-2 space-y-2">
              {activity.audit.map((entry) => (
                <div key={entry.id} className={`${ui.panel} p-3 text-xs`}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span style={fontMono}>{formatDateTime(entry.at)}</span>
                    <span>{entry.action} · {entry.severity ?? 'info'}</span>
                  </div>
                  <p className="mt-1">{entry.details}</p>
                </div>
              ))}
              {activity.audit.length === 0 && <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF]">No audit entries recorded.</p>}
            </div>
            <h4 className="mt-5 text-sm font-semibold">Sign-in history</h4>
            <div className="mt-2 space-y-2">
              {activity.logins.map((entry, index) => (
                <div key={`login-${index}`} className={`${ui.panel} p-3 text-xs`} style={fontMono}>
                  {String(entry.at ?? entry.created_at ?? 'time unavailable')} · {String(entry.outcome ?? 'unknown')} · {String(entry.reason ?? '')}
                </div>
              ))}
              {activity.logins.length === 0 && <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF]">No sign-in history recorded.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function InternalTasksView({
  ui,
  fontMono,
  tasks,
  employees,
  onCreate,
  onUpdate,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  tasks: InternalTask[];
  employees: PlatformEmployee[];
  onCreate: ReturnType<typeof useMarketplace>['createInternalTask'];
  onUpdate: ReturnType<typeof useMarketplace>['updateInternalTask'];
}) {
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Platform Operations');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  return (
    <section>
      <SectionHeader title="Internal Tasks" description="Assign and track internal operational tasks across departments." />
      <div className={`${ui.card} p-5 mb-4`}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <label className="block xl:col-span-2"><span className={ui.label}>Task Title</span><input className={`${ui.input} min-h-[44px]`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Describe the task" /></label>
          <label className="block">
            <span className={ui.label}>Department</span>
            <select className={`${ui.input} min-h-[44px]`} value={department} onChange={(e) => setDepartment(e.target.value)}>
              {['Executive','Finance','Moderation','Customer Care','Platform Operations'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={ui.label}>Assignee</span>
            <select className={`${ui.input} min-h-[44px]`} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={ui.label}>Due Date</span>
            <input type="date" className={`${ui.input} min-h-[44px]`} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>
        <div className="mt-3">
          <button type="button" className={ui.btnPrimary} disabled={!title.trim()} onClick={() => { onCreate({ title: title.trim(), department, assigneeId: assigneeId || undefined, dueDate: dueDate || undefined }); setTitle(''); setDueDate(''); setAssigneeId(''); }}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Create Task
          </button>
        </div>
      </div>
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[900px]">
          <caption className="sr-only">Internal platform tasks</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Task</th>
              <th scope="col" className="px-4 py-3 font-semibold">Department</th>
              <th scope="col" className="px-4 py-3 font-semibold">Assignee</th>
              <th scope="col" className="px-4 py-3 font-semibold">Due</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70">
                <th scope="row" className="px-4 py-3 text-left font-medium">{task.title}<div className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{task.id}</div></th>
                <td className="px-4 py-3">{task.department}</td>
                <td className="px-4 py-3">{employees.find((e) => e.id === task.assigneeId)?.name ?? 'Unassigned'}</td>
                <td className="px-4 py-3" style={fontMono}>{task.dueDate ? formatDate(task.dueDate) : 'Not set'}</td>
                <td className="px-4 py-3">
                  <label className="block">
                    <span className="sr-only">Status for {task.title}</span>
                    <select className={`${ui.input} min-h-[44px]`} value={task.status} onChange={(e) => onUpdate(task.id, { status: e.target.value as InternalTask['status'] })}>
                      <option value="open">Open</option>
                      <option value="in_progress">In progress</option>
                      <option value="done">Done</option>
                    </select>
                  </label>
                </td>
              </tr>
            ))}
            {tasks.length === 0 && <tr><td colSpan={5} className="px-4 py-6"><EmptyState title="No internal tasks" detail="Create tasks to coordinate platform operations." /></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AnnouncementsView({
  ui,
  announcements,
  onCreate,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  announcements: ReturnType<typeof useMarketplace>['announcements'];
  onCreate: ReturnType<typeof useMarketplace>['createAnnouncement'];
}) {
  const [title, setTitle] = useState('');
  const [audience, setAudience] = useState('All suppliers');
  const [body, setBody] = useState('');
  return (
    <section>
      <SectionHeader title="Announcements" description="Publish operational announcements to platform audiences." />
      <div className={`${ui.card} p-5 mb-4`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block"><span className={ui.label}>Title</span><input className={`${ui.input} min-h-[44px]`} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="block">
            <span className={ui.label}>Audience</span>
            <select className={`${ui.input} min-h-[44px]`} value={audience} onChange={(e) => setAudience(e.target.value)}>
              {['All suppliers','Verified suppliers','Customers','Internal team','Finance team','Moderation team'].map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        </div>
        <label className="block mt-3"><span className={ui.label}>Message</span><textarea className={`${ui.input} min-h-[110px]`} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        <div className="mt-3">
          <button type="button" className={ui.btnPrimary} disabled={!title.trim() || !body.trim()} onClick={() => { onCreate({ title: title.trim(), body: body.trim(), audience }); setTitle(''); setBody(''); }}>
            Publish Announcement
          </button>
        </div>
      </div>
      <div className="space-y-3">
        {announcements.map((a) => (
          <article key={a.id} className={`${ui.card} p-5`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">{a.title}</h3>
                <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-1">{a.audience} · {formatDateTime(a.createdAt)} · {a.createdBy}</p>
              </div>
              <StatusPill tone="info">Announcement</StatusPill>
            </div>
            <p className="text-sm text-[#20232B] dark:text-[#E5E7EB] mt-3">{a.body}</p>
          </article>
        ))}
        {announcements.length === 0 && <EmptyState title="No announcements" detail="Published announcements will appear here." />}
      </div>
    </section>
  );
}

function NotificationsView({
  ui,
  fontMono,
  notifications,
  activeEmployeeId,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  notifications: ReturnType<typeof useMarketplace>['platformNotifications'];
  activeEmployeeId: string;
}) {
  return (
    <section>
      <SectionHeader
        title="Role-Based Notifications"
        description="Notifications routed by department and severity. Read state is shown for the active administrator."
      />
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[900px]">
          <caption className="sr-only">Role-based platform notifications</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Notification</th>
              <th scope="col" className="px-4 py-3 font-semibold">Department</th>
              <th scope="col" className="px-4 py-3 font-semibold">Severity</th>
              <th scope="col" className="px-4 py-3 font-semibold">Read State</th>
              <th scope="col" className="px-4 py-3 font-semibold">Created</th>
            </tr>
          </thead>
          <tbody>
            {notifications.map((n) => (
              <tr key={n.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70 align-top">
                <th scope="row" className="px-4 py-3 text-left font-medium">
                  <div>{n.title}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-1">{n.message}</div>
                </th>
                <td className="px-4 py-3">{n.department}</td>
                <td className="px-4 py-3"><StatusPill tone={n.severity === 'critical' ? 'bad' : n.severity === 'warning' ? 'warn' : 'info'}>{n.severity}</StatusPill></td>
                <td className="px-4 py-3"><StatusPill tone={n.readBy.includes(activeEmployeeId) ? 'neutral' : 'good'}>{n.readBy.includes(activeEmployeeId) ? 'Read' : 'Unread'}</StatusPill></td>
                <td className="px-4 py-3 text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{formatDateTime(n.createdAt)}</td>
              </tr>
            ))}
            {notifications.length === 0 && <tr><td colSpan={5} className="px-4 py-6"><EmptyState title="No notifications" detail="Role-based notifications will appear here." /></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AuditLogView({
  ui,
  fontMono,
  auditLogs,
  chainValid,
  loginHistory,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  auditLogs: AuditRow[];
  chainValid?: boolean;
  loginHistory: Record<string, unknown>[];
}) {
  return (
    <section>
      <SectionHeader
        title="Audit Log"
        description="Hash-chained record of server-side administrative actions. Entries are read-only in this interface."
        action={chainValid === undefined ? undefined : <StatusPill tone={chainValid ? 'good' : 'bad'}>{chainValid ? 'Chain verified' : 'Chain check failed'}</StatusPill>}
      />
      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm min-w-[980px]">
          <caption className="sr-only">Immutable platform audit log entries</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Time</th>
              <th scope="col" className="px-4 py-3 font-semibold">Actor</th>
              <th scope="col" className="px-4 py-3 font-semibold">Action</th>
              <th scope="col" className="px-4 py-3 font-semibold">Entity</th>
              <th scope="col" className="px-4 py-3 font-semibold">Details</th>
            </tr>
          </thead>
          <tbody>
            {auditLogs.map((log) => (
              <tr key={log.id} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70 align-top">
                <td className="px-4 py-3 text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{formatDateTime(log.at)}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{log.actorName}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{log.actorId}</div>
                </td>
                <td className="px-4 py-3">{log.action}</td>
                <td className="px-4 py-3">
                  <div style={fontMono} className={ui.mono}>{log.entityType}</div>
                  <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF]" style={fontMono}>{log.entityId}</div>
                </td>
                <td className="px-4 py-3">
                  <div>{log.details}</div>
                  <div className="mt-1"><StatusPill tone="neutral">Immutable</StatusPill></div>
                </td>
              </tr>
            ))}
            {auditLogs.length === 0 && <tr><td colSpan={5} className="px-4 py-6"><EmptyState title="No audit entries" detail="Administrative actions will be recorded here." /></td></tr>}
          </tbody>
        </table>
      </div>

      <div className={`${ui.card} mt-5 overflow-x-auto`}>
        <div className="px-4 py-3 border-b border-[#CBD2DE] dark:border-[#272B36]">
          <h3 className="text-sm font-semibold">Administrator sign-in history</h3>
          <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">Email addresses and network identifiers are masked or hashed.</p>
        </div>
        <table className="w-full text-sm min-w-[720px]">
          <caption className="sr-only">Administrator sign-in history</caption>
          <thead className="bg-[#F3F0EA] dark:bg-[#111318]">
            <tr className="text-left border-b border-[#CBD2DE] dark:border-[#272B36]">
              <th scope="col" className="px-4 py-3 font-semibold">Time</th>
              <th scope="col" className="px-4 py-3 font-semibold">Account</th>
              <th scope="col" className="px-4 py-3 font-semibold">Outcome</th>
              <th scope="col" className="px-4 py-3 font-semibold">Reason</th>
            </tr>
          </thead>
          <tbody>
            {loginHistory.map((entry, index) => (
              <tr key={`login-${index}`} className="border-b border-[#CBD2DE]/70 dark:border-[#272B36]/70">
                <td className="px-4 py-3 text-xs" style={fontMono}>{formatDateTime(String(entry.at ?? ''))}</td>
                <td className="px-4 py-3 text-xs" style={fontMono}>{String(entry.email_masked ?? 'unknown')}</td>
                <td className="px-4 py-3">{String(entry.outcome ?? 'unknown')}</td>
                <td className="px-4 py-3">{String(entry.reason ?? '')}</td>
              </tr>
            ))}
            {loginHistory.length === 0 && <tr><td colSpan={4} className="px-4 py-6"><EmptyState title="No sign-in history" detail="Administrator sign-in attempts will appear here." /></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AiAssistantView({
  ui,
  fontMono,
  platformAnalytics,
  pendingPayments,
  failedPayments,
  pendingApprovals,
  openTickets,
  openModeration,
  quoteRequests,
}: {
  ui: Ui;
  fontMono: React.CSSProperties;
  platformAnalytics: ReturnType<typeof useMarketplace>['platformAnalytics'];
  pendingPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
  failedPayments: ReturnType<typeof useMarketplace>['rfqPayments'];
  pendingApprovals: ApprovalRequest[];
  openTickets: SupportTicket[];
  openModeration: ModerationCase[];
  quoteRequests: ReturnType<typeof useMarketplace>['quoteRequests'];
}) {
  const flaggedRfqs = quoteRequests.filter((q) => q.qualityStatus === 'flagged' || q.qualityStatus === 'rejected' || q.duplicateOf).length;
  const staleTickets = openTickets.filter((t) => t.priority === 'urgent' || t.status === 'escalated').length;
  return (
    <section>
      <SectionHeader
        title="AI Operations Assistant"
        description="Read-only operational summary derived from current platform data. This assistant does not make decisions or execute actions."
      />
      <div className={`${ui.panel} p-4 mb-4 flex gap-3 text-sm text-[#525C6E] dark:text-[#9CA3AF]`}>
        <ShieldAlert className="h-5 w-5 text-[#1E3A5F] dark:text-[#A8CCF5] shrink-0" aria-hidden="true" />
        <p><span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">Read-only:</span> This summary is generated from live context data for awareness only. It cannot approve payments, issue refunds, change pricing, suspend users, or modify records.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`${ui.card} p-5`}>
          <h3 className="font-semibold mb-3" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>Operational Summary</h3>
          <ul className="space-y-3 text-sm text-[#20232B] dark:text-[#E5E7EB]">
            <li className="flex gap-2"><Activity className="h-4 w-4 mt-0.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" /><span><strong style={fontMono}>{pendingPayments.length}</strong> RFQ payments are waiting for verification; <strong style={fontMono}>{failedPayments.length}</strong> have failed.</span></li>
            <li className="flex gap-2"><BadgeCheck className="h-4 w-4 mt-0.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" /><span><strong style={fontMono}>{pendingApprovals.length}</strong> approval requests are pending administrative decisions.</span></li>
            <li className="flex gap-2"><MessageSquare className="h-4 w-4 mt-0.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" /><span><strong style={fontMono}>{openTickets.length}</strong> support tickets are open, including <strong style={fontMono}>{staleTickets}</strong> urgent/escalated tickets.</span></li>
            <li className="flex gap-2"><Shield className="h-4 w-4 mt-0.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" /><span><strong style={fontMono}>{openModeration.length}</strong> moderation cases are open and <strong style={fontMono}>{flaggedRfqs}</strong> RFQs are flagged, rejected, or duplicated.</span></li>
            <li className="flex gap-2"><CreditCard className="h-4 w-4 mt-0.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" /><span>Recorded revenue totals <strong style={fontMono}>{formatCurrency(platformAnalytics.subscriptionRevenue + platformAnalytics.rfqRevenue)}</strong> with <strong style={fontMono}>{formatCurrency(platformAnalytics.refunds)}</strong> in refunds.</span></li>
          </ul>
        </div>

        <div className={`${ui.card} p-5`}>
          <h3 className="font-semibold mb-3" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>Suggested Review Priorities</h3>
          <div className="space-y-3 text-sm">
            <div className={`${ui.panel} p-4`}>
              <p className="font-medium">Finance queue</p>
              <p className="text-[#525C6E] dark:text-[#9CA3AF] mt-1">Review pending RFQ verifications before suppliers follow up on unlock access. Confirm failure reasons for failed payments.</p>
            </div>
            <div className={`${ui.panel} p-4`}>
              <p className="font-medium">Trust & moderation</p>
              <p className="text-[#525C6E] dark:text-[#9CA3AF] mt-1">Inspect flagged or duplicate RFQs and high-risk moderation cases before they affect supplier distribution quality.</p>
            </div>
            <div className={`${ui.panel} p-4`}>
              <p className="font-medium">Support workload</p>
              <p className="text-[#525C6E] dark:text-[#9CA3AF] mt-1">Prioritize urgent or escalated tickets and assign owners where status is new or waiting on a department.</p>
            </div>
          </div>
          <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF] mt-4">Generated from current state at render time. No automated actions were taken.</p>
        </div>
      </div>
    </section>
  );
}
