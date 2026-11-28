import React, { useMemo, useState } from 'react';
import {
 Check,
 Plus,
 ShieldCheck,
 Trash2,
 UserCheck,
 Users,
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

 const [showAddForm, setShowAddForm] = useState(false);
 const [name, setName] = useState('');
 const [email, setEmail] = useState('');
 const [phone, setPhone] = useState('');
 const [rolePreset, setRolePreset] = useState<TeamRolePreset>('sales_coordinator');
 const [capabilities, setCapabilities] = useState<TeamCapability[]>(
 ROLE_PRESET_INFO.sales_coordinator.capabilities
 );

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
 <section className="mt-6 space-y-6">
 {/* Header */}
 <div className="flex flex-col gap-4 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 md:flex-row md:items-center md:justify-between">
 <div>
 <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">
 <Users className="h-3.5 w-3.5" aria-hidden="true" />
 Role-Based Staff Permissions
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Team Members & Administrative Capabilities
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Currently operating as{' '}
 <strong className="text-[#191714] dark:text-[#F2EEE7]">{activeMember.name}</strong> (
 {ROLE_PRESET_INFO[activeMember.rolePreset].label}). Click "Operate as
 Member" on any staff card to preview their access across Seller Studio.
 </p>
 </div>

 <button
 type="button"
 disabled={!canManageTeam}
 onClick={() => setShowAddForm((prev) => !prev)}
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 {showAddForm ? 'Close Member Form' : 'Add Team Member'}
 </button>
 </div>

 {!canManageTeam && (
 <div className="flex flex-col gap-3 rounded-sm border border-[#7A5D34]/40 bg-[#FAF7F2] dark:bg-[#1C1A18] p-4 sm:flex-row sm:items-center sm:justify-between text-xs">
 <span className="text-[#635B50] dark:text-[#B3A89A]">
 <strong className="text-[#191714] dark:text-[#F2EEE7]">{activeMember.name}</strong> does not
 have Team Management permissions. Switch to an Owner or Operations Manager
 below to edit team roles.
 </span>
 {teamMembers[0] && teamMembers[0].id !== activeMember.id && (
 <button
 type="button"
 onClick={() =>
 setActiveTeamMember(activeVendor.id, teamMembers[0].id)
 }
 className="rounded-md border border-[#1E3A5F] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 font-medium text-[#1E3A5F] whitespace-nowrap shrink-0 cursor-pointer"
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
 className="rounded-sm border border-[#1E3A5F]/30 bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-5"
 >
 <div className="border-b border-[#DCD3C6] dark:border-[#37332E] pb-4">
 <h3 className="font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Invite / Add Shop Team Member
 </h3>
 <p className="mt-0.5 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Choose a role preset, then fine-tune individual administrative capabilities.
 </p>
 </div>

 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Full Name</span>
 <input
 type="text"
 required
 value={name}
 onChange={(e) => setName(e.target.value)}
 placeholder="e.g. Maryanne Otieno"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Work Email</span>
 <input
 type="email"
 required
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 placeholder="maryanne@shop.co.ke"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Phone (Optional)</span>
 <input
 type="text"
 value={phone}
 onChange={(e) => setPhone(e.target.value)}
 placeholder="+254 712 000 000"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Role Preset</span>
 <select
 value={rolePreset}
 onChange={(e) =>
 handlePresetChange(e.target.value as TeamRolePreset)
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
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
 <p className="text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Administrative Capabilities
 </p>
 <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
 {TEAM_CAPABILITY_LIST.map((cap) => {
 const checked = capabilities.includes(cap.id);
 return (
 <label
 key={cap.id}
 className={`flex items-start gap-2.5 rounded-md border p-3 text-xs cursor-pointer ${
 checked
 ? 'border-[#1E3A5F] bg-[#F6F2EC] dark:bg-[#26231F]'
 : 'border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18]'
 }`}
 >
 <input
 type="checkbox"
 checked={checked}
 onChange={() => toggleNewMemberCapability(cap.id)}
 className="mt-0.5 h-4 w-4 accent-[#1E3A5F]"
 />
 <div>
 <p className="font-semibold text-[#191714] dark:text-[#F2EEE7]">{cap.label}</p>
 <p className="mt-0.5 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 {cap.description}
 </p>
 </div>
 </label>
 );
 })}
 </div>
 </div>

 <div className="flex justify-end gap-2.5 border-t border-[#DCD3C6] dark:border-[#37332E] pt-4">
 <button
 type="button"
 onClick={() => setShowAddForm(false)}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-4 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] cursor-pointer"
 >
 Cancel
 </button>
 <button
 type="submit"
 className="rounded-md bg-[#1E3A5F] px-5 py-2 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Add Team Member
 </button>
 </div>
 </form>
 )}

 {/* Team Members Directory & Capability Toggles */}
 <div className="space-y-4">
 {teamMembers.map((member) => {
 const isCurrentOperator = member.id === activeMember.id;
 const isOwner = member.rolePreset === 'owner';

 return (
 <article
 key={member.id}
 className={`rounded-sm border bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-4 ${
 isCurrentOperator ? 'border-[#1E3A5F]' : 'border-[#DCD3C6] dark:border-[#37332E]'
 }`}
 >
 <div className="flex flex-col gap-4 border-b border-[#EDE7DC] pb-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="flex items-start gap-3">
 <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1E3A5F] text-sm font-bold text-white dark:bg-blue-300 dark:text-[#191714]">
 {member.name
 .split(' ')
 .map((n) => n[0])
 .join('')
 .slice(0, 2)
 .toUpperCase()}
 </span>
 <div>
 <div className="flex flex-wrap items-center gap-2 text-xs">
 <span className="font-semibold text-[#7A5D34] dark:text-[#D4B27C]">
 {ROLE_PRESET_INFO[member.rolePreset].label}
 </span>
 <span aria-hidden="true" className="text-[#DCD3C6]">
 ·
 </span>
 <span className="text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 Added {formatDateShort(member.addedAt.slice(0, 10))}
 </span>
 {isCurrentOperator && (
 <>
 <span aria-hidden="true" className="text-[#DCD3C6]">
 ·
 </span>
 <span className="inline-flex items-center gap-1 font-semibold text-[#1E3A5F]">
 <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Active Operator
 </span>
 </>
 )}
 </div>
 <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {member.name}
 </h3>
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 {member.email}
 {member.phone ? ` · ${member.phone}` : ''}
 </p>
 </div>
 </div>

 <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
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

 {isCurrentOperator ? (
 <span className="inline-flex items-center gap-1 rounded-md border border-[#1E3A5F]/30 bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 text-xs font-medium text-[#1E3A5F]">
 <Check className="h-3.5 w-3.5" aria-hidden="true" />
 Operating Now
 </span>
 ) : (
 <button
 type="button"
 onClick={() =>
 setActiveTeamMember(activeVendor.id, member.id)
 }
 className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-1.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] hover:text-[#1E3A5F] cursor-pointer"
 >
 <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Operate as {member.name.split(' ')[0]}
 </button>
 )}

 {!isOwner && canManageTeam && (
 <button
 type="button"
 onClick={() => removeTeamMember(activeVendor.id, member.id)}
 className="inline-flex items-center gap-1 rounded-md border border-[#DCD3C6] dark:border-[#37332E] px-2.5 py-1.5 text-xs text-[#635B50] dark:text-[#B3A89A] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
 aria-label={`Remove ${member.name}`}
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 </div>

 {/* Granular Capability Matrix */}
 <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
 {TEAM_CAPABILITY_LIST.map((cap) => {
 const hasCap =
 isOwner || member.capabilities.includes(cap.id);
 const disabled = isOwner || !canManageTeam;

 return (
 <label
 key={cap.id}
 className={`flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-xs ${
 hasCap
 ? 'border-[#1E3A5F]/30 bg-[#F6F2EC] dark:bg-[#26231F]'
 : 'border-[#EDE7DC] bg-[#FAF7F2] dark:bg-[#1C1A18] opacity-70'
 } ${disabled ? 'cursor-default' : 'cursor-pointer hover:border-[#1E3A5F]'}`}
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
 className="mt-0.5 h-3.5 w-3.5 accent-[#1E3A5F]"
 />
 <div>
 <p className="font-medium text-[#191714] dark:text-[#F2EEE7]">{cap.label}</p>
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 {cap.description}
 </p>
 </div>
 </label>
 );
 })}
 </div>
 </article>
 );
 })}
 </div>
 </section>
 );
};
