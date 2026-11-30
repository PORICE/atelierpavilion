import React from 'react';

interface AtelierGradientLogoProps {
  className?: string;
  variant?: 'mark' | 'wordmark';
}

export const AtelierGradientLogo: React.FC<AtelierGradientLogoProps> = ({
  className = 'h-8 w-8',
  variant = 'mark',
}) => (
  <img
    src="/atelier-pavilion-gradient-logo.png"
    alt="Atelier Pavilion"
    className={
      variant === 'mark'
        ? `${className} h-8 w-8 rounded-full object-cover`
        : `h-8 w-auto ${className}`
    }
    style={{
      backgroundImage:
        'linear-gradient(135deg, #FBBF24 0%, #14B8A6 100%)',
    }}
  />
);

export const AtelierGradientWordmark: React.FC<{ className?: string }> = ({
  className = 'text-lg sm:text-xl',
}) => (
  <span className={`inline-flex items-center gap-2 font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] ${className}`}>
    <AtelierGradientLogo variant="mark" className="h-8 w-8 rounded-full object-cover" />
    <span>Atelier Pavilion</span>
  </span>
);
