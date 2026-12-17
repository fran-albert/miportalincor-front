import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  GrowthReferenceLine,
  TargetHeight,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import {
  ACCENT,
  LINE_COLOR,
  MEDIAN_COLOR,
  OUT_OF_RANGE,
  formatXTick,
  percentileLabel,
  xTicks,
  yScale,
  type XDomain,
} from "./chart.utils";
import {
  formatCm,
  formatDate,
  formatIndicator,
  formatNumber,
  isOutOfRange,
  type PatientPoint,
  type ValueMode,
} from "./growth.utils";

interface Props {
  title: string;
  unit: string;
  domain: XDomain;
  lines: GrowthReferenceLine[];
  points: PatientPoint[];
  mode: ValueMode;
  /** Solo en la curva de talla. */
  targetHeight?: TargetHeight | null;
}

interface EndLabelProps {
  x?: number;
  y?: number;
  index?: number;
}

const endLabel =
  (percentile: number, lastIndex: number) =>
  ({ x, y, index }: EndLabelProps) =>
    index === lastIndex && typeof x === "number" && typeof y === "number" ? (
      <text
        x={x + 4}
        y={y}
        dy={3}
        fontSize={10}
        fill={percentile === 50 ? MEDIAN_COLOR : "#64748b"}
        fontWeight={percentile === 50 ? 600 : 400}
      >
        {percentileLabel(percentile)}
      </text>
    ) : (
      <g />
    );

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: PatientPoint;
}

const PatientDot = ({ cx, cy, payload }: DotProps) => {
  if (typeof cx !== "number" || typeof cy !== "number") return <g />;
  const color = isOutOfRange(payload?.result) ? OUT_OF_RANGE : ACCENT;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4.5}
      fill={color}
      stroke="#fff"
      strokeWidth={1.5}
    />
  );
};

interface TooltipProps {
  active?: boolean;
  payload?: { payload?: PatientPoint | { x: number; y: number } }[];
}

const isPatientPoint = (value: unknown): value is PatientPoint =>
  typeof value === "object" && value !== null && "valueLabel" in value;

const pointTooltip =
  (mode: ValueMode) =>
  ({ active, payload }: TooltipProps) => {
    const point = payload?.[0]?.payload;
    if (!active || !isPatientPoint(point)) return null;
    const indicator = formatIndicator(point.result, mode);
    return (
      <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-md">
        <p className="font-medium text-slate-900">{formatDate(point.date)}</p>
        <p className="text-slate-600">Edad: {point.ageLabel}</p>
        <p className="text-slate-900">
          {point.valueLabel}
          {indicator && (
            <span
              className={
                isOutOfRange(point.result)
                  ? "ml-2 font-semibold text-orange-600"
                  : "ml-2 text-slate-500"
              }
            >
              {indicator}
            </span>
          )}
        </p>
      </div>
    );
  };

export const GrowthChart = ({
  title,
  unit,
  domain,
  lines,
  points,
  mode,
  targetHeight,
}: Props) => {
  const showTarget =
    Boolean(targetHeight) && domain.unit === "days" && domain.to >= 18 * 365;
  const scale = yScale(
    lines,
    points,
    domain,
    showTarget && targetHeight ? [targetHeight.minCm, targetHeight.maxCm] : [],
  );
  const ticks = xTicks(domain);
  const visiblePoints = points.filter(
    (point) => point.x >= domain.from && point.x <= domain.to,
  );
  const targetBand = (domain.to - domain.from) * 0.015;

  return (
    <div className="w-full">
      <p className="pl-1 text-xs text-slate-500">{unit}</p>
      <div
        className="h-80 w-full sm:h-[380px]"
        role="img"
        aria-label={`${title}: líneas de percentil y ${visiblePoints.length} controles del paciente`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart margin={{ top: 10, right: 36, bottom: 4, left: -6 }}>
            <CartesianGrid stroke="#e2e8f0" />
            <XAxis
              type="number"
              dataKey="x"
              domain={[domain.from, domain.to]}
              ticks={ticks}
              tickFormatter={(value: number) => formatXTick(domain, value)}
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickLine={false}
              axisLine={{ stroke: "#cbd5e1" }}
              allowDataOverflow
            />
            <YAxis
              type="number"
              dataKey="y"
              domain={[scale.min, scale.max]}
              ticks={scale.ticks}
              tickFormatter={(value: number) => formatNumber(value, 1)}
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickLine={false}
              axisLine={false}
              width={44}
              allowDataOverflow
            />
            {showTarget && targetHeight && (
              <ReferenceArea
                x1={domain.to - targetBand}
                x2={domain.to}
                y1={targetHeight.minCm}
                y2={targetHeight.maxCm}
                fill={ACCENT}
                fillOpacity={0.18}
                stroke={ACCENT}
                strokeOpacity={0.5}
              />
            )}
            {showTarget && targetHeight && (
              <ReferenceLine
                y={targetHeight.cm}
                stroke={ACCENT}
                strokeDasharray="4 4"
                strokeOpacity={0.7}
                label={{
                  value: `Talla diana ${formatCm(targetHeight.cm)}`,
                  position: "insideTopLeft",
                  fontSize: 11,
                  fill: ACCENT,
                }}
              />
            )}
            {lines.map((line) => (
              <Line
                key={line.percentile}
                data={line.points}
                dataKey="y"
                type="monotone"
                stroke={line.percentile === 50 ? MEDIAN_COLOR : LINE_COLOR}
                strokeWidth={line.percentile === 50 ? 1.6 : 1}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
                label={endLabel(line.percentile, line.points.length - 1)}
              />
            ))}
            <Scatter
              data={visiblePoints}
              dataKey="y"
              fill={ACCENT}
              line={{ stroke: ACCENT, strokeWidth: 2 }}
              lineType="joint"
              shape={<PatientDot />}
              isAnimationActive={false}
            />
            <Tooltip
              shared={false}
              cursor={false}
              content={pointTooltip(mode)}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
