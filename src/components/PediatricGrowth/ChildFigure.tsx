import { useId } from "react";
import type { GrowthSex, TargetHeight } from "@/types/Pediatric-Growth/PediatricGrowth";
import { ACCENT } from "./chart.utils";
import {
  SHADOW_COLOR,
  buildFigure,
  figureGradients,
  figureVariant,
  rulerScale,
  type FigurePaint,
  type FigureShape,
} from "./figure";
import { formatNumber } from "./growth.utils";

interface Props {
  sex: GrowthSex | null;
  ageDays: number;
  /** Sin talla (o sin sexo) se dibuja una silueta gris de referencia. */
  heightCm: number | null;
  targetHeight: TargetHeight | null;
  className?: string;
}

const WIDTH = 240;
const HEIGHT = 300;
const FLOOR = 282;
const TOP = 22;
const RULER_X = 46;
const FIGURE_X = 150;

const FigureShapes = ({ shapes, fill }: { shapes: FigureShape[]; fill: (paint: FigurePaint) => string }) => (
  <>
    {shapes.map((shape, index) =>
      shape.kind === "ellipse" ? (
        <ellipse
          key={index}
          cx={shape.cx}
          cy={shape.cy}
          rx={shape.rx}
          ry={shape.ry}
          fill={fill(shape.paint)}
          fillOpacity={shape.paint === "shadow" ? 0.12 : 1}
        />
      ) : (
        <path key={index} d={shape.d} fill={fill(shape.paint)} />
      )
    )}
  </>
);

