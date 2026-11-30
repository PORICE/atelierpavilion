with open('src/components/SellerStudioView.tsx', 'r') as f:
    content = f.read()

# -------------------------------------------------------------
# 1. Update Quote Builder Top Bar with Toggle and Preview Sheet
# -------------------------------------------------------------
old_select_box = '''                    <div className="relative">
                      <select
                        aria-label="Select quote request to edit"
                        value={activeBuilderQuote.id}
                        onChange={(e) => setSelectedQuoteId(e.target.value)}
                        className={`h-9 pl-3.5 pr-8 font-mono text-xs appearance-none cursor-pointer ${AP_SURFACES.input}`}
                      >
                        {vendorQuotes.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.id}: {q.eventContext.eventName}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true" />
                    </div>'''

new_select_box = '''                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <select
                          aria-label="Select quote request to edit"
                          value={activeBuilderQuote.id}
                          onChange={(e) => setSelectedQuoteId(e.target.value)}
                          className={`h-9 pl-3.5 pr-8 font-mono text-xs appearance-none cursor-pointer ${AP_SURFACES.input}`}
                        >
                          {vendorQuotes.map((q) => (
                            <option key={q.id} value={q.id}>
                              {q.id}: {q.eventContext.eventName}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true" />
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsQuotePreviewExpanded((v) => !v)}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs whitespace-nowrap shrink-0 cursor-pointer ${AP_SURFACES.btnNeutral}`}
                        title={isQuotePreviewExpanded ? 'Collapse side preview to give builder full width' : 'Expand side live preview'}
                      >
                        {isQuotePreviewExpanded ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Collapse Preview</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5 text-[#3157E8] dark:text-[#8BA3FF]" aria-hidden="true" />
                            <span>Show Preview</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowQuotePreviewDrawer(true)}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${AP_SURFACES.btnPrimary}`}
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Preview Sheet</span>
                      </button>
                    </div>'''

assert old_select_box in content, 'old_select_box not found'
content = content.replace(old_select_box, new_select_box, 1)
print('1. Updated Quote Builder Top Bar controls!')

# -------------------------------------------------------------
# 2. Update Grid Layout wrapper in Quote Builder
# -------------------------------------------------------------
old_grid = '''            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
              {/* Left Workbench Controls */}
              <div className="no-print space-y-5 xl:col-span-5">'''

new_grid = '''            <div className={`grid grid-cols-1 gap-6 ${isQuotePreviewExpanded ? 'xl:grid-cols-12' : 'max-w-4xl mx-auto'} xl:items-start`}>
              {/* Left Workbench Controls */}
              <div className={`no-print space-y-5 ${isQuotePreviewExpanded ? 'xl:col-span-5' : 'w-full'}`}>'''

assert old_grid in content, 'old_grid not found'
content = content.replace(old_grid, new_grid, 1)
print('2. Updated Quote Builder Grid Layout wrapper!')

# -------------------------------------------------------------
# 3. Add Folder Tabs to Quotation Workbench Card
# -------------------------------------------------------------
old_workbench_hdr = '''                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                      Quotation Workbench
                    </h2>
                    <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                      Adjust line rates, logistics fees, and payment terms.
                    </p>
                  </div>
                </div>

                {/* Quotation Format Picker inside Builder */}'''

new_workbench_hdr = '''                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                      Quotation Workbench
                    </h2>
                    <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                      Adjust line rates, logistics fees, and payment terms in section folders.
                    </p>
                  </div>
                </div>

                {/* Section Folder Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 border-b border-[#CBD2DE] dark:border-[#272B36] pb-3">
                  {[
                    { id: 'items', label: `Line Items (${draftItems.length})` },
                    { id: 'fees', label: 'Logistics & Fees' },
                    { id: 'format', label: 'Format & Notes' },
                    { id: 'terms', label: 'Terms & Validity' },
                  ].map((folder) => {
                    const active = builderSectionFolder === folder.id;
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => setBuilderSectionFolder(folder.id as any)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
                            : 'border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                        }`}
                      >
                        <span>{folder.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* FOLDER: FORMAT & NOTES */}
                {builderSectionFolder === 'format' && (
                <div className="space-y-4">
                {/* Quotation Format Picker inside Builder */}'''

assert old_workbench_hdr in content, 'old_workbench_hdr not found'
content = content.replace(old_workbench_hdr, new_workbench_hdr, 1)
print('3. Added Folder Tabs to Workbench!')

# -------------------------------------------------------------
# 4. Wrap line items in builderSectionFolder === 'items'
# -------------------------------------------------------------
old_line_items_hdr = '''                {/* Line Items Editor */}
                <div className="space-y-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">'''

