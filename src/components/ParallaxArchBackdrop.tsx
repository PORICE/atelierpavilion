import React, { useEffect, useRef } from 'react';

interface ParallaxArchBackdropProps {
  variant?: 'vivid' | 'subtle';
}

export const ParallaxArchBackdrop: React.FC<ParallaxArchBackdropProps> = ({
  variant = 'subtle',
}) => {
  const glowLayerRef = useRef<SVGSVGElement>(null);
  const backArchLayerRef = useRef<SVGSVGElement>(null);
  const frontArchLayerRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      if (glowLayerRef.current) {
        glowLayerRef.current.style.transform = `translate3d(${(currentX * 14).toFixed(2)}px, ${(currentY * 10).toFixed(2)}px, 0)`;
      }
      if (backArchLayerRef.current) {
        backArchLayerRef.current.style.transform = `translate3d(${(currentX * -18).toFixed(2)}px, ${(currentY * -12).toFixed(2)}px, 0)`;
      }
      if (frontArchLayerRef.current) {
        frontArchLayerRef.current.style.transform = `translate3d(${(currentX * 26).toFixed(2)}px, ${(currentY * 16).toFixed(2)}px, 0)`;
      }

      if (
        Math.abs(targetX - currentX) > 0.001 ||
        Math.abs(targetY - currentY) > 0.001
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (!vw || !vh) return;
      const nx = (e.clientX / vw - 0.5) * 2;
      const ny = (e.clientY / vh - 0.5) * 2;
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
      scheduleTick();
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
      scheduleTick();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handlePointerLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.documentElement.removeEventListener('mouseleave', handlePointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const isVivid = variant === 'vivid';

  return (
    <div
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <div
        className={`absolute -inset-8 transition-opacity duration-300 ${
          isVivid ? 'opacity-100' : 'opacity-[0.55] dark:opacity-[0.45]'
        }`}
      >
        {/* Layer 1: Ambient Colour Washes */}
        <svg
          ref={glowLayerRef}
          viewBox="0 0 1440 820"
          className="absolute inset-0 h-full w-full will-change-transform"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <radialGradient id="ap-parallax-cobalt-glow" cx="20%" cy="22%" r="55%">
              <stop offset="0%" stopColor="#3157E8" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#3157E8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ap-parallax-yellow-glow" cx="82%" cy="32%" r="50%">
              <stop offset="0%" stopColor="#FFC247" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FFC247" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ap-parallax-coral-glow" cx="55%" cy="88%" r="48%">
              <stop offset="0%" stopColor="#F05252" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#F05252" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1440" height="820" fill="url(#ap-parallax-cobalt-glow)" />
          <rect width="1440" height="820" fill="url(#ap-parallax-yellow-glow)" />
          <rect width="1440" height="820" fill="url(#ap-parallax-coral-glow)" />
        </svg>

        {/* Layer 2: Outer Architectural Cobalt Arches & Horizon Line */}
        <svg
          ref={backArchLayerRef}
          viewBox="0 0 1440 820"
          className="absolute inset-0 h-full w-full will-change-transform"
          preserveAspectRatio="xMidYMid slice"
        >
          <g fill="none">
            <path
              d="M110 820V410C110 218 265 63 457 63C649 63 804 218 804 410V820"
              stroke="#3157E8"
              strokeOpacity="0.14"
              strokeWidth="2.5"
            />
            <path
              d="M195 820V425C195 280 312 163 457 163C602 163 719 280 719 425V820"
              stroke="#3157E8"
              strokeOpacity="0.09"
              strokeWidth="1.5"
            />
            <line
              x1="0"
              y1="575"
              x2="1440"
              y2="575"
              stroke="#3157E8"
              strokeOpacity="0.08"
              strokeWidth="1"
              strokeDasharray="6 8"
            />
          </g>
        </svg>

        {/* Layer 3: Foreground Sunny Yellow & Coral Pavilion Arches */}
        <svg
          ref={frontArchLayerRef}
          viewBox="0 0 1440 820"
          className="absolute inset-0 h-full w-full will-change-transform"
          preserveAspectRatio="xMidYMid slice"
        >
          <g fill="none">
            <path
              d="M640 820V385C640 198 792 46 979 46C1166 46 1318 198 1318 385V820"
              stroke="#FFC247"
              strokeOpacity="0.30"
              strokeWidth="3"
            />
            <path
              d="M735 820V405C735 270 844 161 979 161C1114 161 1223 270 1223 405V820"
              stroke="#F05252"
              strokeOpacity="0.16"
              strokeWidth="2"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};
