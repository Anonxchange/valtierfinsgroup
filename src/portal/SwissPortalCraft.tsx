import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  PanInfo,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { BankTransaction, VirtualCard, formatCurrency } from '../types/banking';
import { ValtierMonogram } from './ValtierIcons';

/* -------------------------------------------------------------------------- */
/* 0. RESPONSIVE VIEWPORT HOOK + ADAPTIVE BOTTOM SHEET (MOBILE) / DIALOG      */
/* -------------------------------------------------------------------------- */
export function useIsMobile(breakpointPx = 767): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia(`(max-width: ${breakpointPx}px)`).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(`(max-width: ${breakpointPx}px)`);
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [breakpointPx]);

  return isMobile;
}

const SHEET_SPRING = { type: 'spring' as const, stiffness: 380, damping: 36, mass: 0.85 };
const DIALOG_SPRING = { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.8 };

export function AdaptiveSheetModal({
  open,
  onClose,
  children,
  ariaLabel,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  ariaLabel?: string;
}) {
  const isMobile = useIsMobile(767);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 480) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`cbm-modal-backdrop ${isMobile ? 'is-sheet' : 'is-dialog'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
        >
          {isMobile ? (
            <motion.div
              className="cbm-modal-card cbm-bottom-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SHEET_SPRING}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.04, bottom: 0.45 }}
              onDragEnd={handleDragEnd}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cbm-sheet-handle-wrap" aria-hidden="true">
                <span className="cbm-sheet-handle" />
              </div>
              <div className="cbm-sheet-body">{children}</div>
            </motion.div>
          ) : (
            <motion.div
              className="cbm-modal-card cbm-center-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={DIALOG_SPRING}
              onClick={(e) => e.stopPropagation()}
            >
              {children}
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. ANIMATED TABULAR BALANCE COUNTER (SPRING-EASED)                         */
/* -------------------------------------------------------------------------- */
export function AnimatedBalance({
  amount,
  hidden,
}: {
  amount: number;
  hidden: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const [displayAmount, setDisplayAmount] = useState(safeAmount);
  const mv = useMotionValue(safeAmount);
  const prevHiddenRef = useRef(hidden);

  useEffect(() => {
    if (hidden) {
      prevHiddenRef.current = true;
      return;
    }

    if (prefersReduced) {
      mv.set(safeAmount);
      setDisplayAmount(safeAmount);
      prevHiddenRef.current = false;
      return;
    }

    // If just revealed from masked state, roll smoothly up from 75% of target
    if (prevHiddenRef.current) {
      mv.set(safeAmount * 0.78);
      prevHiddenRef.current = false;
    }

    const controls = animate(mv, safeAmount, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayAmount(latest),
    });

    return () => controls.stop();
  }, [safeAmount, hidden, prefersReduced, mv]);

  if (hidden) {
    return (
      <motion.span
        key="masked"
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="cbm-bal-major"
      >
        $ ••••••
      </motion.span>
    );
  }

  const abs = Math.abs(displayAmount);
  const [intPart, decPart] = abs.toFixed(2).split('.');
  const formattedInt = Number(intPart).toLocaleString('en-US');
  const whole = `${displayAmount < 0 ? '-' : ''}$${formattedInt}`;

  return (
    <motion.span
      key="live"
      initial={{ opacity: 0.85, y: 2 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      style={{ display: 'inline-flex', alignItems: 'baseline', gap: 2 }}
    >
      <span className="cbm-bal-major">{whole}</span>
      <span className="cbm-bal-minor">.{decPart}</span>
    </motion.span>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. INTERACTIVE SPENDING CHART WITH TOUCH/HOVER SCRUB & LIVE TOOLTIPS       */
/* -------------------------------------------------------------------------- */
export interface SpendPoint {
  x: number;
  y: number;
  amount: number;
  cumulative: number;
  label: string;
  dateLabel: string;
}

function buildSmoothCurvePath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function InteractiveSpendChart({
  transactions,
  totalExpense,
  hideBalances,
  onOpenHistory,
}: {
  transactions: BankTransaction[];
  totalExpense: number;
  hideBalances: boolean;
  onOpenHistory: () => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    const W = 160;
    const H = 64;
    const padX = 8;
    const topY = 12;
    const botY = 56;

    const outgoing = (transactions ?? [])
      .filter((t) => t.amount < 0)
      .slice(0, 8)
      .reverse();

    let rawItems: { amount: number; cumulative: number; label: string; dateLabel: string }[] = [];

    if (outgoing.length >= 2) {
      let running = 0;
      rawItems = outgoing.map((tx) => {
        const amt = Math.abs(tx.amount);
        running += amt;
        const shortLabel = (tx.description || 'Payment')
          .replace(/^(Transfer to|Wire to|Payment to|Bill Payment —)\s+/i, '')
          .slice(0, 14);
        return {
          amount: amt,
          cumulative: running,
          label: shortLabel,
          dateLabel: tx.dateShort || tx.date || 'Recent',
        };
      });
    } else if (outgoing.length === 1) {
      const amt = Math.abs(outgoing[0].amount);
      rawItems = [
        { amount: 0, cumulative: 0, label: 'Opening', dateLabel: 'Start' },
        {
          amount: amt,
          cumulative: amt,
          label: (outgoing[0].description || 'Outflow').slice(0, 14),
          dateLabel: outgoing[0].dateShort || 'Recent',
        },
      ];
    } else {
      const base = Math.max(totalExpense, 0);
      const weights = [0.12, 0.28, 0.42, 0.65, 0.84, 1];
      const labels = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Recent', 'Now'];
      rawItems = weights.map((w, idx) => ({
        amount: base * (w - (idx > 0 ? weights[idx - 1] : 0)),
        cumulative: base * w,
        label: labels[idx],
        dateLabel: labels[idx],
      }));
    }

    const maxVal = Math.max(...rawItems.map((r) => r.cumulative), 1);
    const points: SpendPoint[] = rawItems.map((item, idx) => {
      const ratioX = rawItems.length > 1 ? idx / (rawItems.length - 1) : 0.5;
      const x = padX + ratioX * (W - padX * 2);
      const ratioY = item.cumulative / maxVal;
      const y = botY - ratioY * (botY - topY);
      return {
        x,
        y,
        amount: item.amount,
        cumulative: item.cumulative,
        label: item.label,
        dateLabel: item.dateLabel,
      };
    });

    const line = buildSmoothCurvePath(points);
    const firstX = points[0]?.x ?? padX;
    const lastX = points[points.length - 1]?.x ?? W - padX;
    const area = `${line} L ${lastX.toFixed(1)} ${H} L ${firstX.toFixed(1)} ${H} Z`;

    return { points, line, area, W, H };
  }, [transactions, totalExpense]);

  const activePoint = activeIdx !== null ? chartData.points[activeIdx] ?? null : null;

  const updatePointerIndex = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || chartData.points.length === 0) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((clientX - rect.left) / rect.width) * chartData.W;
    let nearestIdx = 0;
    let minDist = Infinity;
    chartData.points.forEach((p, idx) => {
      const d = Math.abs(p.x - relX);
      if (d < minDist) {
        minDist = d;
        nearestIdx = idx;
      }
    });
    setActiveIdx(nearestIdx);
  };

  return (
    <div className="cbm-widget cbm-spend-widget">
      <div className="cbm-spend-head">
        <div>
          <div className="cbm-widget-kicker">
            {activePoint ? activePoint.dateLabel : 'Monthly spend'}
          </div>
          <div className="cbm-widget-val cbm-tnum">
            {hideBalances
              ? '••••'
              : formatCurrency(activePoint ? activePoint.cumulative : totalExpense)}
          </div>
          <div className="cbm-widget-delta" style={{ color: activePoint ? 'var(--pri)' : 'var(--red)' }}>
            {activePoint
              ? activePoint.amount > 0
                ? `${hideBalances ? '••' : formatCurrency(activePoint.amount)} · ${activePoint.label}`
                : activePoint.label
              : 'Outflow · Scrub'}
          </div>
        </div>
        <button
          type="button"
          className="cbm-widget-link"
          onClick={onOpenHistory}
          aria-label="View outgoing transactions"
        >
          Log ›
        </button>
      </div>

      <div className="cbm-chart-wrap">
        {activePoint && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="cbm-chart-tooltip cbm-tnum"
            style={{
              left: `${Math.min(76, Math.max(24, (activePoint.x / chartData.W) * 100))}%`,
            }}
          >
            <span>{hideBalances ? '••••' : formatCurrency(activePoint.cumulative)}</span>
          </motion.div>
        )}

        <svg
          ref={svgRef}
          viewBox={`0 0 ${chartData.W} ${chartData.H}`}
          className="cbm-spend-svg"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            updatePointerIndex(e.clientX);
          }}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse' || e.buttons > 0) {
              updatePointerIndex(e.clientX);
            }
          }}
          onPointerUp={() => setActiveIdx(null)}
          onPointerLeave={() => setActiveIdx(null)}
          onPointerCancel={() => setActiveIdx(null)}
          role="img"
          aria-label="Interactive monthly spending chart"
        >
          <defs>
            <linearGradient id="valtierSwissSpendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--pri)" stopOpacity="0.28" />
              <stop offset="85%" stopColor="var(--pri)" stopOpacity="0.03" />
              <stop offset="100%" stopColor="var(--pri)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle Swiss baseline ticks */}
          <line
            x1="8"
            y1="56"
            x2={chartData.W - 8}
            y2="56"
            stroke="var(--ln)"
            strokeWidth="0.9"
            strokeDasharray="2 3"
          />

          <path d={chartData.area} fill="url(#valtierSwissSpendGrad)" />
          <path
            d={chartData.line}
            fill="none"
            stroke="var(--pri)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Crosshair & active node */}
          {activePoint ? (
            <>
              <line
                x1={activePoint.x}
                y1="8"
                x2={activePoint.x}
                y2="58"
                stroke="var(--pri)"
                strokeOpacity="0.45"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="6.5"
                fill="var(--pri)"
                fillOpacity="0.18"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="3.2"
                fill="var(--card)"
                stroke="var(--pri)"
                strokeWidth="2"
              />
            </>
          ) : (
            chartData.points.length > 0 && (
              <circle
                cx={chartData.points[chartData.points.length - 1].x}
                cy={chartData.points[chartData.points.length - 1].y}
                r="2.8"
                fill="var(--pri)"
              />
            )
          )}
        </svg>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. CUSTOM METALLIC VIRTUAL CARD STUDIO (3D POINTER TILT & SPECULAR SHEEN)  */
/* -------------------------------------------------------------------------- */
function formatCardDigits(num: string | undefined, revealed: boolean): string {
  const digits = String(num || '').replace(/\D/g, '').padEnd(16, '0').slice(0, 16);
  if (revealed) {
    return `${digits.slice(0, 4)}  ${digits.slice(4, 8)}  ${digits.slice(8, 12)}  ${digits.slice(12, 16)}`;
  }
  return `••••  ••••  ••••  ${digits.slice(-4)}`;
}

export function MetallicVirtualCard({
  card,
  holderFallback,
  revealed,
}: {
  card: VirtualCard;
  holderFallback: string;
  revealed: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 24 });
  const [glarePos, setGlarePos] = useState({ x: 28, y: 22 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * 10);
    rawX.set((0.5 - py) * 9);
    setGlarePos({ x: Math.round(px * 100), y: Math.round(py * 100) });
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
    setGlarePos({ x: 28, y: 22 });
  };

  const isFrozen = card.status === 'frozen';

  return (
    <div className="cbm-card-stage">
      <motion.div
        ref={cardRef}
        className={`cd cbm-metal-card ${isFrozen ? 'is-frozen' : ''}`}
        style={
          prefersReduced
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {/* Brushed Swiss Titanium + Architectural Wave SVG Backdrop */}
        <svg className="bgw" viewBox="0 0 510 320" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="valtierTitanium" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#091124" />
              <stop offset="48%" stopColor="#132247" />
              <stop offset="100%" stopColor="#070d1d" />
            </linearGradient>
            <linearGradient id="valtierRibbon" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3b63c6" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#162958" stopOpacity="0.08" />
            </linearGradient>
            <pattern id="valtierBrushed" width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M0 3H6" stroke="#ffffff" strokeOpacity="0.032" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="510" height="320" fill="url(#valtierTitanium)" />
          <rect width="510" height="320" fill="url(#valtierBrushed)" />
          <circle cx="440" cy="48" r="145" fill="#2b52b5" opacity="0.22" />
          <path
            d="M125 320C198 228 292 136 510 88V182C398 188 320 236 244 320Z"
            fill="url(#valtierRibbon)"
          />
          <path
            d="M-20 260C115 210 235 165 510 154"
            fill="none"
            stroke="#93c5fd"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        </svg>

        {/* Subtle Etched Valtier Monogram Watermark */}
        <div className="cbm-metal-watermark" aria-hidden="true">
          <ValtierMonogram size={108} variant="etched" />
        </div>

        {/* Interactive Specular Metallic Sheen */}
        <div
          className="cbm-metal-glare"
          style={{
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.22) 0%, rgba(186,214,255,0.08) 32%, transparent 64%)`,
          }}
        />
        <div className="cbm-metal-rim" />

        {/* Top Row: Brand Crest + Balance + Contactless */}
        <div className="ct">
          <div>
            <div className="cbm-metal-brand">
              <ValtierMonogram size={15} variant="etched" />
              <span>VALTIER PRIVATE</span>
              {card.status !== 'approved' && (
                <span className={`cbm-metal-status ${isFrozen || card.status === 'declined' ? 'err' : ''}`}>
                  {card.status}
                </span>
              )}
            </div>
            <div className="n cbm-tnum">{formatCurrency(card.balance)}</div>
          </div>

          <svg className="cl" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="M8.5 8a6 6 0 0 1 0 8M11.8 5.5a9.8 9.8 0 0 1 0 13M15.2 3.2a13.6 13.6 0 0 1 0 17.6" />
          </svg>
        </div>

        {/* Precision Etched Gold-Champagne EMV Chip */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <svg className="chip" viewBox="0 0 50 38" width="44" height="33" aria-hidden="true">
            <defs>
              <linearGradient id="valtierChipGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f3dfa2" />
                <stop offset="48%" stopColor="#cfa653" />
                <stop offset="100%" stopColor="#ecd286" />
              </linearGradient>
            </defs>
            <rect x="1" y="1" width="48" height="36" rx="6.5" fill="url(#valtierChipGold)" stroke="#a88032" strokeWidth="1" />
            <path d="M1 13h14M1 25h14M35 13h14M35 25h14M15 1v36M35 1v36M15 13h20M15 25h20" stroke="#8e6924" strokeOpacity="0.72" strokeWidth="0.95" fill="none" />
            <rect x="19" y="13" width="12" height="12" rx="2.8" fill="none" stroke="#8e6924" strokeOpacity="0.75" strokeWidth="0.95" />
          </svg>
          <span className="cbm-metal-tier">TITANIUM VIRTUAL</span>
        </div>

        {/* Monospace Card Number */}
        <div className="num cbm-mono">
          {formatCardDigits(card.cardNumber, revealed && card.status === 'approved')}
        </div>

        {/* Bottom Metadata Row */}
        <div className="cb">
          <div className="nm">
            <small>Card holder</small>
            {(card.holderName || holderFallback || 'VALTIER MEMBER').toUpperCase()}
          </div>
          <div className="nm">
            <small>Valid thru</small>
            <span className="cbm-mono">{card.expiry}</span>
          </div>
          <span className="cbm-metal-network">{card.network}</span>
        </div>

        {/* Frosted Lock Overlay when Frozen */}
        {isFrozen && (
          <div className="cbm-metal-frozen-veil">
            <span>CARD LOCKED</span>
          </div>
        )}
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. MINI METALLIC CARD PREVIEW (DASHBOARD WIDGET)                           */
/* -------------------------------------------------------------------------- */
export function MiniMetallicCard({
  last4,
  network,
  frozen,
}: {
  last4: string;
  network: string;
  frozen?: boolean;
}) {
  return (
    <div className={`cbm-mini-card ${frozen ? 'is-frozen' : ''}`}>
      <div className="cbm-mini-card-sheen" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
        <ValtierMonogram size={11} variant="etched" />
        <span style={{ width: 10, height: 7, borderRadius: 2, background: 'linear-gradient(135deg,#f3dfa2,#c59944)', opacity: 0.9 }} />
      </div>
      <div
        className="cbm-mono"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 7.5,
          letterSpacing: '0.03em',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <span>••{last4}</span>
        <span style={{ fontWeight: 700, fontFamily: 'inherit' }}>{network}</span>
      </div>
    </div>
  );
}
