import type { GrowthSex, TargetHeight } from "@/types/Pediatric-Growth/PediatricGrowth";

/**
 * Figura del chico, compartida por la pantalla (SVG) y el PDF (react-pdf).
 * Se arma en coordenadas de una unidad de alto (0 = coronilla, 1 = suelo,
 * x centrada en 0) y cada renderer la escala a la talla real.
 */

export type FigurePaint = "skin" | "shirt" | "pants" | "hair" | "shoe" | "shadow";

export type FigureShape =
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number; paint: FigurePaint }
  | { kind: "rect"; x: number; y: number; width: number; height: number; r: number; paint: FigurePaint }
  | { kind: "path"; d: string; paint: FigurePaint };

export type FigureStage = "baby" | "child" | "teen";

export const figureStage = (ageDays: number): FigureStage => {
  if (ageDays < 730) return "baby";
  if (ageDays < 12 * 365.25) return "child";
  return "teen";
};

interface Proportions {
  head: number;
  shoulder: number;
  hip: number;
  torsoEnd: number;
  leg: number;
  arm: number;
  armLength: number;
}

const PROPORTIONS: Record<FigureStage, Proportions> = {
  baby: { head: 0.27, shoulder: 0.3, hip: 0.28, torsoEnd: 0.63, leg: 0.11, arm: 0.085, armLength: 0.27 },
  child: { head: 0.18, shoulder: 0.22, hip: 0.215, torsoEnd: 0.56, leg: 0.083, arm: 0.066, armLength: 0.34 },
  teen: { head: 0.14, shoulder: 0.23, hip: 0.2, torsoEnd: 0.53, leg: 0.072, arm: 0.056, armLength: 0.37 },
};

const n = (value: number) => Math.round(value * 10000) / 10000;

export const buildFigure = (sex: GrowthSex | null, ageDays: number): FigureShape[] => {
  const stage = figureStage(ageDays);
  const p = { ...PROPORTIONS[stage] };
  const girl = sex === "F";
  if (girl && stage === "teen") {
    p.shoulder = 0.2;
    p.hip = 0.19;
  }

  const headRx = p.head * 0.43;
  const headRy = p.head / 2;
  const headCy = headRy;
  const shoulderY = p.head + 0.012;
  const sw = p.shoulder / 2;
  const hw = p.hip / 2;
  const round = Math.min(0.05, sw * 0.45);
  const shapes: FigureShape[] = [];

  shapes.push({ kind: "ellipse", cx: 0, cy: 0.995, rx: sw * 1.35, ry: 0.018, paint: "shadow" });

  // pelo largo por detrás de la cabeza
  if (girl && stage !== "baby") {
    shapes.push({
      kind: "path",
      d: `M ${n(-headRx * 1.08)} ${n(headCy)} Q ${n(-headRx * 1.2)} ${n(shoulderY + p.head * 0.35)} ${n(-headRx * 0.55)} ${n(shoulderY + p.head * 0.42)} L ${n(headRx * 0.55)} ${n(shoulderY + p.head * 0.42)} Q ${n(headRx * 1.2)} ${n(shoulderY + p.head * 0.35)} ${n(headRx * 1.08)} ${n(headCy)} Z`,
      paint: "hair",
    });
  }

  // piernas y zapatos
  const legTop = p.torsoEnd - 0.03;
  const legGap = hw * 0.12;
  for (const side of [-1, 1]) {
    const x = side < 0 ? -legGap - p.leg : legGap;
    shapes.push({ kind: "rect", x: n(x), y: n(legTop), width: n(p.leg), height: n(0.975 - legTop), r: n(p.leg / 2), paint: "pants" });
    shapes.push({
      kind: "ellipse",
      cx: n(x + p.leg / 2 + side * p.leg * 0.18),
      cy: 0.975,
      rx: n(p.leg * 0.72),
      ry: n(stage === "baby" ? 0.028 : 0.02),
      paint: "shoe",
    });
  }

  // cuello
  shapes.push({ kind: "rect", x: n(-p.head * 0.14), y: n(p.head * 0.85), width: n(p.head * 0.28), height: n(shoulderY - p.head * 0.85 + 0.02), r: 0.01, paint: "skin" });

  // torso (remera o vestido)
  const torsoBottom = girl && stage !== "baby" ? p.torsoEnd + 0.07 : p.torsoEnd;
  const bottomHalf = girl && stage !== "baby" ? hw * 1.22 : hw;
  shapes.push({
    kind: "path",
    d: `M ${n(-sw + round)} ${n(shoulderY)} L ${n(sw - round)} ${n(shoulderY)} Q ${n(sw)} ${n(shoulderY)} ${n(sw)} ${n(shoulderY + round)} L ${n(bottomHalf)} ${n(torsoBottom - 0.015)} Q ${n(bottomHalf)} ${n(torsoBottom)} ${n(bottomHalf - 0.015)} ${n(torsoBottom)} L ${n(-bottomHalf + 0.015)} ${n(torsoBottom)} Q ${n(-bottomHalf)} ${n(torsoBottom)} ${n(-bottomHalf)} ${n(torsoBottom - 0.015)} L ${n(-sw)} ${n(shoulderY + round)} Q ${n(-sw)} ${n(shoulderY)} ${n(-sw + round)} ${n(shoulderY)} Z`,
    paint: "shirt",
  });

  // brazos: manga, antebrazo y mano
  for (const side of [-1, 1]) {
    const x = side < 0 ? -sw - p.arm * 0.55 : sw - p.arm * 0.45;
    const top = shoulderY + 0.012;
    const sleeve = p.armLength * (stage === "baby" ? 0.5 : 0.42);
    shapes.push({ kind: "rect", x: n(x + p.arm * 0.08), y: n(top + sleeve - 0.01), width: n(p.arm * 0.84), height: n(p.armLength - sleeve), r: n(p.arm * 0.42), paint: "skin" });
    shapes.push({ kind: "rect", x: n(x), y: n(top), width: n(p.arm), height: n(sleeve), r: n(p.arm / 2), paint: "shirt" });
    shapes.push({ kind: "ellipse", cx: n(x + p.arm / 2), cy: n(top + p.armLength), rx: n(p.arm * 0.5), ry: n(p.arm * 0.58), paint: "skin" });
  }

  // cabeza y pelo
  shapes.push({ kind: "ellipse", cx: 0, cy: n(headCy), rx: n(headRx), ry: n(headRy), paint: "skin" });
  const capDepth = stage === "baby" ? 0.3 : girl ? 0.62 : 0.48;
  shapes.push({
    kind: "path",
    d: `M ${n(-headRx * 1.03)} ${n(headCy - headRy * 0.05)} A ${n(headRx * 1.03)} ${n(headRy * 1.04)} 0 0 1 ${n(headRx * 1.03)} ${n(headCy - headRy * 0.05)} Q ${n(headRx * 0.2)} ${n(headCy - headRy * (1 - capDepth))} ${n(-headRx * 1.03)} ${n(headCy - headRy * 0.05)} Z`,
    paint: "hair",
  });

  return shapes;
};

