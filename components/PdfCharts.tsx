import { formatCount } from "@/lib/stats";

/* Chart pieces for the PDF slide. Rasterised by html2canvas, so every color
   is a literal and every chart is plain inline SVG or flex boxes. */

export type ChartTone = "green" | "amber" | "grey" | "blue" | "gold" | "navy";

export const CHART_COLOR: Record<ChartTone, string> = {
  green: "#0f8a42",
  amber: "#d9a11e",
  grey: "#b9c6d1",
  blue: "#297cc1",
  gold: "#c9971b",
  navy: "#072334",
};

function pct(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

export type ChartSegment = { label: string; value: number; tone: ChartTone; href?: string };

/** Ring chart with a headline number in the middle. */
export function Donut({
  segments,
  size = 148,
  thickness = 18,
  center,
  caption,
}: {
  segments: ChartSegment[];
  size?: number;
  thickness?: number;
  center: string;
  caption: string;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = segments.filter((segment) => segment.value > 0).length > 1 ? 3 : 0;
  let offset = 0;

  return (
    <div className="pchart-donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e6edf2" strokeWidth={thickness} />
        {total > 0
          ? segments.map((segment) => {
              if (segment.value <= 0) return null;
              const length = (segment.value / total) * circumference;
              const dash = Math.max(length - gap, 0.5);
              const node = (
                <circle
                  key={segment.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={CHART_COLOR[segment.tone]}
                  strokeWidth={thickness}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              );
              offset += length;
              return node;
            })
          : null}
      </svg>
      <div className="pchart-donut__center">
        <span className="pchart-donut__value">{center}</span>
        <span className="pchart-donut__caption">{caption}</span>
      </div>
    </div>
  );
}

/** Legend with value, share and a thin proportional bar per row. */
export function LegendBars({
  segments,
  total,
  playIconUrl,
}: {
  segments: ChartSegment[];
  total?: number;
  /** When set, segments with an href get a clickable play icon (kept as a link in the PDF). */
  playIconUrl?: string;
}) {
  const sum = total ?? segments.reduce((acc, segment) => acc + segment.value, 0);
  return (
    <ul className="pchart-legend">
      {segments.map((segment) => (
        <li key={segment.label} className="pchart-legend__row">
          <span className="pchart-legend__dot" style={{ background: CHART_COLOR[segment.tone] }} />
          <span className="pchart-legend__label">
            {segment.label}
            {segment.href && playIconUrl ? (
              <a
                className="pchart-play"
                href={segment.href}
                data-pdf-link={segment.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open video: ${segment.label}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={playIconUrl} alt="" width={11} height={11} />
              </a>
            ) : null}
          </span>
          <span className="pchart-legend__value">{formatCount(segment.value)}</span>
          <span className="pchart-legend__pct">{pct(segment.value, sum)}%</span>
          <span className="pchart-legend__track">
            <span
              className="pchart-legend__fill"
              style={{ width: `${pct(segment.value, sum)}%`, background: CHART_COLOR[segment.tone] }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One labelled 100% bar: accurate vs inaccurate, numbers printed inside the segments. */
export function SplitBar({
  label,
  good,
  bad,
  goodLabel = "Accurate",
  badLabel = "Inaccurate",
}: {
  label: string;
  good: number;
  bad: number;
  goodLabel?: string;
  badLabel?: string;
}) {
  const total = good + bad;
  return (
    <div className="pchart-split">
      <div className="pchart-split__head">
        <span className="pchart-split__label">{label}</span>
        <span className="pchart-split__rate">
          <strong>{pct(good, total)}%</strong> · {formatCount(good)}/{formatCount(total)}
        </span>
      </div>
      <div className="pchart-split__bar">
        {total === 0 ? <span className="pchart-split__empty">No attempts</span> : null}
        {good > 0 ? (
          <span className="pchart-split__seg" style={{ flex: `${good} 1 0`, background: CHART_COLOR.green }}>
            {formatCount(good)}
          </span>
        ) : null}
        {bad > 0 ? (
          <span className="pchart-split__seg" style={{ flex: `${bad} 1 0`, background: CHART_COLOR.amber }}>
            {formatCount(bad)}
          </span>
        ) : null}
      </div>
      <div className="pchart-split__keys">
        <span>
          <i style={{ background: CHART_COLOR.green }} />
          {goodLabel}
        </span>
        <span>
          <i style={{ background: CHART_COLOR.amber }} />
          {badLabel}
        </span>
      </div>
    </div>
  );
}

/** Stepped funnel — each step's bar is scaled to the first step. */
export function Funnel({ steps }: { steps: { label: string; value: number; tone: ChartTone }[] }) {
  const max = Math.max(steps[0]?.value ?? 0, 1);
  return (
    <ol className="pchart-funnel">
      {steps.map((step, index) => (
        <li key={step.label} className="pchart-funnel__step">
          <span className="pchart-funnel__label">{step.label}</span>
          <span className="pchart-funnel__track">
            <span
              className="pchart-funnel__bar"
              style={{
                width: `${Math.max((step.value / max) * 100, step.value > 0 ? 8 : 0)}%`,
                background: CHART_COLOR[step.tone],
              }}
            />
          </span>
          <span className="pchart-funnel__value">
            {formatCount(step.value)}
            {index > 0 ? <span className="pchart-funnel__pct">{pct(step.value, steps[index - 1].value)}%</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Big number with a caption, used beside the charts. */
export function KpiTile({ label, value, tone = "navy" }: { label: string; value: number | string; tone?: ChartTone }) {
  return (
    <div className="pchart-kpi" style={{ borderTopColor: CHART_COLOR[tone] }}>
      <span className="pchart-kpi__value" style={{ color: tone === "grey" ? "#6b8192" : CHART_COLOR[tone] }}>
        {typeof value === "number" ? formatCount(value) : value}
      </span>
      <span className="pchart-kpi__label">{label}</span>
    </div>
  );
}
