with open('src/components/SellerStudioView.tsx', 'r') as f:
    content = f.read()

# Let's replace Total Earnings and Wallet cards using simple substring searches
old_card1 = """  {/* Card 1: Total Earnings */}
  <div className={`p-5 transition-shadow  ${AP_SURFACES.card}`}>
  <div className="flex items-center justify-between">
  <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
  Total Earnings
  </p>
  <div className="h-9 w-9 rounded-xl bg-[#1E3A5F]/12 dark:bg-[#1E3A5F]/20 flex items-center justify-center text-[#162D4A] dark:text-[#A8CCF5]">
  <CreditCard className="h-4 w-4" aria-hidden="true" />
  </div>
  </div>
  <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
  {formatCurrency(studioStats.confirmedRevenue)}
  </p>
  <p className="mt-2.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
  Confirmed from current quotation records
  </p>
  </div>"""

new_card1 = """  {/* Card 1: Total Earnings */}
  <div className={`p-5 transition-shadow  ${AP_SURFACES.card}`}>
  <div className="flex items-center justify-between">
  <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
  Total Earnings
  </p>
  <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
    +13% vs mo.
  </span>
  </div>
  <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
  {formatCurrency(studioStats.confirmedRevenue)}
  </p>
  <p className="mt-2.5 text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
  Confirmed from accepted rentals
  </p>
  </div>"""

if old_card1 in content:
    content = content.replace(old_card1, new_card1, 1)
    print("Replaced Card 1")
else:
    print("Card 1 not found exactly")

old_card4 = """  {/* Card 4: Wallet Balance */}
  <div className={`p-5 transition-shadow  ${AP_SURFACES.card}`}>
  <div className="flex items-center justify-between">
  <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
  Ata Wallet
  </p>
  <div className="h-9 w-9 rounded-xl bg-[#1E3A5F]/12 dark:bg-[#1E3A5F]/20 flex items-center justify-center text-[#162D4A] dark:text-[#A8CCF5]">
  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
  </div>
  </div>
  <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
  {formatCurrency(activeVendor.walletBalance)}
  </p>
  <p className="mt-2.5 truncate text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
  Card subscription payments and RFQ unlock fees are billed separately
  </p>
  </div>"""

new_card4 = """  {/* Card 4: Wallet Balance */}
  <div className={`p-5 transition-shadow  ${AP_SURFACES.card}`}>
  <div className="flex items-center justify-between">
  <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
  Ata Wallet
  </p>
  <span className="inline-flex items-center rounded-full bg-[#3157E8]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#3157E8] dark:text-[#8BA3FF]">
    Secured
  </span>
  </div>
  <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
  {formatCurrency(activeVendor.walletBalance)}
  </p>
  <p className="mt-2.5 flex items-center justify-between text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
    <span>Deposits: 3</span>
    <span className="font-semibold text-emerald-600 dark:text-emerald-400">100% Verified</span>
  </p>
  </div>"""

if old_card4 in content:
    content = content.replace(old_card4, new_card4, 1)
    print("Replaced Card 4")
else:
    print("Card 4 not found exactly")

with open('src/components/SellerStudioView.tsx', 'w') as f:
    f.write(content)
print("Updated SellerStudioView successfully!")