export interface GradientStop {
  offset: string;
  color: string;
}

export interface FigureGradient {
  id: FigurePaint;
  type: "radial" | "linear";
  stops: GradientStop[];
}

const PALETTE: Record<"color" | "muted", Record<Exclude<FigurePaint, "shadow">, string[]>> = {
  color: {
    skin: ["#fbe3d1", "#f0c4a2", "#d39a74"],
    shirt: ["#3fa7ac", "#187B80", "#0e4f53"],
    pants: ["#7c8aa0", "#4b5a70", "#2e3a4c"],
    hair: ["#7a5a42", "#4a3424", "#2e1f15"],
    shoe: ["#64748b", "#334155", "#1e293b"],
  },
  muted: {
    skin: ["#f1f5f9", "#e2e8f0", "#cbd5e1"],
    shirt: ["#e2e8f0", "#cbd5e1", "#94a3b8"],
    pants: ["#e2e8f0", "#cbd5e1", "#94a3b8"],
    hair: ["#cbd5e1", "#94a3b8", "#64748b"],
    shoe: ["#cbd5e1", "#94a3b8", "#64748b"],
  },
};

/** Luz arriba a la izquierda: da volumen sin parecer un dibujito. */
export const figureGradients = (muted: boolean): FigureGradient[] => {
  const palette = PALETTE[muted ? "muted" : "color"];
  return (Object.keys(palette) as Exclude<FigurePaint, "shadow">[]).map((id) => ({
    id,
    type: id === "skin" || id === "hair" ? "radial" : "linear",
    stops: [
      { offset: "0%", color: palette[id][0] },
      { offset: "55%", color: palette[id][1] },
      { offset: "100%", color: palette[id][2] },
    ],
  }));
};

export const SHADOW_COLOR = "#0f172a";

export interface RulerScale {
  maxCm: number;
  majorStep: number;
  /** La talla diana entra en la regla; si no, se avisa arriba. */
  targetOnRuler: boolean;
}

export const rulerScale = (heightCm: number | null, target: TargetHeight | null): RulerScale => {
  const base = Math.max((heightCm ?? 60) * 1.18, 60);
  const fitsTarget = Boolean(target && heightCm && target.maxCm <= heightCm * 1.6);
  const wanted = fitsTarget && target ? Math.max(base, target.maxCm + 5) : base;
  const majorStep = wanted > 120 ? 20 : 10;
  return {
    maxCm: Math.ceil(wanted / majorStep) * majorStep,
    majorStep,
    targetOnRuler: fitsTarget,
  };
};