export const ChildFigure = ({ sex, ageDays, heightCm, targetHeight, className }: Props) => {
  const uid = useId().replace(/:/g, "");
  const muted = heightCm === null || sex === null;
  const figure = buildFigure(sex, ageDays);
  const fill = (paint: FigurePaint) => (paint === "shadow" ? SHADOW_COLOR : `url(#${uid}-${paint})`);
  const gradients = (
    <defs>
      {figureGradients(figureVariant(sex), muted).map((gradient) =>
        gradient.type === "radial" ? (
          <radialGradient key={gradient.id} id={`${uid}-${gradient.id}`} cx="35%" cy="30%" r="80%">
            {gradient.stops.map((stop) => (
              <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </radialGradient>
        ) : (
          <linearGradient key={gradient.id} id={`${uid}-${gradient.id}`} x1="0" y1="0" x2="1" y2="0.3">
            {gradient.stops.map((stop) => (
              <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </linearGradient>
        )
      )}
    </defs>
  );

  if (figure.orientation === "lying") {
    // pediómetro: el bebé acostado con la cabeza contra el tope
    const boardY = 200;
    const startX = 30;
    const usable = WIDTH - startX - 24;
    const maxCm = Math.max(60, Math.ceil(((heightCm ?? 55) * 1.15) / 10) * 10);
    const pxPerCm = usable / maxCm;
    const length = (heightCm ?? maxCm * 0.75) * pxPerCm;
    const ticks: number[] = [];
    for (let cm = 0; cm <= maxCm; cm += 5) ticks.push(cm);
    const label = muted
      ? "Silueta de referencia de un bebé acostado"
      : `Bebé acostado en el pediómetro: mide ${formatNumber(heightCm ?? 0, 1)} cm`;
    return (
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} className={className}>
        {gradients}
        <rect x={startX - 8} y={boardY} width={usable + 16} height={12} rx={2} fill="#f8fafc" stroke="#cbd5e1" />
        <rect x={startX - 8} y={boardY - 70} width={8} height={82} rx={2} fill="#f1f5f9" stroke="#cbd5e1" />
        {ticks.map((cm) => (
          <g key={cm}>
            <line
              x1={startX + cm * pxPerCm}
              x2={startX + cm * pxPerCm}
              y1={boardY + 12}
              y2={boardY + (cm % 10 === 0 ? 3 : 7)}
              stroke={cm % 10 === 0 ? "#94a3b8" : "#cbd5e1"}
            />
            {cm % 10 === 0 && (
              <text x={startX + cm * pxPerCm} y={boardY + 26} textAnchor="middle" fontSize={10} fill="#64748b">
                {cm}
              </text>
            )}
          </g>
        ))}
        <g transform={`translate(${startX} ${boardY}) scale(${length})`}>
          <FigureShapes shapes={figure.shapes} fill={fill} />
        </g>
        {!muted && (
          <g>
            <rect x={startX + length} y={boardY - 58} width={6} height={58} rx={2} fill="#f1f5f9" stroke="#cbd5e1" />
            <text x={startX + length + 3} y={boardY - 66} textAnchor="middle" fontSize={11} fontWeight={600} fill="#0f172a">
              {formatNumber(heightCm ?? 0, 1)} cm
            </text>
          </g>
        )}
        <text x={WIDTH / 2} y={boardY + 50} textAnchor="middle" fontSize={10} fill="#94a3b8">
          Largo acostado
        </text>
      </svg>
    );
  }

  const scale = rulerScale(heightCm, targetHeight);
  const pxPerCm = (FLOOR - TOP) / scale.maxCm;
  const shownHeight = heightCm ?? scale.maxCm * 0.72;
  const figureHeight = shownHeight * pxPerCm;
  const yOf = (cm: number) => FLOOR - cm * pxPerCm;

  const ticks: number[] = [];
  for (let cm = 0; cm <= scale.maxCm; cm += scale.majorStep / 2) ticks.push(cm);

  const label = muted
    ? "Silueta de referencia"
    : `Figura del paciente junto a una regla: mide ${formatNumber(shownHeight, 1)} cm`;

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} className={className}>
      {gradients}
      <line x1={RULER_X - 14} x2={WIDTH - 14} y1={FLOOR} y2={FLOOR} stroke="#e2e8f0" />

      <rect x={RULER_X} y={TOP - 4} width={12} height={FLOOR - TOP + 4} rx={2} fill="#f8fafc" stroke="#cbd5e1" />
      {ticks.map((cm) => {
        const major = cm % scale.majorStep === 0;
        return (
          <g key={cm}>
            <line
              x1={RULER_X + 12}
              x2={RULER_X + (major ? 2 : 6)}
              y1={yOf(cm)}
              y2={yOf(cm)}
              stroke={major ? "#94a3b8" : "#cbd5e1"}
            />
            {major && (
              <text x={RULER_X - 5} y={yOf(cm) + 3.5} textAnchor="end" fontSize={10} fill="#64748b">
                {cm}
              </text>
            )}
          </g>
        );
      })}

      {targetHeight && scale.targetOnRuler && !muted && (
        <g>
          <rect
            x={RULER_X}
            y={yOf(targetHeight.maxCm)}
            width={12}
            height={(targetHeight.maxCm - targetHeight.minCm) * pxPerCm}
            fill={ACCENT}
            fillOpacity={0.22}
          />
          <line x1={RULER_X} x2={WIDTH - 14} y1={yOf(targetHeight.cm)} y2={yOf(targetHeight.cm)} stroke={ACCENT} strokeDasharray="3 4" strokeOpacity={0.6} />
          <text x={WIDTH - 14} y={yOf(targetHeight.cm) - 5} textAnchor="end" fontSize={10} fill={ACCENT}>
            Talla diana {formatNumber(targetHeight.cm, 1)}
          </text>
        </g>
      )}
      {targetHeight && !scale.targetOnRuler && !muted && (
        <text x={RULER_X - 14} y={TOP - 10} fontSize={10} fill={ACCENT}>
          ↑ Talla diana {formatNumber(targetHeight.cm, 1)} cm
        </text>
      )}

      <g transform={`translate(${FIGURE_X} ${FLOOR - figureHeight}) scale(${figureHeight})`}>
        <FigureShapes shapes={figure.shapes} fill={fill} />
      </g>

      {heightCm !== null && (
        <g>
          <line x1={RULER_X + 12} x2={FIGURE_X + 6} y1={yOf(shownHeight)} y2={yOf(shownHeight)} stroke="#0f172a" strokeOpacity={0.45} strokeDasharray="2 3" />
          <rect x={RULER_X + 16} y={yOf(shownHeight) - 17} width={48} height={15} rx={3} fill="#fff" />
          <text x={RULER_X + 18} y={yOf(shownHeight) - 6} fontSize={11} fontWeight={600} fill="#0f172a">
            {formatNumber(shownHeight, 1)} cm
          </text>
        </g>
      )}
    </svg>
  );
};
