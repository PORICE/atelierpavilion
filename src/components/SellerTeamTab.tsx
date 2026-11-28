import React, { useMemo, useState } from 'react';
import {
 Check,
 ChevronDown,
 Grid,
 List,
 Plus,
 Search,
 ShieldCheck,
 SlidersHorizontal,
 Trash2,
 UserCheck,
 Users,
 X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { TeamCapability, TeamRolePreset, Vendor } from '../types/rental';
import {
 getActiveTeamMember,
 getVendorTeamMembers,
 ROLE_PRESET_INFO,
 TEAM_CAPABILITY_LIST,
} from '../utils/operations';
import { formatDateShort } from '../utils/pricing';

interface SellerTeamTabProps {
 activeVendor: Vendor;
 canManageTeam: boolean;
}

const CAPABILITY_SHORT_LABEL: Record<TeamCapability, string> = {
 approve_quotes: 'Quotes',
 manage_inventory: 'Inventory',
 manage_dispatches: 'Dispatches',
 manage_team: 'Team',
 manage_billing: 'Billing',
 edit_shop_kyc: 'Shop & KYC',
};

function matchPresetFromCapabilities(
 caps: TeamCapability[],
 currentPreset: TeamRolePreset
): TeamRolePreset {
 if (currentPreset === 'owner') return 'owner';
 const sorted = [...caps].sort().join(',');
 for (const preset of [
 'operations_manager',
 'sales_coordinator',
 'warehouse_lead',
 'accountant',
 ] as TeamRolePreset[]) {
 if ([...ROLE_PRESET_INFO[preset].capabilities].sort().join(',') === sorted) {
 return preset;
 }
 }
 return 'custom';
}

export const SellerTeamTab: React.FC<SellerTeamTabProps> = ({
 activeVendor,
 canManageTeam,
}) => {
 const {
 setActiveTeamMember,
 addTeamMember,
 updateTeamMemberCapabilities,
 removeTeamMember,
 } = useMarketplace();

 const teamMembers = useMemo(
 () => getVendorTeamMembers(activeVendor),
 [activeVendor]
 );
 const activeMember = useMemo(
 () => getActiveTeamMember(activeVendor),
 [activeVendor]
 );

 const [viewMode, setViewMode] = useState<'directory' | 'matrix'>('directory');
 const [searchQuery, setSearchQuery] = useState('');
 const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
 const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

 const [showAddForm, setShowAddForm] = useState(false);
 const [name, setName] = useState('');
 const [email, setEmail] = useState('');
 const [phone, setPhone] = useState('');
 const [rolePreset, setRolePreset] = useState<TeamRolePreset>('sales_coordinator');
 const [capabilities, setCapabilities] = useState<TeamCapability[]>(
 ROLE_PRESET_INFO.sales_coordinator.capabilities
 );

 const filteredMembers = useMemo(() => {
 const q = searchQuery.trim().toLowerCase();
 if (!q) return teamMembers;
 return teamMembers.filter((m) => {
 const roleLabel = ROLE_PRESET_INFO[m.rolePreset].label.toLowerCase();
 return (
 m.name.toLowerCase().includes(q) ||
 m.email.toLowerCase().includes(q) ||
 roleLabel.includes(q)
 );
 });
 }, [teamMembers, searchQuery]);

 const handlePresetChange = (nextPreset: TeamRolePreset) => {
 setRolePreset(nextPreset);
 if (nextPreset !== 'custom') {
 setCapabilities([...ROLE_PRESET_INFO[nextPreset].capabilities]);
 }
 };

 const toggleNewMemberCapability = (cap: TeamCapability) => {
 const exists = capabilities.includes(cap);
 const next = exists
 ? capabilities.filter((c) => c !== cap)
 : [...capabilities, cap];
 setCapabilities(next);
 setRolePreset(matchPresetFromCapabilities(next, 'custom'));
 };

 const handleAddSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 const ok = addTeamMember(activeVendor.id, {
 name,
 email,
 phone,
 rolePreset,
 capabilities,
 });
 if (ok) {
 setName('');
 setEmail('');
 setPhone('');
 setRolePreset('sales_coordinator');
 setCapabilities([...ROLE_PRESET_INFO.sales_coordinator.capabilities]);
 setShowAddForm(false);
 }
 };

 const handleExistingPresetChange = (
 memberId: string,
 nextPreset: TeamRolePreset
 ) => {
 updateTeamMemberCapabilities(
 activeVendor.id,
 memberId,
 nextPreset,
 [...ROLE_PRESET_INFO[nextPreset].capabilities]
 );
 };

 const handleToggleExistingCapability = (
 memberId: string,
 currentPreset: TeamRolePreset,
 currentCaps: TeamCapability[],
 cap: TeamCapability
 ) => {
 const exists = currentCaps.includes(cap);
 const nextCaps = exists
 ? currentCaps.filter((c) => c !== cap)
 : [...currentCaps, cap];
 const nextPreset = matchPresetFromCapabilities(nextCaps, currentPreset);
 updateTeamMemberCapabilities(activeVendor.id, memberId, nextPreset, nextCaps);
 };

 return (
 <section className="mt-6 space-y-5">
 {/* Header & View Switcher */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
 <div>
 <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-sky-400">
 <Users className="h-3.5 w-3.5" aria-hidden="true" />
 Role-Based Staff Access · {teamMembers.length} member{teamMembers.length === 1 ? '' : 's'}
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 Team & Access Control
 </h2>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 Operating as{' '}
 <strong className="text-slate-900 dark:text-zinc-100">{activeMember.name}</strong> (
 {ROLE_PRESET_INFO[activeMember.rolePreset].label}). Switch operators to preview role permissions across Seller Studio.
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2 shrink-0">
 <div
 role="group"
 aria-label="Team view layout"
 className="inline-flex items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 p-0.5"
 >
 <button
 type="button"
 onClick={() => setViewMode('directory')}
 aria-pressed={viewMode === 'directory'}
 className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors cursor-pointer ${
 viewMode === 'directory'
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
 : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
 }`}
 >
 <List className="h-3.5 w-3.5" aria-hidden="true" />
 Directory
 </button>
 <button
 type="button"
 onClick={() => setViewMode('matrix')}
 aria-pressed={viewMode === 'matrix'}
 className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors cursor-pointer ${
 viewMode === 'matrix'
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
 : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
 }`}
 >
 <Grid className="h-3.5 w-3.5" aria-hidden="true" />
 Permission Matrix
 </button>
 </div>

 <button
 type="button"
 disabled={!canManageTeam}
 onClick={() => setShowAddForm((prev) => !prev)}
 className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer shadow-xs transition-colors"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 {showAddForm ? 'Close Form' : 'Add Member'}
 </button>
 </div>
 </div>

 {/* Search Filter */}
 {teamMembers.length > 1 && (
 <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-zinc-800 pt-4">
 <div className="relative w-full sm:w-72">
 <Search
 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500"
 aria-hidden="true"
 />
 <input
 type="text"
 value={searchQuery}
 onChange={(e) => setSearchQuery(e.target.value)}
 placeholder="Search name, email, or role..."
 aria-label="Search team members"
 className="h-9 w-full rounded-full border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 pl-8 pr-8 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 {searchQuery && (
 <button
 type="button"
 aria-label="Clear team search"
 onClick={() => setSearchQuery('')}
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100 cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 <p className="text-xs text-slate-500 dark:text-zinc-400">
 {viewMode === 'matrix'
 ? 'Click any capability cell to toggle staff permissions side-by-side.'
 : 'Expand "Permissions" on any staff row to customize capabilities.'}
 </p>
 </div>
 )}
 </div>

 {!canManageTeam && (
 <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] p-4 sm:flex-row sm:items-center sm:justify-between text-xs shadow-xs">
 <span className="text-slate-600 dark:text-zinc-400">
 <strong className="text-slate-900 dark:text-zinc-100">{activeMember.name}</strong> does not
 have Team Management permissions. Switch to an Owner or Operations Manager to edit staff roles.
 </span>
 {teamMembers[0] && teamMembers[0].id !== activeMember.id && (
 <button
 type="button"
 onClick={() =>
 setActiveTeamMember(activeVendor.id, teamMembers[0].id)
 }
 className="inline-flex h-8 items-center rounded-full border border-[#1E3A5F]/30 dark:border-sky-400/30 bg-slate-50 dark:bg-zinc-900 px-3.5 font-medium text-[#1E3A5F] dark:text-sky-400 hover:border-[#1E3A5F] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
 >
 Switch back to {teamMembers[0].name}
 </button>
 )}
 </div>
 )}

 {/* Inline Add Team Member Form (No Modal) */}
 {showAddForm && canManageTeam && (
 <form
 onSubmit={handleAddSubmit}
 className="rounded-2xl border border-[#1E3A5F]/25 dark:border-sky-400/25 bg-white dark:bg-[#18181B] p-6 space-y-5 shadow-xs"
 >
 <div className="border-b border-slate-200 dark:border-zinc-800 pb-4">
 <h3 className="font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
 Invite / Add Shop Team Member
 </h3>
 <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
 Choose a role preset, then fine-tune individual administrative capabilities.
 </p>
 </div>

 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Full Name</span>
 <input
 type="text"
 required
 value={name}
 onChange={(e) => setName(e.target.value)}
 placeholder="e.g. Maryanne Otieno"
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Work Email</span>
 <input
 type="email"
 required
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 placeholder="maryanne@shop.co.ke"
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Phone (Optional)</span>
 <input
 type="text"
 value={phone}
 onChange={(e) => setPhone(e.target.value)}
 placeholder="+254 712 000 000"
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Role Preset</span>
 <select
 value={rolePreset}
 onChange={(e) =>
 handlePresetChange(e.target.value as TeamRolePreset)
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 >
 {(Object.keys(ROLE_PRESET_INFO) as TeamRolePreset[])
 .filter((p) => p !== 'owner')
 .map((preset) => (
 <option key={preset} value={preset}>
 {ROLE_PRESET_INFO[preset].label}
 </option>
 ))}
 </select>
 </label>
 </div>

 <div>
 <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
 Administrative Capabilities
 </p>
 <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
 {TEAM_CAPABILITY_LIST.map((cap) => {
 const checked = capabilities.includes(cap.id);
 return (
 <label
 key={cap.id}
 className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs cursor-pointer transition-colors ${
 checked
 ? 'border-[#1E3A5F]/40 bg-[#1E3A5F]/5 dark:border-sky-400/40 dark:bg-sky-500/10'
 : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] hover:border-slate-300 dark:hover:border-zinc-700'
 }`}
 >
 <input
 type="checkbox"
 checked={checked}
 onChange={() => toggleNewMemberCapability(cap.id)}
 className="mt-0.5 h-4 w-4 accent-[#1E3A5F] dark:accent-sky-400"
 />
 <div>
 <p className="font-semibold text-slate-900 dark:text-zinc-100">{cap.label}</p>
 <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
 {cap.description}
 </p>
 </div>
 </label>
 );
 })}
 </div>
 </div>

 <div className="flex justify-end gap-2.5 border-t border-slate-200 dark:border-zinc-800 pt-4">
 <button
 type="button"
 onClick={() => setShowAddForm(false)}
 className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer"
 >
 Cancel
 </button>
 <button
 type="submit"
 className="inline-flex h-9 items-center rounded-full bg-[#1E3A5F] px-5 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer shadow-xs"
 >
 Add Team Member
 </button>
 </div>
 </form>
 )}

 {/* Empty search result */}
 {filteredMembers.length === 0 ? (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-10 text-center space-y-3 shadow-xs">
 <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
 No team members match &ldquo;{searchQuery}&rdquo;
 </p>
 <button
 type="button"
 onClick={() => setSearchQuery('')}
 className="inline-flex h-8 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer"
 >
 Clear search
 </button>
 </div>
 ) : viewMode === 'matrix' ? (
 /* SIDE-BY-SIDE PERMISSION MATRIX VIEW */
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden shadow-xs">
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Team member permissions matrix</caption>
 <thead>
 <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 text-slate-600 dark:text-zinc-400">
 <th scope="col" className="py-3.5 px-5 font-medium">Staff Member</th>
 <th scope="col" className="py-3.5 px-3 font-medium">Role</th>
 {TEAM_CAPABILITY_LIST.map((cap) => (
 <th
 key={cap.id}
 scope="col"
 title={cap.description}
 className="py-3.5 px-3 text-center font-medium whitespace-nowrap"
 >
 {CAPABILITY_SHORT_LABEL[cap.id]}
 </th>
 ))}
 <th scope="col" className="py-3.5 px-5 text-right font-medium">Operator</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
 {filteredMembers.map((member) => {
 const isOwner = member.rolePreset === 'owner';
 const isCurrentOperator = member.id === activeMember.id;
 return (
 <tr
 key={member.id}
 className={`transition-colors ${
 isCurrentOperator
 ? 'bg-[#1E3A5F]/[0.03] dark:bg-sky-500/[0.04]'
 : 'hover:bg-slate-50 dark:hover:bg-zinc-800/40'
 }`}
 >
 <td className="py-3.5 px-5">
 <div className="flex items-center gap-2.5">
 <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] text-[11px] font-bold text-white dark:bg-sky-400 dark:text-zinc-950">
 {member.name
 .split(' ')
 .map((n) => n[0])
 .join('')
 .slice(0, 2)
 .toUpperCase()}
 </span>
 <div className="min-w-0">
 <p className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
 {member.name}
 </p>
 <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
 {member.email}
 </p>
 </div>
 </div>
 </td>

 <td className="py-3.5 px-3 whitespace-nowrap">
 {!isOwner && canManageTeam ? (
 <select
 aria-label={`Role preset for ${member.name}`}
 value={member.rolePreset}
 onChange={(e) =>
 handleExistingPresetChange(
 member.id,
 e.target.value as TeamRolePreset
 )
 }
 className="h-7 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 text-[11px] font-medium text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none cursor-pointer"
 >
 {(Object.keys(ROLE_PRESET_INFO) as TeamRolePreset[])
 .filter((p) => p !== 'owner')
 .map((preset) => (
 <option key={preset} value={preset}>
 {ROLE_PRESET_INFO[preset].label}
 </option>
 ))}
 </select>
 ) : (
 <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:text-zinc-300">
 {ROLE_PRESET_INFO[member.rolePreset].label}
 </span>
 )}
 </td>

 {TEAM_CAPABILITY_LIST.map((cap) => {
 const hasCap = isOwner || member.capabilities.includes(cap.id);
 const disabled = isOwner || !canManageTeam;
 return (
 <td key={cap.id} className="py-3.5 px-3 text-center">
 <button
 type="button"
 role="switch"
 aria-checked={hasCap}
 aria-label={`${cap.label} for ${member.name}`}
 disabled={disabled}
 onClick={() =>
 handleToggleExistingCapability(
 member.id,
 member.rolePreset,
 member.capabilities,
 cap.id
 )
 }
 className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
 hasCap
 ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
 : 'border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-slate-300 dark:text-zinc-700'
 } ${disabled ? 'cursor-default opacity-80' : 'cursor-pointer hover:border-[#1E3A5F] dark:hover:border-sky-400'}`}
 >
 {hasCap ? (
 <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
 ) : (
 <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
 )}
 </button>
 </td>
 );
 })}

 <td className="py-3.5 px-5 text-right whitespace-nowrap">
 {isCurrentOperator ? (
 <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
 <ShieldCheck className="h-3 w-3" aria-hidden="true" />
 Active
 </span>
 ) : (
 <button
 type="button"
 onClick={() => setActiveTeamMember(activeVendor.id, member.id)}
 className="inline-flex h-7 items-center gap-1 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 text-[11px] font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 cursor-pointer transition-colors"
 >
 Switch
 </button>
 )}
 </td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>
 <div className="border-t border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 px-5 py-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
 {TEAM_CAPABILITY_LIST.map((cap) => (
 <span key={cap.id}>
 <strong className="text-slate-700 dark:text-zinc-300">{CAPABILITY_SHORT_LABEL[cap.id]}:</strong>{' '}
 {cap.description}
 </span>
 ))}
 </div>
 </div>
 ) : (
 /* COMPACT DIRECTORY VIEW WITH PROGRESSIVE DISCLOSURE DRAWER */
 <div className="space-y-3">
 {filteredMembers.map((member) => {
 const isCurrentOperator = member.id === activeMember.id;
 const isOwner = member.rolePreset === 'owner';
 const isExpanded = expandedMemberId === member.id;
 const effectiveCaps = isOwner
 ? TEAM_CAPABILITY_LIST.map((c) => c.id)
 : member.capabilities;
 const isConfirmingRemove = confirmRemoveId === member.id;

 return (
 <article
 key={member.id}
 className={`rounded-2xl border bg-white dark:bg-[#18181B] shadow-xs transition-all ${
 isCurrentOperator
 ? 'border-[#1E3A5F] ring-2 ring-[#1E3A5F]/10 dark:border-sky-400 dark:ring-sky-400/10'
 : 'border-slate-200 dark:border-zinc-800'
 }`}
 >
 <div className="p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
 <div className="flex items-start gap-3.5 min-w-0">
 <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] text-sm font-bold text-white dark:bg-sky-400 dark:text-zinc-950">
 {member.name
 .split(' ')
 .map((n) => n[0])
 .join('')
 .slice(0, 2)
 .toUpperCase()}
 </span>
 <div className="min-w-0 space-y-1">
 <div className="flex flex-wrap items-center gap-2">
 <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
 {member.name}
 </h3>
 <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-[#1E3A5F] dark:text-sky-400">
 {ROLE_PRESET_INFO[member.rolePreset].label}
 </span>
 {isCurrentOperator && (
 <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
 <ShieldCheck className="h-3 w-3" aria-hidden="true" />
 Operating Now
 </span>
 )}
 </div>
 <p className="text-xs text-slate-500 dark:text-zinc-400">
 {member.email}
 {member.phone ? ` · ${member.phone}` : ''}
 {' · '}
 Added {formatDateShort(member.addedAt.slice(0, 10))}
 </p>
 {/* Compact enabled capabilities summary chips */}
 <div className="flex flex-wrap items-center gap-1.5 pt-1">
 <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-zinc-400 tabular-nums mr-1">
 {effectiveCaps.length}/{TEAM_CAPABILITY_LIST.length} access:
 </span>
 {effectiveCaps.length === 0 ? (
 <span className="text-[11px] text-slate-400 dark:text-zinc-500">
 View-only
 </span>
 ) : (
 effectiveCaps.map((capId) => (
 <span
 key={capId}
 className="inline-flex items-center rounded-full bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:text-zinc-300"
 >
 {CAPABILITY_SHORT_LABEL[capId]}
 </span>
 ))
 )}
 </div>
 </div>
 </div>

 <div className="flex flex-wrap items-center gap-2 shrink-0">
 {!isOwner && canManageTeam && (
 <select
 aria-label={`Role preset for ${member.name}`}
 value={member.rolePreset}
 onChange={(e) =>
 handleExistingPresetChange(
 member.id,
 e.target.value as TeamRolePreset
 )
 }
 className="h-8 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none cursor-pointer"
 >
 {(Object.keys(ROLE_PRESET_INFO) as TeamRolePreset[])
 .filter((p) => p !== 'owner')
 .map((preset) => (
 <option key={preset} value={preset}>
 {ROLE_PRESET_INFO[preset].label}
 </option>
 ))}
 </select>
 )}

 <button
 type="button"
 aria-expanded={isExpanded}
 onClick={() =>
 setExpandedMemberId((prev) =>
 prev === member.id ? null : member.id
 )
 }
 className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
 isExpanded
 ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
 : 'border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:border-slate-400'
 }`}
 >
 <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
 Permissions
 <ChevronDown
 className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
 aria-hidden="true"
 />
 </button>

 {!isCurrentOperator && (
 <button
 type="button"
 onClick={() =>
 setActiveTeamMember(activeVendor.id, member.id)
 }
 className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:border-sky-400 dark:hover:text-sky-400 cursor-pointer transition-colors"
 >
 <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Operate as {member.name.split(' ')[0]}
 </button>
 )}

 {!isOwner && canManageTeam && (
 isConfirmingRemove ? (
 <div className="inline-flex items-center gap-1.5">
 <button
 type="button"
 onClick={() => {
 removeTeamMember(activeVendor.id, member.id);
 setConfirmRemoveId(null);
 }}
 className="inline-flex h-8 items-center rounded-full bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-500 cursor-pointer"
 >
 Confirm Remove
 </button>
 <button
 type="button"
 onClick={() => setConfirmRemoveId(null)}
 className="inline-flex h-8 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 text-xs text-slate-600 dark:text-zinc-400 cursor-pointer"
 >
 Cancel
 </button>
 </div>
 ) : (
 <button
 type="button"
 onClick={() => setConfirmRemoveId(member.id)}
 className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-zinc-700 text-slate-500 dark:text-zinc-400 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
 aria-label={`Remove ${member.name}`}
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )
 )}
 </div>
 </div>

 {/* Progressive Disclosure Permission Editor Drawer */}
 {isExpanded && (
 <div className="border-t border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-4 sm:p-5 space-y-3 rounded-b-2xl">
 <div className="flex items-center justify-between text-xs">
 <span className="font-semibold text-slate-900 dark:text-zinc-100">
 {isOwner
 ? 'Owner accounts hold full administrative access'
 : `Granular Capabilities for ${member.name}`}
 </span>
 {!isOwner && !canManageTeam && (
 <span className="text-[11px] text-slate-500 dark:text-zinc-400">
 Read-only (requires Manage Team permission)
 </span>
 )}
 </div>
 <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
 {TEAM_CAPABILITY_LIST.map((cap) => {
 const hasCap = isOwner || member.capabilities.includes(cap.id);
 const disabled = isOwner || !canManageTeam;

 return (
 <label
 key={cap.id}
 className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
 hasCap
 ? 'border-[#1E3A5F]/30 bg-white dark:border-sky-400/30 dark:bg-[#18181B]'
 : 'border-slate-200 dark:border-zinc-800 bg-white/60 dark:bg-[#18181B]/60 opacity-70'
 } ${disabled ? 'cursor-default' : 'cursor-pointer hover:border-[#1E3A5F] dark:hover:border-sky-400'}`}
 >
 <input
 type="checkbox"
 checked={hasCap}
 disabled={disabled}
 onChange={() =>
 handleToggleExistingCapability(
 member.id,
 member.rolePreset,
 member.capabilities,
 cap.id
 )
 }
 className="mt-0.5 h-3.5 w-3.5 accent-[#1E3A5F] dark:accent-sky-400"
 />
 <div>
 <p className="font-medium text-slate-900 dark:text-zinc-100">{cap.label}</p>
 <p className="text-[11px] text-slate-500 dark:text-zinc-400">
 {cap.description}
 </p>
 </div>
 </label>
 );
 })}
 </div>
 </div>
 )}
 </article>
 );
 })}
 </div>
 )}
 </section>
 );
};