new_line_items_hdr = '''                </div>
                )}

                {/* FOLDER: LINE ITEMS */}
                {builderSectionFolder === 'items' && (
                <div className="space-y-3 pt-1">'''

assert old_line_items_hdr in content, 'old_line_items_hdr not found'
content = content.replace(old_line_items_hdr, new_line_items_hdr, 1)
print('4. Wrapped line items folder!')

# -------------------------------------------------------------
# 5. Wrap logistics in builderSectionFolder === 'fees'
# -------------------------------------------------------------
old_logistics_hdr = '''                {/* Logistics, Fees & Terms */}
                <div className="space-y-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">'''

new_logistics_hdr = '''                </div>
                )}

                {/* FOLDER: LOGISTICS & FEES */}
                {builderSectionFolder === 'fees' && (
                <div className="space-y-3 pt-1">'''

assert old_logistics_hdr in content, 'old_logistics_hdr not found'
content = content.replace(old_logistics_hdr, new_logistics_hdr, 1)
print('5. Wrapped logistics & fees folder!')

# -------------------------------------------------------------
# 6. Wrap terms in builderSectionFolder === 'terms'
# -------------------------------------------------------------
old_terms_hdr = '''                <label className="block">
                  <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">Quote Valid Until</span>'''

new_terms_hdr = '''                </div>
                )}

                {/* FOLDER: TERMS & VALIDITY */}
                {builderSectionFolder === 'terms' && (
                <div className="space-y-3 pt-1">
                <label className="block">
                  <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">Quote Valid Until</span>'''

assert old_terms_hdr in content, 'old_terms_hdr not found'
content = content.replace(old_terms_hdr, new_terms_hdr, 1)
print('6. Wrapped terms folder!')

# -------------------------------------------------------------
# 7. Close terms folder before Builder Actions
# -------------------------------------------------------------
old_actions_hdr = '''                {/* Builder Actions */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">'''

new_actions_hdr = '''                </div>
                )}

                {/* Builder Actions */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">'''

assert old_actions_hdr in content, 'old_actions_hdr not found'
content = content.replace(old_actions_hdr, new_actions_hdr, 1)
print('7. Closed terms folder before Actions!')

# -------------------------------------------------------------
# 8. Condition right side preview on isQuotePreviewExpanded & add slide-over preview drawer
# -------------------------------------------------------------
old_right_preview = '''              {/* Right Live Synchronized Quotation Preview */}
              <div className="xl:col-span-7 xl:sticky xl:top-6">'''

new_right_preview = '''              {/* Right Live Synchronized Quotation Preview */}
              {isQuotePreviewExpanded && (
              <div className="xl:col-span-7 xl:sticky xl:top-6">'''

assert old_right_preview in content, 'old_right_preview not found'
content = content.replace(old_right_preview, new_right_preview, 1)

old_right_preview_close = '''                  overrideTemplateId={
                    draftQuote.templateId ??
                    activeVendor.quoteTemplateId ??
                    'atelier_classic'
                  }
                />
              </div>
            </div>
          </>'''

new_right_preview_close = '''                  overrideTemplateId={
                    draftQuote.templateId ??
                    activeVendor.quoteTemplateId ??
                    'atelier_classic'
                  }
                />
              </div>
              )}
            </div>

            {/* Slide-Over Quote Preview Sheet */}
            {showQuotePreviewDrawer && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Quote preview sheet"
                className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs p-4"
              >
                <div className={`w-full max-w-4xl h-[calc(100vh-2rem)] overflow-y-auto rounded-3xl p-6 shadow-2xl ${AP_SURFACES.card} space-y-4 animate-in slide-in-from-right duration-200`}>
                  <div className="flex items-center justify-between border-b border-[#CBD2DE] dark:border-[#272B36] pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#3157E8] dark:text-[#8BA3FF]">
                        {activeBuilderQuote.id}
                      </span>
                      <span className="text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                        Live Formal Quotation Preview
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        Print
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowQuotePreviewDrawer(false)}
                        aria-label="Close preview"
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-[#525C6E] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] cursor-pointer"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <FormalQuoteSheet
                    quote={activeBuilderQuote}
                    vendor={activeVendor}
                    overrideLineItems={draftItems}
                    overrideSellerQuote={draftQuote}
                    overrideTemplateId={
                      draftQuote.templateId ??
                      activeVendor.quoteTemplateId ??
                      'atelier_classic'
                    }
                  />
                </div>
              </div>
            )}
          </>'''

assert old_right_preview_close in content, 'old_right_preview_close not found'
content = content.replace(old_right_preview_close, new_right_preview_close, 1)
print('8. Added collapsible preview and slide-over preview sheet!')

with open('src/components/SellerStudioView.tsx', 'w') as f:
    f.write(content)

print('Quote Builder successfully upgraded!')
