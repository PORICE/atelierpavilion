with open('src/components/SellerStudioView.tsx', 'r') as f:
    lines = f.readlines()

card1_new = [
    '  {/* Card 1: Total Earnings */}\n',
    '  <div className={`p-5 transition-shadow  ${AP_SURFACES.card}`}>\n',
    '  <div className="flex items-center justify-between">\n',
    '  <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">\n',
    '  Total Earnings\n',
    '  </p>\n',
    '  <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">\n',
    '    +13% MoM\n',
    '  </span>\n',
    '  </div>\n',
    '  <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">\n',
    '  {formatCurrency(studioStats.confirmedRevenue)}\n',
    '  </p>\n',
    '  <div className="mt-2.5 flex items-center gap-2 font-mono text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">\n',
    '    <span className="font-semibold text-emerald-600 dark:text-emerald-400">+KES {Math.round(studioStats.confirmedRevenue * 0.13).toLocaleString()}</span>\n',
    '    <span>·</span>\n',
    "    <span>{vendorQuotes.filter((q) => q.status === 'accepted').length} bookings</span>\n",
    '  </div>\n',
    '  </div>\n',
]

card4_new = [
    '  {/* Card 4: Wallet Balance */}\n',
    '  <div className={`p-5 transition-shadow  ${AP_SURFACES.card}`}>\n',
    '  <div className="flex items-center justify-between">\n',
    '  <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">\n',
    '  Ata Wallet\n',
    '  </p>\n',
    '  <span className="inline-flex items-center rounded-full bg-[#3157E8]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#3157E8] dark:text-[#8BA3FF]">\n',
    '    Active\n',
    '  </span>\n',
    '  </div>\n',
    '  <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums text-emerald-600 dark:text-emerald-400">\n',
    '  {formatCurrency(activeVendor.walletBalance)}\n',
    '  </p>\n',
    '  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono tabular-nums">\n',
    '    <span className="inline-flex items-center rounded-md bg-blue-500/10 px-1.5 py-0.5 text-blue-600 dark:text-blue-400 font-semibold">\n',
    '      Avl: {formatCurrency(activeVendor.walletBalance)}\n',
    '    </span>\n',
    '    <span className="inline-flex items-center rounded-md bg-amber-500/10 px-1.5 py-0.5 text-amber-600 dark:text-amber-400 font-semibold">\n',
    '      Hold: KES 0\n',
    '    </span>\n',
    '    <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-emerald-600 dark:text-emerald-400 font-semibold">\n',
    '      +3 Deposits\n',
    '    </span>\n',
    '  </div>\n',
    '  </div>\n',
]

# Find Card 1 index
c1_start = None
for i, l in enumerate(lines):
    if '{/* Card 1: Total Earnings */}' in l:
        c1_start = i
        break

c1_end = None
for i in range(c1_start, c1_start + 25):
    if '{/* Card 2: Pending RFQs */}' in lines[i]:
        c1_end = i
        break

print(f'Card 1 lines: {c1_start} to {c1_end}')
lines[c1_start:c1_end] = card1_new

# Find Card 4 index
c4_start = None
for i, l in enumerate(lines):
    if '{/* Card 4: Wallet Balance */}' in l:
        c4_start = i
        break

c4_end = None
for i in range(c4_start, c4_start + 25):
    if '{/* 2-Column Analytical & Operational Grid */}' in lines[i]:
        c4_end = i
        break

print(f'Card 4 lines: {c4_start} to {c4_end}')
# lines[c4_end-2] is Card 4 closing div, lines[c4_end-1] is Grid closing div
lines[c4_start:c4_end-1] = card4_new

with open('src/components/SellerStudioView.tsx', 'w') as f:
    f.writelines(lines)

print('Updated Card 1 and Card 4 successfully!')
