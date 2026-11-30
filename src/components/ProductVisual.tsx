import React, { useState } from 'react';
import { VisualPreset } from '../types/rental';

interface ProductVisualProps {
  imageUrl?: string;
  visualPreset: VisualPreset;
  name: string;
  category: string;
  dimensions?: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

const PRESET_LABEL: Record<VisualPreset, string> = {
  clearspan_pavilion: 'Architectural Structure',
  bentwood_chair: 'Seating Profile',
  round_banquet: 'Tabletop & Joinery',
  festoon_lighting: 'Illumination Spec',
  timber_stage: 'Modular Staging',
  velvet_lounge: 'Lounge Furnishings',
};

function renderArchitecturalDrawing(preset: VisualPreset) {
  switch (preset) {
    case 'clearspan_pavilion':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <line x1="28" y1="160" x2="292" y2="160" stroke="#3157E8" strokeWidth="1.2" strokeDasharray="3 3" />
          <path d="M50 158 L50 84 L160 36 L270 84 L270 158" fill="none" stroke="#20232B" strokeWidth="1.6" />
          <line x1="160" y1="36" x2="160" y2="158" stroke="#20232B" strokeWidth="1.2" />
          <line x1="50" y1="84" x2="270" y2="84" stroke="#3157E8" strokeWidth="1.2" />
          <path d="M98 158 L98 98 M222 158 L222 98" stroke="#525C6E" strokeWidth="1.1" />
          <line x1="28" y1="174" x2="292" y2="174" stroke="#CBD5E1" strokeWidth="0.9" />
          <circle cx="160" cy="36" r="3" fill="#FFC247" stroke="#20232B" strokeWidth="1" />
        </svg>
      );
    case 'bentwood_chair':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <line x1="70" y1="165" x2="250" y2="165" stroke="#3157E8" strokeWidth="1.2" strokeDasharray="3 3" />
          <path d="M120 42 C145 36, 175 36, 200 42" fill="none" stroke="#20232B" strokeWidth="2" />
          <line x1="124" y1="42" x2="120" y2="164" stroke="#20232B" strokeWidth="1.6" />
          <line x1="196" y1="42" x2="200" y2="164" stroke="#20232B" strokeWidth="1.6" />
          <line x1="124" y1="48" x2="195" y2="104" stroke="#3157E8" strokeWidth="1.4" />
          <line x1="196" y1="48" x2="125" y2="104" stroke="#3157E8" strokeWidth="1.4" />
          <rect x="115" y="106" width="90" height="8" rx="2" fill="#CBD2DE" stroke="#20232B" strokeWidth="1.4" />
          <line x1="130" y1="114" x2="128" y2="164" stroke="#525C6E" strokeWidth="1.2" />
          <line x1="190" y1="114" x2="192" y2="164" stroke="#525C6E" strokeWidth="1.2" />
        </svg>
      );
    case 'round_banquet':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="78" rx="88" ry="26" fill="#CBD2DE" stroke="#20232B" strokeWidth="1.5" />
          <ellipse cx="160" cy="78" rx="64" ry="18" fill="none" stroke="#3157E8" strokeWidth="1.1" strokeDasharray="3 3" />
          <path d="M72 78 L72 154 C72 162, 248 162, 248 154 L248 78" fill="none" stroke="#20232B" strokeWidth="1.4" />
          <path d="M105 98 L105 157 M160 104 L160 160 M215 98 L215 157" stroke="#525C6E" strokeWidth="1" />
        </svg>
      );
    case 'festoon_lighting':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <line x1="48" y1="164" x2="48" y2="54" stroke="#20232B" strokeWidth="1.6" />
          <line x1="272" y1="164" x2="272" y2="54" stroke="#20232B" strokeWidth="1.6" />
          <path d="M48 58 Q160 118 272 58" fill="none" stroke="#20232B" strokeWidth="1.3" />
          <path d="M48 72 Q160 142 272 72" fill="none" stroke="#3157E8" strokeWidth="1.1" strokeDasharray="3 3" />
          {[80, 120, 160, 200, 240].map((cx, i) => {
            const cy = 62 + Math.sin(((i + 1) / 6) * Math.PI) * 32;
            return (
              <g key={cx}>
                <circle cx={cx} cy={cy} r="6.5" fill="#F3F0EA" stroke="#3157E8" strokeWidth="1.4" />
                <circle cx={cx} cy={cy} r="2.8" fill="#FFC247" />
              </g>
            );
          })}
        </svg>
      );
    case 'timber_stage':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <polygon points="48,112 160,82 272,112 160,142" fill="#F3F0EA" stroke="#20232B" strokeWidth="1.5" />
          <polygon points="48,112 160,142 160,164 48,134" fill="#CBD2DE" stroke="#20232B" strokeWidth="1.3" />
          <polygon points="272,112 160,142 160,164 272,134" fill="#DDE2EC" stroke="#20232B" strokeWidth="1.3" />
          <line x1="104" y1="97" x2="216" y2="127" stroke="#3157E8" strokeWidth="1" strokeDasharray="2 3" />
          <line x1="216" y1="97" x2="104" y2="127" stroke="#3157E8" strokeWidth="1" strokeDasharray="2 3" />
        </svg>
      );
    case 'velvet_lounge':
    default:
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <rect x="74" y="72" width="172" height="54" rx="8" fill="#F3F0EA" stroke="#20232B" strokeWidth="1.5" />
          <rect x="64" y="102" width="192" height="28" rx="4" fill="#CBD2DE" stroke="#20232B" strokeWidth="1.4" />
          <line x1="82" y1="130" x2="82" y2="158" stroke="#20232B" strokeWidth="1.6" />
          <line x1="238" y1="130" x2="238" y2="158" stroke="#20232B" strokeWidth="1.6" />
          <line x1="160" y1="72" x2="160" y2="102" stroke="#3157E8" strokeWidth="1.2" />
        </svg>
      );
  }
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  imageUrl,
  visualPreset,
  name,
  category,
  dimensions,
  className = '',
  fit = 'cover',
}) => {
  const [failed, setFailed] = useState(false);
  const descriptiveAlt = [name, category, dimensions].filter(Boolean).join(', ');

  if (imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#F3F0EA] dark:bg-[#111318] ${className}`}>
        <img
          src={imageUrl}
          alt={descriptiveAlt}
          loading="lazy"
          decoding="async"
          width={320}
          height={240}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-105 ${
            fit === 'contain' ? 'object-contain p-2' : 'object-cover'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={descriptiveAlt}
      className={`relative flex flex-col justify-between overflow-hidden bg-[#F3F0EA] dark:bg-[#111318] p-5 border-b border-[#CBD2DE] dark:border-[#272B36] ${className}`}
    >
      <div className="flex items-center justify-between text-[11px] tracking-wide text-[#525C6E] dark:text-[#9CA3AF]">
        <span>{PRESET_LABEL[visualPreset]}</span>
        <span className="font-mono">{category}</span>
      </div>

      <div className="my-auto flex items-center justify-center py-2">
        <div className="w-full max-w-[240px]">
          {renderArchitecturalDrawing(visualPreset)}
        </div>
      </div>

      <div className="truncate text-[11px] font-mono text-[#525C6E] dark:text-[#9CA3AF]">
        {dimensions || name}
      </div>
    </div>
  );
};
