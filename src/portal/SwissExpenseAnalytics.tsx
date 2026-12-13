import { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { BankTransaction, formatCurrency } from '../types/banking';

type TimeRange = '30D' | '90D' | '1Y' | 'ALL';
type ChartView = 'trend' | 'cashflow';

interface PeriodBucket {
  key: string;
  label: string;
  fullLabel: string;
  outflow: number;
  inflow: number;
  cumulativeOutflow: number;
  count: number;
}

interface CategorySlice {
  name: string;
  amount: number;
  count: number;
  share: number;
  color: string;
}

// Restrained Private Swiss Wealth institutional palette (cool neutrals + navy + muted accents)
const SWISS_PALETTE = [
  '#1d40a8', // Valtier Royal Navy
  '#2f5d8a', // Alpine Steel Blue
  '#0f6b64', // Geneva Deep Teal
  '#64548f', // Muted Slate Violet
  '#8c6737', // Brushed Champagne Bronze
  '#5a6b82', // Cool Pewter
];

function parseTransactionDate(tx: BankTransaction): Date | null {
  const candidates = [tx.date, tx.dateShort];
  for (const raw of candidates) {
    if (!raw) continue;
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return null;
}

function formatCompactAxis(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 10_000) return `$${Math.round(val / 1_000)}k`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}k`;
  return `$${Math.round(val)}`;
}

function normalizeCategory(tx: BankTransaction): string {
  const raw = (tx.category || '').trim();
  if (raw) return raw;
  if (tx.type === 'wire transfer') return 'Wire Transfers';
  if (tx.type === 'withdrawal') return 'Withdrawals';
  if (tx.type === 'payment') return 'Bill Payments';
  return 'Transfers';
}

function buildSmoothCurve(pts: { x: number; y: number }[]): string {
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

export function SwissExpenseAnalytics({
  transactions,
  hideBalances,
  selectedCategory,
  onSelectCategory,
  onStartTransfer,
}: {
  transactions: BankTransaction[];
  hideBalances: boolean;
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
  onStartTransfer: () => void;
}) {
  const [range, setRange] = useState<TimeRange>('ALL');
  const [chartView, setChartView] = useState<ChartView>('trend');
  const [activeBucketIdx, setActiveBucketIdx] = useState<number | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const mask = (amount: number, signed = false): string => {
    if (hideBalances) return '••••••';
    if (!signed) return formatCurrency(amount);
    const prefix = amount > 0 ? '+' : amount < 0 ? '-' : '';
    return `${prefix}${formatCurrency(Math.abs(amount))}`;
  };

  /* Filter transactions by selected time horizon (excluding declined) */
  const scopedTransactions = useMemo(() => {
    const active = (transactions ?? []).filter((t) => t.status !== 'declined');
    if (range === 'ALL') return active;

    const now = Date.now();
    const days = range === '30D' ? 30 : range === '90D' ? 90 : 365;
    const cutoff = now - days * 86_400_000;

    return active.filter((t) => {
      const parsed = parseTransactionDate(t);
      if (!parsed) return true;
      return parsed.getTime() >= cutoff;
    });
  }, [transactions, range]);

  /* Aggregate executive KPI metrics */
  const metrics = useMemo(() => {
    let totalOutflow = 0;
    let totalInflow = 0;
    let outgoingCount = 0;
    let pendingOutflow = 0;
    let largestOutflow: { amount: number; label: string; category: string } | null = null;

    for (const tx of scopedTransactions) {
      if (tx.amount < 0) {
        const amt = Math.abs(tx.amount);
        totalOutflow += amt;
        outgoingCount += 1;
        if (tx.status === 'pending') pendingOutflow += amt;
        if (!largestOutflow || amt > largestOutflow.amount) {
          largestOutflow = {
            amount: amt,
            label: (tx.description || 'Outflow').replace(/^(Transfer to|Wire to|Payment to|Bill Payment —)\s+/i, ''),
            category: normalizeCategory(tx),
          };
        }
      } else if (tx.amount > 0) {
        totalInflow += tx.amount;
      }
    }

    const avgOutflow = outgoingCount > 0 ? totalOutflow / outgoingCount : 0;
    const netFlow = totalInflow - totalOutflow;
    const spendRatio = totalInflow > 0 ? Math.min(999, Math.round((totalOutflow / totalInflow) * 100)) : null;

    return {
      totalOutflow,
      totalInflow,
      netFlow,
      outgoingCount,
      avgOutflow,
      pendingOutflow,
      largestOutflow,
      spendRatio,
    };
  }, [scopedTransactions]);

  /* Group into chronological period buckets for the Swiss chart */
  const buckets: PeriodBucket[] = useMemo(() => {
    if (scopedTransactions.length === 0) return [];

    // Sort oldest -> newest
    const sorted = [...scopedTransactions].sort((a, b) => {
      const da = parseTransactionDate(a)?.getTime() ?? 0;
      const db = parseTransactionDate(b)?.getTime() ?? 0;
      return da - db;
    });

    // Decide granularity: month buckets if spanning > 65 days, otherwise day buckets
    const firstTs = parseTransactionDate(sorted[0])?.getTime() ?? 0;
    const lastTs = parseTransactionDate(sorted[sorted.length - 1])?.getTime() ?? 0;
    const spanDays = firstTs > 0 && lastTs > 0 ? (lastTs - firstTs) / 86_400_000 : 0;
    const groupByMonth = spanDays > 65 || range === '1Y';

    const map = new Map<string, Omit<PeriodBucket, 'cumulativeOutflow'>>();

    for (const tx of sorted) {
      const d = parseTransactionDate(tx);
      let key: string;
      let label: string;
      let fullLabel: string;

      if (d) {
        if (groupByMonth) {
          key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          label = d.toLocaleDateString('en-US', { month: 'short' });
          fullLabel = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        } else {
          key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          fullLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }
      } else {
        key = tx.dateShort || tx.date || tx.id;
        label = (tx.dateShort || 'Recent').slice(0, 8);
        fullLabel = tx.date || tx.dateShort || 'Recent';
      }

      const existing = map.get(key) ?? {
        key,
        label,
        fullLabel,
        outflow: 0,
        inflow: 0,
        count: 0,
      };
      if (tx.amount < 0) {
        existing.outflow += Math.abs(tx.amount);
        existing.count += 1;
      } else if (tx.amount > 0) {
        existing.inflow += tx.amount;
      }
      map.set(key, existing);
    }

    let list = Array.from(map.values());
    if (list.length > 12) {
      list = list.slice(list.length - 12);
    }

    let running = 0;
    return list.map((b) => {
      running += b.outflow;
      return { ...b, cumulativeOutflow: running };
    });
  }, [scopedTransactions, range]);

  /* Aggregate outflows by category */
  const categories: CategorySlice[] = useMemo(() => {
    const map = new Map<string, { amount: number; count: number }>();
    let total = 0;

    for (const tx of scopedTransactions) {
      if (tx.amount >= 0) continue;
      const cat = normalizeCategory(tx);
      const amt = Math.abs(tx.amount);
      total += amt;
      const prev = map.get(cat) ?? { amount: 0, count: 0 };
      prev.amount += amt;
      prev.count += 1;
      map.set(cat, prev);
    }

    const sorted = Array.from(map.entries()).sort((a, b) => b[1].amount - a[1].amount);
    const top = sorted.slice(0, 5);
    const rest = sorted.slice(5);

    if (rest.length > 0) {
      const restSum = rest.reduce((s, [, v]) => s + v.amount, 0);
      const restCount = rest.reduce((s, [, v]) => s + v.count, 0);
      top.push(['Other', { amount: restSum, count: restCount }]);
    }

    return top.map(([name, data], idx) => ({
      name,
      amount: data.amount,
      count: data.count,
      share: total > 0 ? (data.amount / total) * 100 : 0,
      color: SWISS_PALETTE[idx % SWISS_PALETTE.length],
    }));
  }, [scopedTransactions]);

  /* SVG Chart Geometry */
  const chartGeometry = useMemo(() => {
    const W = 640;
    const H = 224;
    const padL = 12;
    const padR = 54;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxSeries =
      chartView === 'trend'
        ? Math.max(...buckets.map((b) => Math.max(b.cumulativeOutflow, b.outflow)), 100)
        : Math.max(...buckets.map((b) => Math.max(b.outflow, b.inflow)), 100);

    // Round Y ceiling nicely
    const magnitude = Math.pow(10, Math.floor(Math.log10(maxSeries)));
    const niceMax = Math.ceil((maxSeries * 1.12) / magnitude) * magnitude;

    const yTicks = [0, 0.33, 0.66, 1].map((r) => ({
      value: niceMax * r,
      y: padT + plotH - r * plotH,
    }));

    const count = buckets.length;
    const stepX = count > 0 ? plotW / count : plotW;

    const plotted = buckets.map((b, idx) => {
      const cx =
        count === 1
          ? padL + plotW / 2
          : chartView === 'trend'
            ? padL + (idx / Math.max(1, count - 1)) * plotW
            : padL + stepX * idx + stepX / 2;

      const cumY = padT + plotH - (b.cumulativeOutflow / niceMax) * plotH;
      const outY = padT + plotH - (b.outflow / niceMax) * plotH;
      const inY = padT + plotH - (b.inflow / niceMax) * plotH;
      const outH = Math.max(b.outflow > 0 ? 3 : 0, padT + plotH - outY);
      const inH = Math.max(b.inflow > 0 ? 3 : 0, padT + plotH - inY);

      return {
        bucket: b,
        cx,
        cumY,
        outY,
        inY,
        outH,
        inH,
      };
    });

    const linePts = plotted.map((p) => ({ x: p.cx, y: p.cumY }));
    const linePath = buildSmoothCurve(linePts);
    const firstX = linePts[0]?.x ?? padL;
    const lastX = linePts[linePts.length - 1]?.x ?? padL + plotW;
    const baselineY = padT + plotH;
    const areaPath =
      linePts.length > 1
        ? `${linePath} L ${lastX.toFixed(1)} ${baselineY.toFixed(1)} L ${firstX.toFixed(1)} ${baselineY.toFixed(1)} Z`
        : '';

    const barWidth = Math.min(22, Math.max(8, stepX * 0.28));

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      baselineY,
      yTicks,
      plotted,
      linePath,
      areaPath,
      barWidth,
    };
  }, [buckets, chartView]);

  const activePlotted =
    activeBucketIdx !== null ? chartGeometry.plotted[activeBucketIdx] ?? null : null;

  const updatePointerFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || chartGeometry.plotted.length === 0) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((clientX - rect.left) / rect.width) * chartGeometry.W;
    let nearest = 0;
    let minD = Infinity;
    chartGeometry.plotted.forEach((p, i) => {
      const d = Math.abs(p.cx - relX);
      if (d < minD) {
        minD = d;
        nearest = i;
      }
    });
    setActiveBucketIdx(nearest);
  };

  /* Ring chart arc math */
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringSegments = useMemo(() => {
    let offset = 0;
    const gap = categories.length > 1 ? 3.5 : 0;
    return categories.map((cat) => {
      const rawLen = (cat.share / 100) * ringCircumference;
      const visibleLen = Math.max(0, rawLen - gap);
      const seg = {
        ...cat,
        dashArray: `${visibleLen.toFixed(2)} ${(ringCircumference - visibleLen).toFixed(2)}`,
        dashOffset: -offset,
      };
      offset += rawLen;
      return seg;
    });
  }, [categories, ringCircumference]);

  const focusedCategoryName = hoveredCategory || selectedCategory;
  const focusedCategory =
    focusedCategoryName ? categories.find((c) => c.name === focusedCategoryName) ?? null : null;

  const hasExpenses = metrics.totalOutflow > 0;

  return (
    <div className="cbm-exp-panel" aria-label="Full Expense Analytics">
      {/* Header Row: Title + Segmented Range Selector */}
      <div className="cbm-exp-head">
        <div>
          <div className="cbm-exp-title">Expense Analytics</div>
          <div className="cbm-exp-sub">
            {metrics.outgoingCount > 0 ? (
              <>
                <span>{metrics.outgoingCount} outgoing {metrics.outgoingCount === 1 ? 'entry' : 'entries'}</span>
                <span aria-hidden="true"> · </span>
                <span>Avg {mask(metrics.avgOutflow)}</span>
                {metrics.spendRatio !== null && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{metrics.spendRatio}% of inflow</span>
                  </>
                )}
              </>
            ) : (
              <span>No outgoing spend recorded in this period</span>
            )}
          </div>
        </div>

        <div className="cbm-exp-controls">
          <div className="cbm-seg-ctrl" role="tablist" aria-label="Time horizon">
            {(['30D', '90D', '1Y', 'ALL'] as TimeRange[]).map((r) => (
              <button
                key={r}
                type="button"
                role="tab"
                aria-selected={range === r}
                className={range === r ? 'on' : ''}
                onClick={() => {
                  setRange(r);
                  setActiveBucketIdx(null);
                }}
              >
                {r === 'ALL' ? 'All' : r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Executive Tabular Metric Strip (Hairline-separated, no nested cards) */}
      <div className="cbm-exp-kpis">
        <div className="cbm-exp-kpi">
          <span className="cbm-exp-kpi-lbl">Total Outflows</span>
          <strong className="cbm-exp-kpi-val cbm-tnum is-primary">
            {mask(metrics.totalOutflow)}
          </strong>
          <span className="cbm-exp-kpi-meta">
            {metrics.pendingOutflow > 0
              ? `${mask(metrics.pendingOutflow)} pending`
              : 'Settled & pending'}
          </span>
        </div>

        <div className="cbm-exp-kpi">
          <span className="cbm-exp-kpi-lbl">Total Inflows</span>
          <strong className="cbm-exp-kpi-val cbm-tnum" style={{ color: 'var(--green)' }}>
            {mask(metrics.totalInflow)}
          </strong>
          <span className="cbm-exp-kpi-meta">Credits received</span>
        </div>

        <div className="cbm-exp-kpi">
          <span className="cbm-exp-kpi-lbl">Net Cashflow</span>
          <strong
            className="cbm-exp-kpi-val cbm-tnum"
            style={{ color: metrics.netFlow >= 0 ? 'var(--green)' : 'var(--red)' }}
          >
            {mask(metrics.netFlow, true)}
          </strong>
          <span className="cbm-exp-kpi-meta">
            {metrics.netFlow >= 0 ? 'Net surplus' : 'Net drawdown'}
          </span>
        </div>

        <div className="cbm-exp-kpi">
          <span className="cbm-exp-kpi-lbl">Largest Outflow</span>
          <strong className="cbm-exp-kpi-val cbm-tnum">
            {metrics.largestOutflow ? mask(metrics.largestOutflow.amount) : '$0.00'}
          </strong>
          <span className="cbm-exp-kpi-meta">
            {metrics.largestOutflow ? metrics.largestOutflow.category : 'No outflows'}
          </span>
        </div>
      </div>

      {!hasExpenses && metrics.totalInflow === 0 ? (
        <div className="cbm-exp-empty">
          <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--ink)' }}>
            No expense activity in this horizon
          </div>
          <p style={{ margin: '4px 0 14px', fontSize: 13.5, color: 'var(--mute)' }}>
            Outgoing transfers, bill payments, and wire settlements will plot automatically here.
          </p>
          <button type="button" className="cbm-avatar-btn" onClick={onStartTransfer}>
            Make a Transfer
          </button>
        </div>
      ) : (
        <>
          {/* Interactive Swiss Chart Section */}
          <div className="cbm-exp-chart-section">
            <div className="cbm-exp-chart-bar">
              <div className="cbm-exp-readout">
                {activePlotted ? (
                  <>
                    <span className="cbm-exp-readout-date">{activePlotted.bucket.fullLabel}</span>
                    <span aria-hidden="true" style={{ color: 'var(--mute)' }}> · </span>
                    <span className="cbm-tnum" style={{ color: 'var(--ink)', fontWeight: 600 }}>
                      Out {mask(activePlotted.bucket.outflow)}
                    </span>
                    {chartView === 'cashflow' ? (
                      <>
                        <span aria-hidden="true" style={{ color: 'var(--mute)' }}> · </span>
                        <span className="cbm-tnum" style={{ color: 'var(--green)', fontWeight: 600 }}>
                          In {mask(activePlotted.bucket.inflow)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true" style={{ color: 'var(--mute)' }}> · </span>
                        <span className="cbm-tnum" style={{ color: 'var(--pri)', fontWeight: 600 }}>
                          Cum. {mask(activePlotted.bucket.cumulativeOutflow)}
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <span style={{ color: 'var(--mute)' }}>
                    {chartView === 'trend'
                      ? 'Cumulative outflow trajectory · Scrub chart to inspect'
                      : 'Period inflows vs. outflows · Hover or tap bars'}
                  </span>
                )}
              </div>

              <div className="cbm-seg-ctrl" role="tablist" aria-label="Chart mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartView === 'trend'}
                  className={chartView === 'trend' ? 'on' : ''}
                  onClick={() => {
                    setChartView('trend');
                    setActiveBucketIdx(null);
                  }}
                >
                  Spend Trend
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartView === 'cashflow'}
                  className={chartView === 'cashflow' ? 'on' : ''}
                  onClick={() => {
                    setChartView('cashflow');
                    setActiveBucketIdx(null);
                  }}
                >
                  In vs Out
                </button>
              </div>
            </div>

            <div className="cbm-exp-svg-wrap">
              {activePlotted && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.14 }}
                  className="cbm-exp-tooltip cbm-tnum"
                  style={{
                    left: `${Math.min(78, Math.max(20, (activePlotted.cx / chartGeometry.W) * 100))}%`,
                  }}
                >
                  <div className="cbm-exp-tt-date">{activePlotted.bucket.fullLabel}</div>
                  <div className="cbm-exp-tt-row">
                    <span>Outflow</span>
                    <b>{mask(activePlotted.bucket.outflow)}</b>
                  </div>
                  {chartView === 'cashflow' ? (
                    <div className="cbm-exp-tt-row">
                      <span>Inflow</span>
                      <b style={{ color: '#6ee7b7' }}>{mask(activePlotted.bucket.inflow)}</b>
                    </div>
                  ) : (
                    <div className="cbm-exp-tt-row">
                      <span>Cumulative</span>
                      <b style={{ color: '#93c5fd' }}>{mask(activePlotted.bucket.cumulativeOutflow)}</b>
                    </div>
                  )}
                </motion.div>
              )}

              <svg
                ref={svgRef}
                viewBox={`0 0 ${chartGeometry.W} ${chartGeometry.H}`}
                className="cbm-exp-svg"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  updatePointerFromClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (e.pointerType === 'mouse' || e.buttons > 0) {
                    updatePointerFromClientX(e.clientX);
                  }
                }}
                onPointerUp={() => setActiveBucketIdx(null)}
                onPointerLeave={() => setActiveBucketIdx(null)}
                onPointerCancel={() => setActiveBucketIdx(null)}
                role="img"
                aria-label="Interactive full expense chart"
              >
                <defs>
                  <linearGradient id="valtierSwissExpArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--pri)" stopOpacity="0.22" />
                    <stop offset="78%" stopColor="var(--pri)" stopOpacity="0.03" />
                    <stop offset="100%" stopColor="var(--pri)" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Swiss horizontal hairline gridlines + right-aligned tabular axis labels */}
                {chartGeometry.yTicks.map((t, i) => (
                  <g key={i}>
                    <line
                      x1={chartGeometry.padL}
                      y1={t.y}
                      x2={chartGeometry.W - chartGeometry.padR + 4}
                      y2={t.y}
                      stroke="var(--ln)"
                      strokeWidth="1"
                      strokeDasharray={i === 0 ? undefined : '2 4'}
                    />
                    <text
                      x={chartGeometry.W - 4}
                      y={t.y + 3.5}
                      textAnchor="end"
                      className="cbm-exp-axis-txt"
                    >
                      {hideBalances ? '••' : formatCompactAxis(t.value)}
                    </text>
                  </g>
                ))}

                {chartView === 'trend' ? (
                  <>
                    {/* Subtle per-period outflow columns behind the cumulative spline */}
                    {chartGeometry.plotted.map((p, idx) => {
                      const isActive = activeBucketIdx === idx;
                      return (
                        <rect
                          key={p.bucket.key}
                          x={p.cx - chartGeometry.barWidth / 2}
                          y={p.outY}
                          width={chartGeometry.barWidth}
                          height={p.outH}
                          rx="3"
                          fill="var(--pri)"
                          fillOpacity={isActive ? 0.34 : 0.14}
                        />
                      );
                    })}

                    {chartGeometry.areaPath && (
                      <path d={chartGeometry.areaPath} fill="url(#valtierSwissExpArea)" />
                    )}
                    {chartGeometry.linePath && (
                      <path
                        d={chartGeometry.linePath}
                        fill="none"
                        stroke="var(--pri)"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Active crosshair & node */}
                    {activePlotted ? (
                      <>
                        <line
                          x1={activePlotted.cx}
                          y1={chartGeometry.padT}
                          x2={activePlotted.cx}
                          y2={chartGeometry.baselineY}
                          stroke="var(--pri)"
                          strokeOpacity="0.45"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <circle
                          cx={activePlotted.cx}
                          cy={activePlotted.cumY}
                          r="8"
                          fill="var(--pri)"
                          fillOpacity="0.16"
                        />
                        <circle
                          cx={activePlotted.cx}
                          cy={activePlotted.cumY}
                          r="4"
                          fill="var(--card)"
                          stroke="var(--pri)"
                          strokeWidth="2.4"
                        />
                      </>
                    ) : (
                      chartGeometry.plotted.length > 0 && (
                        <circle
                          cx={chartGeometry.plotted[chartGeometry.plotted.length - 1].cx}
                          cy={chartGeometry.plotted[chartGeometry.plotted.length - 1].cumY}
                          r="3.8"
                          fill="var(--pri)"
                        />
                      )
                    )}
                  </>
                ) : (
                  /* Cashflow Grouped Bars: Inflow (Muted Emerald) vs Outflow (Royal Navy) */
                  <>
                    {chartGeometry.plotted.map((p, idx) => {
                      const isActive = activeBucketIdx === idx;
                      const halfBar = Math.min(14, Math.max(6, chartGeometry.barWidth * 0.65));
                      const gap = 3;
                      return (
                        <g key={p.bucket.key}>
                          {isActive && (
                            <rect
                              x={p.cx - halfBar - gap - 5}
                              y={chartGeometry.padT}
                              width={(halfBar + gap + 5) * 2}
                              height={chartGeometry.plotH}
                              rx="6"
                              fill="var(--pri-soft)"
                              fillOpacity="0.7"
                            />
                          )}
                          {/* Inflow bar */}
                          <rect
                            x={p.cx - halfBar - gap / 2}
                            y={p.inY}
                            width={halfBar}
                            height={p.inH}
                            rx="3"
                            fill="var(--green)"
                            fillOpacity={activeBucketIdx === null || isActive ? 0.78 : 0.35}
                          />
                          {/* Outflow bar */}
                          <rect
                            x={p.cx + gap / 2}
                            y={p.outY}
                            width={halfBar}
                            height={p.outH}
                            rx="3"
                            fill="var(--pri)"
                            fillOpacity={activeBucketIdx === null || isActive ? 0.94 : 0.4}
                          />
                        </g>
                      );
                    })}
                  </>
                )}

                {/* X-Axis Period Labels (sampled so labels never collide) */}
                {chartGeometry.plotted.map((p, idx) => {
                  const total = chartGeometry.plotted.length;
                  const showEvery = total > 8 ? 2 : 1;
                  if (idx % showEvery !== 0 && idx !== total - 1) return null;
                  const isActive = activeBucketIdx === idx;
                  return (
                    <text
                      key={`lbl-${p.bucket.key}`}
                      x={p.cx}
                      y={chartGeometry.H - 10}
                      textAnchor="middle"
                      className={`cbm-exp-axis-txt${isActive ? ' is-active' : ''}`}
                    >
                      {p.bucket.label}
                    </text>
                  );
                })}
              </svg>
            </div>

            {chartView === 'cashflow' && (
              <div className="cbm-exp-legend">
                <span>
                  <i style={{ background: 'var(--green)' }} /> Inflows
                </span>
                <span>
                  <i style={{ background: 'var(--pri)' }} /> Outflows
                </span>
              </div>
            )}
          </div>

          {/* Category Allocation Breakdown: Swiss Ring + Interactive Ledger */}
          {categories.length > 0 && (
            <div className="cbm-exp-cat-section">
              <div className="cbm-exp-cat-head">
                <span className="cbm-exp-sec-title">Allocation by Category</span>
                {selectedCategory ? (
                  <button
                    type="button"
                    className="cbm-exp-clear-btn"
                    onClick={() => onSelectCategory(null)}
                  >
                    Filtered: {selectedCategory} · Clear
                  </button>
                ) : (
                  <span className="cbm-exp-sub">Select a category to filter ledger</span>
                )}
              </div>

              <div className="cbm-exp-cat-grid">
                {/* Left: Thin-stroke Swiss Allocation Ring */}
                <div className="cbm-exp-ring-wrap">
                  <svg viewBox="0 0 148 148" className="cbm-exp-ring-svg" aria-hidden="true">
                    <circle
                      cx="74"
                      cy="74"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--pan)"
                      strokeWidth="13"
                    />
                    <g transform="rotate(-90 74 74)">
                      {ringSegments.map((seg) => {
                        const isDimmed =
                          focusedCategoryName !== null && focusedCategoryName !== seg.name;
                        const isSelected = selectedCategory === seg.name;
                        return (
                          <circle
                            key={seg.name}
                            cx="74"
                            cy="74"
                            r={ringRadius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={isSelected ? 15.5 : 13}
                            strokeDasharray={seg.dashArray}
                            strokeDashoffset={seg.dashOffset}
                            strokeLinecap="butt"
                            opacity={isDimmed ? 0.28 : 1}
                            style={{ cursor: 'pointer', transition: 'opacity 0.16s ease, stroke-width 0.16s ease' }}
                            onMouseEnter={() => setHoveredCategory(seg.name)}
                            onMouseLeave={() => setHoveredCategory(null)}
                            onClick={() =>
                              onSelectCategory(selectedCategory === seg.name ? null : seg.name)
                            }
                          />
                        );
                      })}
                    </g>
                  </svg>

                  <div className="cbm-exp-ring-center">
                    <span className="cbm-exp-ring-kicker">
                      {focusedCategory ? focusedCategory.name : 'Total Spend'}
                    </span>
                    <strong className="cbm-exp-ring-val cbm-tnum">
                      {focusedCategory
                        ? `${Math.round(focusedCategory.share)}%`
                        : mask(metrics.totalOutflow)}
                    </strong>
                    <span className="cbm-exp-ring-sub cbm-tnum">
                      {focusedCategory
                        ? mask(focusedCategory.amount)
                        : `${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`}
                    </span>
                  </div>
                </div>

                {/* Right: Ranked Hairline Category Ledger */}
                <div className="cbm-exp-cat-list">
                  {categories.map((cat) => {
                    const isSelected = selectedCategory === cat.name;
                    const isDimmed =
                      focusedCategoryName !== null && focusedCategoryName !== cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        className={`cbm-exp-cat-row${isSelected ? ' on' : ''}`}
                        style={{ opacity: isDimmed ? 0.55 : 1 }}
                        onMouseEnter={() => setHoveredCategory(cat.name)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        onClick={() =>
                          onSelectCategory(selectedCategory === cat.name ? null : cat.name)
                        }
                      >
                        <div className="cbm-exp-cat-top">
                          <span className="cbm-exp-cat-name">
                            <i className="cbm-exp-swatch" style={{ background: cat.color }} />
                            <span>{cat.name}</span>
                          </span>
                          <span className="cbm-exp-cat-amt cbm-tnum">{mask(cat.amount)}</span>
                        </div>
                        <div className="cbm-exp-cat-bot">
                          <div className="cbm-exp-bar-track">
                            <div
                              className="cbm-exp-bar-fill"
                              style={{
                                width: `${Math.max(2, cat.share)}%`,
                                background: cat.color,
                              }}
                            />
                          </div>
                          <span className="cbm-exp-cat-meta cbm-tnum">
                            {cat.share.toFixed(1)}% · {cat.count}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
