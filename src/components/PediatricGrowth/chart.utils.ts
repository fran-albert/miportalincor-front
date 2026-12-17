import type { GrowthReferenceLine } from "@/types/Pediatric-Growth/PediatricGrowth";
import { ageTicks, formatAgeTick, formatNumber, type PatientPoint } from "./growth.utils";

export const ACCENT = "#187B80";
export const OUT_OF_RANGE = "#ea580c";
export const LINE_COLOR = "#94a3b8";
export const MEDIAN_COLOR = "#475569";

export interface XDomain {
  unit: "days" | "cm";
  from: number;
  to: number;
}

/** Recorta las líneas al rango y deja ~`maxPoints` por línea (la OMS trae un punto por día). */
export const visibleLines = (
  lines: GrowthReferenceLine[],
  domain: XDomain,
  maxPoints = 140
): GrowthReferenceLine[] =>
  lines.map((line) => {
    const inside = line.points.filter(
      (point) => point.x >= domain.from && point.x <= domain.to
    );
    if (inside.length <= maxPoints) return { ...line, points: inside };
    const step = (inside.length - 1) / (maxPoints - 1);
    const sampled = Array.from({ length: maxPoints }, (_, index) => inside[Math.round(index * step)]);
    return { ...line, points: sampled };
  });

const niceStep = (span: number): number => {
  const raw = span / 8;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return nice * magnitude;
};

export interface YScale {
  min: number;
  max: number;
  ticks: number[];
}

export const yScale = (
  lines: GrowthReferenceLine[],
  points: PatientPoint[],
  domain: XDomain,
  extra: number[] = []
): YScale => {
  const values = [
    ...lines.flatMap((line) => line.points.map((point) => point.y)),
    ...points.filter((point) => point.x >= domain.from && point.x <= domain.to).map((point) => point.y),
    ...extra,
  ];
  if (values.length === 0) return { min: 0, max: 10, ticks: [0, 2, 4, 6, 8, 10] };
  const low = Math.min(...values);
  const high = Math.max(...values);
  const step = niceStep(Math.max(high - low, 1));
  const min = Math.max(0, Math.floor(low / step) * step);
  const max = Math.ceil(high / step) * step;
  const ticks: number[] = [];
  for (let value = min; value <= max + step / 1000; value += step) {
    ticks.push(Math.round(value * 1000) / 1000);
  }
  return { min, max, ticks };
};

export const xTicks = (domain: XDomain): number[] => {
  if (domain.unit === "days") return ageTicks(domain.from, domain.to);
  const ticks: number[] = [];
  const step = domain.to - domain.from > 60 ? 10 : 5;
  for (let cm = Math.ceil(domain.from / step) * step; cm <= domain.to; cm += step) {
    ticks.push(cm);
  }
  return ticks;
};

export const formatXTick = (domain: XDomain, value: number): string => {
  if (domain.unit === "cm") return `${formatNumber(value)} cm`;
  if (value === 0) return "0";
  return formatAgeTick(value);
};

export const percentileLabel = (percentile: number): string => `P${percentile}`;
