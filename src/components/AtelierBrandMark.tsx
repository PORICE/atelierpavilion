import React from 'react';

interface AtelierBrandMarkProps {
  className?: string;
}

export const AtelierBrandMark: React.FC<AtelierBrandMarkProps> = ({
  className = 'h-8 w-8',
}) => (
  <svg
    viewBox="0 0 40 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Warm Amber Pavilion Roof Triangle */}
    <path
      d="M20 2L35 16H5L20 2Z"
      fill="#D97706"
    />
    {/* Accent Teal Inner Pavilion Arch */}
    <path
      d="M11 34V21C11 16.0294 15.0294 12 20 12C24.9706 12 29 16.0294 29 21V34H22.5V21.5C22.5 19.567 21.3807 18 20 18C18.6193 18 17.5 19.567 17.5 21.5V34H11Z"
      fill="#14B8A6"
    />
    {/* Primary Deep Teal Outer Pavilion Arch */}
    <path
      d="M4 34V23C4 14.7157 10.7157 8 19 8H21C29.2843 8 36 14.7157 36 23V34H29.5V23C29.5 18.0294 25.4706 14 20.5 14H19.5C14.5294 14 10.5 18.0294 10.5 23V34H4Z"
      fill="var(--ap-primary, #0F766E)"
      fillOpacity="0.95"
    />
    {/* Crisp Central Threshold */}
    <path
      d="M14 34V23.5C14 20.4624 16.4624 18 19.5 18H20.5C23.5376 18 26 20.4624 26 23.5V34H21V24C21 22.8954 20.5523 22 20 22C19.4477 22 19 22.8954 19 24V34H14Z"
      fill="#FBBF24"
    />
  </svg>
);
