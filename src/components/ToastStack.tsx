import { type CSSProperties, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CircleCheck, CircleX, Info, TriangleAlert, X, type LucideIcon } from "lucide-react";

import "./ToastStack.css";

/* ══ Toast stack ══════════════════════════════════════════
   Three toasts, always: the newest in front, the two before it
   tucked behind with a sliver of each showing above it, a step
   smaller each and a barely-there grey (the reference's tones). Point at the stack and it
   fans out into a list; move away and it gathers back up. */

type Kind = "success" | "info" | "error" | "warning";
type Toast = { id: number; kind: Kind; title: string; body: string; action?: string };

const ICON: Record<Kind, LucideIcon> = {
  success: CircleCheck,
  info: Info,
  error: CircleX,
  warning: TriangleAlert,
};

const POOL: Omit<Toast, "id">[] = [
  { kind: "error", title: "Payment declined", body: "Try another card.", action: "Retry" },
  { kind: "info", title: "Kai joined your bench", body: "They can comment and copy." },
  { kind: "success", title: "brand-kit.zip uploaded", body: "Saved to Launch week." },
  { kind: "warning", title: "Storage is 92% full", body: "Exports pause at the limit." },
  { kind: "success", title: "Block saved", body: "Swipe deck is in Favourites." },
];

const W = 300;
const H = 64;
const SHOWN = 3;
const SPRING = { type: "spring", stiffness: 380, damping: 34, mass: 1 } as const;

export function ToastStack({
  peek = 14,
  gap = 10,
  corner = 20,
}: {
  peek?: number;
  gap?: number;
  corner?: number;
}) {
  const next = useRef(SHOWN);
  const [stack, setStack] = useState<Toast[]>(() =>
    POOL.slice(0, SHOWN).map((t, i) => ({ ...t, id: i })),
  );
  const [leaving, setLeaving] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);

  const listH = SHOWN * H + (SHOWN - 1) * gap;
  const stackH = H + (SHOWN - 1) * peek;
  const FH = listH;

  const place = (k: number) => {
    if (open) {
      const top = (FH - listH) / 2;
      return { y: top + (SHOWN - 1 - k) * (H + gap), scale: 1 };
    }
    const top = (FH - stackH) / 2;
    const d = Math.min(k, SHOWN - 1);
    return { y: top + (SHOWN - 1 - d) * peek, scale: 1 - d * 0.05 };
  };

  const dismiss = (id: number) => {
    if (leaving !== null) return;
    setLeaving(id);
    window.setTimeout(() => {
      setStack((s) => {
        const rest = s.filter((t) => t.id !== id);
        const n = next.current++;
        const fresh = { ...POOL[n % POOL.length], id: n };
        return [fresh, ...rest];
      });
      setLeaving(null);
    }, 220);
  };

  const retry = (id: number) => {
    setStack((s) =>
      s.map((t) =>
        t.id === id
          ? { ...t, kind: "success", title: "Payment complete", body: "Your card was charged.", action: undefined }
          : t
      )
    );
  };

  return (
    <div
      ref={root}
      className="tst"
      role="region"
      aria-label="Notifications"
      data-open={open || undefined}
      style={{ width: W, height: FH, ["--tst-r" as string]: `${corner}px` } as CSSProperties}
      onPointerOver={() => setOpen(true)}
      onPointerOut={(e) => {
        const to = e.relatedTarget as Node | null;
        if (!to || !root.current?.contains(to)) setOpen(false);
      }}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      {stack.map((t, k) => {
        const Icon = ICON[t.kind];
        const out = leaving === t.id;
        const p = place(k);
        const front = k === 0;
        return (
          <motion.div
            key={t.id}
            className="tst-toast"
            data-kind={t.kind}
            data-front={front || undefined}
            style={{ height: H, zIndex: SHOWN - k }}
            initial={{ y: place(0).y + 24, scale: 1, opacity: 0, x: 0 }}
            animate={
              out
                ? { y: p.y, scale: p.scale, opacity: 0, x: 60 }
                : { y: p.y, scale: p.scale, opacity: 1, x: 0 }
            }
            transition={out ? { duration: 0.22, ease: [0.4, 0, 1, 1] } : SPRING}
            aria-hidden={!open && !front ? true : undefined}
          >
            <span className="tst-icon">
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="tst-text">
              <b>{t.title}</b>
              <span>{t.body}</span>
            </span>
            {t.action && (
              <button
                type="button"
                className="tst-act"
                tabIndex={open || front ? 0 : -1}
                onClick={() => retry(t.id)}
              >
                {t.action}
              </button>
            )}
            <button
              type="button"
              className="tst-x"
              aria-label={`Dismiss ${t.title}`}
              tabIndex={open || front ? 0 : -1}
              onClick={() => dismiss(t.id)}
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </motion.div>
        );
      })}
    </div>
  );
}
