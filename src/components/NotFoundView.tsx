import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export const NotFoundView: React.FC = () => {
  const { setActiveView } = useMarketplace();
  return (
    <div className="mx-auto max-w-[1200px] px-6 py-24 text-center">
      <p className="text-6xl font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
        404
      </p>
      <h1 className="mt-4 text-3xl font-bold text-[#20232B] dark:text-[#F4F5F7]">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <button
        type="button"
        onClick={() => setActiveView('catalog')}
        className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#3157E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2545C7] cursor-pointer shadow-[0_2px_8px_rgba(49,87,232,0.24)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to marketplace
      </button>
    </div>
  );
};