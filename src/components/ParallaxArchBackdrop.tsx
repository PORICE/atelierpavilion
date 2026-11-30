import React, { useEffect, useRef } from 'react';

interface ParallaxArchBackdropProps {
  variant?: 'vivid' | 'subtle';
}

/**
 * Multi-plane architectural pavilion arches with smooth scroll and pointer
 * parallax. Uses CSS design tokens and GPU-accelerated transforms while
 * honouring prefers-reduced-motion.
 */
export const ParallaxArchBackdrop: React.FC<ParallaxArchBackdropProps> = ({
  variant = 'subtle',
}) => {
  const farLayerRef = useRef<HTMLDivElement>(null);
  const midLayerRef = useRef<HTMLDivElement>(null);
  const nearLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let targetX = 0;
    let targetY = 0;
    let targetScroll = window.scrollY || 0;

    let currentX = 0;
    let currentY = 0;
    let currentScroll = targetScroll;
    let rafId: number | null = null;

    const applyTransforms = () => {
      const px = currentX;
      const py = currentY;
      const sy = currentScroll;

      if (farLayerRef.current) {
        farLayerRef.current.style.transform = `translate3d(${(px * 14).toFixed(2)}px, ${(py * 12 - sy * 0.06).toFixed(2)}px, 0) scale(1.06)`;
      }
      if (midLayerRef.current) {
        midLayerRef.current.style.transform = `translate3d(${(px * -26).toFixed(2)}px, ${(py * -20 - sy * 0.14).toFixed(2)}px, 0) scale(1.06)`;
      }
      if (nearLayerRef.current) {
        nearLayerRef.current.style.transform = `translate3d(${(px * 42).toFixed(2)}px, ${(py * 30 - sy * 0.24).toFixed(2)}px, 0) scale(1.06)`;
      }
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      currentScroll += (targetScroll - currentScroll) * 0.12;

      applyTransforms();

      const settled =
        Math.abs(targetX - currentX) < 0.001 &&
        Math.abs(targetY - currentY) < 0.001 &&
        Math.abs(targetScroll - currentScroll) < 0.1;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetX = (e.clientX / w - 0.5) * 2;
      targetY = (e.clientY / h - 0.5) * 2;
      scheduleTick();
    };

    const onScroll = () => {
      targetScroll = window.scrollY || 0;
      scheduleTick();
    };

    applyTransforms();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const primaryOpacity = variant === 'vivid' ? 0.22 : 0.11;
  const secondaryOpacity = variant === 'vivid' ? 0.15 : 0.08;
  const accentOpacity = variant === 'vivid' ? 0.26 : 0.12;

  return (
    <div
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Far Depth Layer — Outer Pavilion Vaults */}
      <div
        ref={farLayerRef}
        className="absolute inset-0"
        style={{ transform: 'scale(1.06)', willChange: 'transform' }}
      >
        <svg viewBox="0 0 1440 820" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <g fill="none" stroke="var(--ap-warning, #FBBF24)" strokeOpacity={secondaryOpacity}>
            <path d="M40 860V420C40 190 226 4 456 4C686 4 872 190 872 420V860" strokeWidth="1.5" />
            <path d="M570 860V395C570 175 748 -4 968 -4C1188 -4 1366 175 1366 395V860" strokeWidth="1.5" />
            <line x1="-80" y1="410" x2="1520" y2="410" strokeWidth="1" strokeDasharray="6 10" />
          </g>
        </svg>
      </div>

      {/* Mid Depth Layer — Primary Colonnade Arches */}
      <div
        ref={midLayerRef}
        className="absolute inset-0"
        style={{ transform: 'scale(1.06)', willChange: 'transform' }}
      >
        <svg viewBox="0 0 1440 820" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <g fill="none" stroke="var(--ap-warning, #FBBF24)" strokeOpacity={primaryOpacity}>
            <path d="M110 860V410C110 218 265 63 457 63C649 63 804 218 804 410V860" strokeWidth="2.5" />
            <path d="M640 860V385C640 198 792 46 979 46C1166 46 1318 198 1318 385V860" strokeWidth="2.5" />
          </g>
        </svg>
      </div>

      {/* Near Depth Layer — Inner Arch Ribs & Crown Keystones */}
      <div
        ref={nearLayerRef}
        className="absolute inset-0"
        style={{ transform: 'scale(1.06)', willChange: 'transform' }}
      >
        <svg viewBox="0 0 1440 820" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <g fill="none" stroke="var(--ap-warning, #FBBF24)" strokeOpacity={accentOpacity}>
            <path d="M195 860V425C195 280 312 163 457 163C602 163 719 280 719 425V860" strokeWidth="1.75" />
            <path d="M735 860V405C735 270 844 161 979 161C1114 161 1223 270 1223 405V860" strokeWidth="1.75" />
            <circle cx="457" cy="113" r="6" strokeWidth="1.5" />
            <circle cx="979" cy="103" r="6" strokeWidth="1.5" />
          </g>
        </svg>
      </div>
    </div>
  );
};

