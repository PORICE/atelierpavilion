import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export const NotFoundView: React.FC = () => {
 const { setActiveView } = useMarketplace();
 return (
 <div className="mx-auto max-w-[1200px] px-6 py-24 text-center">
 <p className="font-editorial text-6xl font-semibold text-[#1E3A5F] dark:text-blue-300">
 404
 </p>
 <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Page not found
 </h1>
 <p className="mt-2 text-sm text-[#635B50] dark:text-[#B3A89A]">
 The page you're looking for doesn't exist or has moved.
 </p>
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="mt-6 inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
 Back to catalog
 </button>
 </div>
 );
};