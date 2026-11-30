import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export const NotFoundView: React.FC = () => {
  const { setActiveView } = useMarketplace();
  return (
    <div className="mx-auto max-w-[1200px] px-6 py-24 text-center">
      <p className="font-mono text-6xl font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
        404
      </p>
      <h1 className="mt-4 text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[#475569] dark:text-[#94A3B8]">
        This route does not exist.
      </p>
      <button
        type="button"
        onClick={() => setActiveView('catalog')}
        className="mt-6 inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--ap-primary-hover,#115E59)] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Marketplace
      </button>
    </div>
  );
};
