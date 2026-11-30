import React from 'react';

interface ParallaxArchBackdropProps {
  variant?: 'vivid' | 'subtle';
}

/**
 * Static architectural line work. Deliberately flat: no radial glows, no
 * decorative grids and no motion, so it reads as a drawn pavilion elevation
 * rather than a generated "ambient" background.
 */
export const ParallaxArchBackdrop: React.FC<ParallaxArchBackdropProps> = ({
  variant = 'subtle',
}) => {
  const strokeOpacity = variant === 'vivid' ? 0.16 : 0.09;

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 1440 820"
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <g fill="none" stroke="#1E3A5F" strokeOpacity={strokeOpacity}>
          <path d="M110 820V410C110 218 265 63 457 63C649 63 804 218 804 410V820" strokeWidth="2.5" />
          <path d="M195 820V425C195 280 312 163 457 163C602 163 719 280 719 425V820" strokeWidth="1.5" />
          <path d="M640 820V385C640 198 792 46 979 46C1166 46 1318 198 1318 385V820" strokeWidth="2.5" />
          <path d="M735 820V405C735 270 844 161 979 161C1114 161 1223 270 1223 405V820" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
};
