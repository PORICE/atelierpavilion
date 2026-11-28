import React from 'react';
import { getVendorInitials, QuoteTemplateDefinition } from '../utils/quoteTemplates';

interface ShopBrandMarkProps {
  vendorName?: string;
  logoDataUrl?: string;
  template: QuoteTemplateDefinition;
  size?: 'sm' | 'md' | 'lg';
}

export const ShopBrandMark: React.FC<ShopBrandMarkProps> = ({
  vendorName,
  logoDataUrl,
  template,
  size = 'md',
}) => {
  const initials = getVendorInitials(vendorName);
  const { palette, displayFont, layoutVariant } = template;

  const sizeClasses =
    size === 'sm'
      ? 'h-10 w-10'
      : size === 'lg'
        ? 'h-16 w-16'
        : 'h-14 w-14';

  const textSizeClass =
    size === 'sm'
      ? 'text-sm'
      : size === 'lg'
        ? 'text-xl'
        : 'text-lg';

  if (logoDataUrl) {
    return (
      <div
        className={`${sizeClasses} shrink-0 overflow-hidden rounded-md border bg-white p-1.5 flex items-center justify-center`}
        style={{ borderColor: palette.crestBorder }}
      >
        <img
          src={logoDataUrl}
          alt={`${vendorName ?? 'Supplier'} logo`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  const isSealVariant =
    layoutVariant === 'centered' || layoutVariant === 'editorial_frame';

  return (
    <div
      aria-label={`${vendorName ?? 'Supplier'} monogram crest`}
      className={`${sizeClasses} relative shrink-0 flex items-center justify-center select-none ${
        isSealVariant ? 'rounded-full' : 'rounded-md'
      }`}
      style={{
        backgroundColor: palette.crestBg,
        border: `1.5px solid ${palette.crestBorder}`,
        color: palette.crestText,
        fontFamily: displayFont,
      }}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[3px] ${
          isSealVariant ? 'rounded-full' : 'rounded-[4px]'
        }`}
        style={{
          border: `1px solid ${palette.crestBorder}`,
          opacity: 0.45,
        }}
      />
      <span className={`relative font-semibold tracking-wider ${textSizeClass}`}>
        {initials}
      </span>
    </div>
  );
};
