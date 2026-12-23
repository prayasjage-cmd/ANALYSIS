export interface LineChartSeries {
  readonly name: string;
  readonly color: string;
  readonly values: readonly number[];
}

export interface LineChartProps {
  readonly labels: readonly string[];
  readonly series: readonly LineChartSeries[];
  readonly height?: number;
  readonly yMax?: number;
  readonly yTicks?: readonly number[];
  readonly ariaLabel: string;
}

export function LineChart({
  labels,
  series,
  height = 200,
  yMax = 24,
  yTicks = [0, 6, 12, 18, 24],
  ariaLabel,
}: LineChartProps) {
  const width = 560;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const getX = (index: number) =>
    labels.length <= 1 ? padLeft + innerW / 2 : padLeft + (index / (labels.length - 1)) * innerW;
  const getY = (val: number) => padTop + innerH - (Math.max(0, Math.min(val, yMax)) / yMax) * innerH;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label={ariaLabel}
    >
      {yTicks.map((tick) => (
        <g key={tick}>
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={getY(tick)}
            y2={getY(tick)}
            stroke="rgba(67,70,85,0.35)"
            strokeWidth="1"
          />
          <text
            x={padLeft - 8}
            y={getY(tick) + 4}
            textAnchor="end"
            fill="#8D90A0"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            {tick}
          </text>
        </g>
      ))}
      {labels.map((label, idx) => (
        <text
          key={label}
          x={getX(idx)}
          y={height - 8}
          textAnchor="middle"
          fill="#8D90A0"
          fontSize="10"
          fontFamily="var(--font-mono)"
        >
          {label}
        </text>
      ))}
      {series.map((s) => {
        const pts = s.values.map((v, i) => `${getX(i)},${getY(v)}`).join(' ');
        return (
          <g key={s.name}>
            <polyline
              fill="none"
              stroke={s.color}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pts}
            />
            {s.values.map((v, i) => (
              <circle
                key={`${s.name}-${i}`}
                cx={getX(i)}
                cy={getY(v)}
                r="3.2"
                fill="#101418"
                stroke={s.color}
                strokeWidth="2"
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

export interface StackedColumnDatum {
  readonly label: string;
  readonly placement: number;
  readonly finishes: number;
  readonly wwcdShare: number;
  readonly total: number;
}

export function StackedColumnChart({ data }: { readonly data: readonly StackedColumnDatum[] }) {
  const width = 520;
  const height = 190;
  const padLeft = 32;
  const padRight = 14;
  const padTop = 20;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const yMax = 24;
  const slotW = innerW / data.length;
  const barW = Math.min(48, slotW * 0.48);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label="Points distribution stacked column chart"
    >
      {[0, 8, 16, 24].map((tick) => {
        const y = padTop + innerH - (tick / yMax) * innerH;
        return (
          <g key={tick}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={y}
              y2={y}
              stroke="rgba(67,70,85,0.35)"
              strokeWidth="1"
            />
            <text
              x={padLeft - 6}
              y={y + 4}
              textAnchor="end"
              fill="#8D90A0"
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              {tick}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const cx = padLeft + slotW * i + slotW / 2;
        const x = cx - barW / 2;
        const hPlace = (d.placement / yMax) * innerH;
        const hFinish = (d.finishes / yMax) * innerH;
        const hWwcd = (d.wwcdShare / yMax) * innerH;
        const yBase = padTop + innerH;

        return (
          <g key={d.label}>
            <rect x={x} y={yBase - hPlace} width={barW} height={hPlace} fill="#2563EB" rx="1" />
            <rect
              x={x}
              y={yBase - hPlace - hFinish}
              width={barW}
              height={hFinish}
              fill="#4CD7F6"
              rx="1"
            />
            <rect
              x={x}
              y={yBase - hPlace - hFinish - hWwcd}
              width={barW}
              height={hWwcd}
              fill="#4EDEA3"
              rx="2"
            />
            <text
              x={cx}
              y={yBase - hPlace - hFinish - hWwcd - 6}
              textAnchor="middle"
              fill="#E1E2E9"
              fontSize="10"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              {d.total.toFixed(1)}
            </text>
            <text
              x={cx}
              y={height - 8}
              textAnchor="middle"
              fill="#8D90A0"
              fontSize="11"
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export interface ActivityBarDatum {
  readonly label: string;
  readonly official: number;
  readonly scrims: number;
}

export function ActivityStackedBars({ data }: { readonly data: readonly ActivityBarDatum[] }) {
  const width = 520;
  const height = 190;
  const padLeft = 28;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const yMax = 12;
  const slotW = innerW / data.length;
  const barW = Math.min(20, slotW * 0.45);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label="Match activity per day chart"
    >
      {[0, 4, 8, 12].map((tick) => {
        const y = padTop + innerH - (tick / yMax) * innerH;
        return (
          <g key={tick}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={y}
              y2={y}
              stroke="rgba(67,70,85,0.35)"
              strokeWidth="1"
            />
            <text
              x={padLeft - 6}
              y={y + 4}
              textAnchor="end"
              fill="#8D90A0"
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              {tick}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const cx = padLeft + slotW * i + slotW / 2;
        const x = cx - barW / 2;
        const yBase = padTop + innerH;
        const hOff = (d.official / yMax) * innerH;
        const hScr = (d.scrims / yMax) * innerH;
        return (
          <g key={d.label}>
            <rect x={x} y={yBase - hOff} width={barW} height={hOff} fill="#2563EB" rx="1" />
            <rect
              x={x}
              y={yBase - hOff - hScr}
              width={barW}
              height={hScr}
              fill="#4CD7F6"
              rx="2"
            />
            <text
              x={cx}
              y={height - 8}
              textAnchor="middle"
              fill={i === data.length - 1 ? '#E1E2E9' : '#8D90A0'}
              fontSize="10"
              fontWeight={i === data.length - 1 ? '600' : '400'}
              fontFamily="var(--font-mono)"
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export interface SparklineProps {
  readonly values: readonly number[];
  readonly positive: boolean;
}

export function Sparkline({ values, positive }: SparklineProps) {
  const width = 68;
  const height = 22;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const points = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * (width - 4) + 2;
      const y = height - 4 - ((v - min) / span) * (height - 8);
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline
        fill="none"
        stroke={positive ? '#4EDEA3' : '#FFB95F'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export interface GroupedBarDatum {
  readonly label: string;
  readonly primary: number;
  readonly secondary: number;
}

export function GroupedBarChart({ data }: { readonly data: readonly GroupedBarDatum[] }) {
  const width = 500;
  const height = 180;
  const padLeft = 24;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const maxVal = Math.max(...data.flatMap((d) => [d.primary, d.secondary]), 12);
  const slotW = innerW / data.length;
  const barW = Math.min(20, slotW * 0.25);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label="Points composition grouped bar chart"
    >
      {[0, 0.5, 1].map((pct) => {
        const y = padTop + innerH * (1 - pct);
        return (
          <line
            key={pct}
            x1={padLeft}
            x2={width - padRight}
            y1={y}
            y2={y}
            stroke="rgba(67,70,85,0.35)"
            strokeWidth="1"
          />
        );
      })}
      {data.map((d, i) => {
        const cx = padLeft + slotW * i + slotW / 2;
        const h1 = (d.primary / maxVal) * innerH;
        const h2 = (d.secondary / maxVal) * innerH;
        const yBase = padTop + innerH;
        return (
          <g key={d.label}>
            <rect x={cx - barW - 2} y={yBase - h1} width={barW} height={h1} fill="#B4C5FF" rx="2" />
            <rect x={cx + 2} y={yBase - h2} width={barW} height={h2} fill="#4CD7F6" rx="2" />
            <text
              x={cx}
              y={height - 8}
              textAnchor="middle"
              fill="#8D90A0"
              fontSize="11"
              fontFamily="var(--font-mono)"
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
