import type { GrowthSex, TargetHeight } from "@/types/Pediatric-Growth/PediatricGrowth";

/**
 * Figura del chico, compartida por la pantalla (SVG) y el PDF (react-pdf).
 *
 * - Parada: coordenadas de una unidad de alto (0 = coronilla, 1 = suelo, x
 *   centrada en 0); el renderer la escala a la talla real.
 * - Acostada (bebé de menos de 9 meses, que se mide en el pediómetro): una
 *   unidad de largo (0 = cabeza, 1 = pies, y = 0 es la tabla, hacia arriba
 *   negativo).
 */

export type FigurePaint = "skin" | "garment" | "pants" | "hair" | "shoe" | "accent" | "shadow";

export type FigureShape =
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number; paint: FigurePaint }
  | { kind: "path"; d: string; paint: FigurePaint };

export type FigureStage = "infant" | "toddler" | "child" | "teen";

export type FigureVariant = "boy" | "girl" | "neutral";

export interface Figure {
  stage: FigureStage;
  orientation: "standing" | "lying";
  shapes: FigureShape[];
}

/** Bebé acostado hasta los 9 meses, bebé parado hasta los 2 años, chico hasta los 10. */
export const figureStage = (ageDays: number): FigureStage => {
  if (ageDays < 274) return "infant";
  if (ageDays < 730) return "toddler";
  if (ageDays < 10 * 365.25) return "child";
  return "teen";
};

export const figureVariant = (sex: GrowthSex | null): FigureVariant =>
  sex === "M" ? "boy" : sex === "F" ? "girl" : "neutral";

const n = (value: number) => Math.round(value * 10000) / 10000;

/** Cápsula (miembro redondeado) entre dos puntos, de ancho `width`. */
const capsule = (x1: number, y1: number, x2: number, y2: number, width: number): string => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const r = width / 2;
  const nx = (-dy / length) * r;
  const ny = (dx / length) * r;
  return [
    `M ${n(x1 + nx)} ${n(y1 + ny)}`,
    `L ${n(x2 + nx)} ${n(y2 + ny)}`,
    `A ${n(r)} ${n(r)} 0 0 0 ${n(x2 - nx)} ${n(y2 - ny)}`,
    `L ${n(x1 - nx)} ${n(y1 - ny)}`,
    `A ${n(r)} ${n(r)} 0 0 0 ${n(x1 + nx)} ${n(y1 + ny)}`,
    "Z",
  ].join(" ");
};

const limb = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  paint: FigurePaint
): FigureShape => ({ kind: "path", d: capsule(x1, y1, x2, y2, width), paint });

/** Tronco redondeado: hombros arriba, cadera abajo. */
const torso = (top: number, bottom: number, shoulder: number, hip: number, paint: FigurePaint): FigureShape => {
  const round = Math.min(0.045, shoulder * 0.5);
  return {
    kind: "path",
    d: `M ${n(-shoulder + round)} ${n(top)} L ${n(shoulder - round)} ${n(top)} Q ${n(shoulder)} ${n(top)} ${n(shoulder)} ${n(top + round)} L ${n(hip)} ${n(bottom - 0.015)} Q ${n(hip)} ${n(bottom)} ${n(hip - 0.015)} ${n(bottom)} L ${n(-hip + 0.015)} ${n(bottom)} Q ${n(-hip)} ${n(bottom)} ${n(-hip)} ${n(bottom - 0.015)} L ${n(-shoulder)} ${n(top + round)} Q ${n(-shoulder)} ${n(top)} ${n(-shoulder + round)} ${n(top)} Z`,
    paint,
  };
};

/** Pelo sobre la cabeza: casquete con la línea del flequillo a `depth` (0–1). */
const hairCap = (cx: number, cy: number, rx: number, ry: number, depth: number): FigureShape => ({
  kind: "path",
  d: `M ${n(cx - rx * 1.04)} ${n(cy - ry * 0.05)} A ${n(rx * 1.04)} ${n(ry * 1.05)} 0 0 1 ${n(cx + rx * 1.04)} ${n(cy - ry * 0.05)} Q ${n(cx + rx * 0.2)} ${n(cy - ry * (1 - depth))} ${n(cx - rx * 1.04)} ${n(cy - ry * 0.05)} Z`,
  paint: "hair",
});

// ---------- bebé acostado (0 a 9 meses) ----------

const infantShapes = (variant: FigureVariant): FigureShape[] => {
  const s: FigureShape[] = [];
  s.push({ kind: "ellipse", cx: 0.5, cy: 0, rx: 0.5, ry: 0.025, paint: "shadow" });
  // piernas: una estirada y otra flexionada, cortitas
  s.push(limb(0.66, -0.085, 0.93, -0.07, 0.095, "skin"));
  s.push(limb(0.66, -0.15, 0.8, -0.25, 0.095, "skin"));
  s.push(limb(0.8, -0.25, 0.93, -0.18, 0.09, "skin"));
  s.push({ kind: "ellipse", cx: 0.965, cy: -0.075, rx: 0.04, ry: 0.032, paint: "skin" });
  s.push({ kind: "ellipse", cx: 0.965, cy: -0.185, rx: 0.04, ry: 0.032, paint: "skin" });
  // body (enterito) con el pañal marcado
  s.push({ kind: "ellipse", cx: 0.47, cy: -0.13, rx: 0.25, ry: 0.13, paint: "garment" });
  s.push({ kind: "ellipse", cx: 0.66, cy: -0.12, rx: 0.07, ry: 0.105, paint: "garment" });
  // bracito
  s.push(limb(0.34, -0.2, 0.45, -0.3, 0.075, "skin"));
  s.push(limb(0.31, -0.19, 0.37, -0.25, 0.085, "garment"));
  s.push({ kind: "ellipse", cx: 0.465, cy: -0.31, rx: 0.04, ry: 0.04, paint: "skin" });
  // cabeza grande
  s.push({ kind: "ellipse", cx: 0.145, cy: -0.145, rx: 0.14, ry: 0.14, paint: "skin" });
  s.push({
    kind: "path",
    d: `M 0.01 -0.13 A 0.14 0.14 0 0 1 0.12 -0.282 Q 0.08 -0.2 0.01 -0.13 Z`,
    paint: "hair",
  });
  if (variant === "girl") {
    s.push({ kind: "ellipse", cx: 0.085, cy: -0.255, rx: 0.03, ry: 0.02, paint: "accent" });
  }
  return s;
};

// ---------- bebé parado (9 meses a 2 años) ----------

const toddlerShapes = (variant: FigureVariant): FigureShape[] => {
  const s: FigureShape[] = [];
  s.push({ kind: "ellipse", cx: 0, cy: 0.995, rx: 0.26, ry: 0.02, paint: "shadow" });
  // piernas cortas y algo arqueadas, descalzo
  for (const side of [-1, 1]) {
    s.push(limb(side * 0.075, 0.68, side * 0.115, 0.83, 0.1, "skin"));
    s.push(limb(side * 0.115, 0.83, side * 0.085, 0.955, 0.092, "skin"));
    s.push({ kind: "ellipse", cx: side * 0.1, cy: 0.97, rx: 0.065, ry: 0.03, paint: "skin" });
  }
  // body redondo con pañal
  s.push({ kind: "ellipse", cx: 0, cy: 0.5, rx: 0.165, ry: 0.205, paint: "garment" });
  s.push({ kind: "ellipse", cx: 0, cy: 0.675, rx: 0.15, ry: 0.075, paint: "garment" });
  // bracitos cortos y abiertos, para el equilibrio
  for (const side of [-1, 1]) {
    s.push(limb(side * 0.17, 0.4, side * 0.25, 0.5, 0.075, "skin"));
    s.push(limb(side * 0.1, 0.35, side * 0.18, 0.43, 0.09, "garment"));
    s.push({ kind: "ellipse", cx: side * 0.262, cy: 0.515, rx: 0.042, ry: 0.042, paint: "skin" });
  }
  // cabeza grande (casi un tercio)
  s.push({ kind: "ellipse", cx: 0, cy: 0.155, rx: 0.15, ry: 0.155, paint: "skin" });
  s.push(hairCap(0, 0.155, 0.15, 0.155, 0.22));
  if (variant === "girl") {
    s.push({ kind: "ellipse", cx: 0, cy: -0.005, rx: 0.035, ry: 0.03, paint: "hair" });
    s.push({ kind: "ellipse", cx: 0.07, cy: 0.035, rx: 0.032, ry: 0.02, paint: "accent" });
  }
  return s;
};

// ---------- chico (2 a 10) y adolescente (10 a 19) ----------

interface Proportions {
  head: number;
  shoulder: number;
  hip: number;
  torsoEnd: number;
  leg: number;
  arm: number;
  armLength: number;
}

const STANDING: Record<"child" | "teen", Record<"boy" | "girl", Proportions>> = {
  child: {
    boy: { head: 0.19, shoulder: 0.105, hip: 0.095, torsoEnd: 0.55, leg: 0.08, arm: 0.062, armLength: 0.33 },
    girl: { head: 0.19, shoulder: 0.1, hip: 0.095, torsoEnd: 0.55, leg: 0.074, arm: 0.058, armLength: 0.33 },
  },
  teen: {
    boy: { head: 0.135, shoulder: 0.12, hip: 0.09, torsoEnd: 0.52, leg: 0.07, arm: 0.054, armLength: 0.37 },
    girl: { head: 0.135, shoulder: 0.1, hip: 0.1, torsoEnd: 0.52, leg: 0.066, arm: 0.048, armLength: 0.36 },
  },
};

const standingShapes = (stage: "child" | "teen", variant: FigureVariant): FigureShape[] => {
  const girl = variant === "girl";
  const p = STANDING[stage][girl ? "girl" : "boy"];
  const headRx = p.head * 0.42;
  const headRy = p.head / 2;
  const headCy = headRy;
  const shoulderY = p.head + 0.012;
  const s: FigureShape[] = [];

  s.push({ kind: "ellipse", cx: 0, cy: 0.995, rx: p.shoulder * 2.6, ry: 0.018, paint: "shadow" });

  // pelo largo por detrás (adolescente mujer)
  if (girl && stage === "teen") {
    s.push({
      kind: "path",
      d: `M ${n(-headRx * 1.08)} ${n(headCy)} Q ${n(-headRx * 1.25)} ${n(shoulderY + p.head * 0.55)} ${n(-headRx * 0.7)} ${n(shoulderY + p.head * 0.7)} L ${n(headRx * 0.7)} ${n(shoulderY + p.head * 0.7)} Q ${n(headRx * 1.25)} ${n(shoulderY + p.head * 0.55)} ${n(headRx * 1.08)} ${n(headCy)} Z`,
      paint: "hair",
    });
  }

  // piernas y zapatos
  const legTop = p.torsoEnd - 0.03;
  for (const side of [-1, 1]) {
    const x = side * (p.hip * 0.5);
    s.push(limb(x, legTop, x, 0.965, p.leg, girl && stage === "child" ? "skin" : "pants"));
    s.push({ kind: "ellipse", cx: n(x + side * p.leg * 0.15), cy: 0.972, rx: n(p.leg * 0.72), ry: 0.022, paint: "shoe" });
  }

  // cuello y tronco (remera; vestido en la nena chica)
  s.push(limb(0, p.head * 0.85, 0, shoulderY + 0.02, p.head * 0.26, "skin"));
  if (girl && stage === "child") {
    s.push(torso(shoulderY, p.torsoEnd + 0.1, p.shoulder, p.hip * 1.55, "garment"));
  } else {
    s.push(torso(shoulderY, p.torsoEnd, p.shoulder, p.hip * (girl ? 1.05 : 1), "garment"));
  }

  // brazos: manga corta, antebrazo y mano
  for (const side of [-1, 1]) {
    const x = side * (p.shoulder - p.arm * 0.1);
    const top = shoulderY + p.arm * 0.5;
    const elbow = top + p.armLength * 0.4;
    const elbowX = x + side * p.arm * 0.4;
    const handY = top + p.armLength;
    const handX = elbowX + side * 0.006;
    s.push(limb(elbowX, elbow - 0.02, handX, handY, p.arm * 0.78, "skin"));
    s.push(limb(x, top, elbowX, elbow - (stage === "teen" ? 0.08 : 0.04), p.arm, "garment"));
    s.push({ kind: "ellipse", cx: n(handX), cy: n(handY + 0.008), rx: n(p.arm * 0.5), ry: n(p.arm * 0.58), paint: "skin" });
  }

  // cabeza y pelo
  if (girl && stage === "child") {
    // colitas a los costados
    for (const side of [-1, 1]) {
      s.push({ kind: "ellipse", cx: n(side * headRx * 1.15), cy: n(headCy + headRy * 0.15), rx: n(headRx * 0.32), ry: n(headRy * 0.55), paint: "hair" });
      s.push({ kind: "ellipse", cx: n(side * headRx * 1.0), cy: n(headCy - headRy * 0.32), rx: n(headRx * 0.14), ry: n(headRy * 0.1), paint: "accent" });
    }
  }
  s.push({ kind: "ellipse", cx: 0, cy: n(headCy), rx: n(headRx), ry: n(headRy), paint: "skin" });
  s.push(hairCap(0, headCy, headRx, headRy, girl ? 0.62 : stage === "teen" ? 0.5 : 0.45));
  if (girl && stage === "teen") {
    // mechones que caen a los costados de la cara
    for (const side of [-1, 1]) {
      s.push(limb(side * headRx * 0.95, headCy - headRy * 0.2, side * headRx * 1.0, headCy + headRy * 0.75, headRx * 0.28, "hair"));
    }
  }
  return s;
};

export const buildFigure = (sex: GrowthSex | null, ageDays: number): Figure => {
  const stage = figureStage(ageDays);
  const variant = figureVariant(sex);
  if (stage === "infant") return { stage, orientation: "lying", shapes: infantShapes(variant) };
  if (stage === "toddler") return { stage, orientation: "standing", shapes: toddlerShapes(variant) };
  return { stage, orientation: "standing", shapes: standingShapes(stage, variant) };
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

type Palette = Record<Exclude<FigurePaint, "shadow">, string[]>;

const BASE = {
  skin: ["#fbe3d1", "#f0c4a2", "#d39a74"],
  pants: ["#7c8aa0", "#4b5a70", "#2e3a4c"],
  hair: ["#7a5a42", "#4a3424", "#2e1f15"],
  shoe: ["#64748b", "#334155", "#1e293b"],
};

const PALETTES: Record<FigureVariant | "muted", Palette> = {
  boy: { ...BASE, garment: ["#3fa7ac", "#187B80", "#0e4f53"], accent: ["#3fa7ac", "#187B80", "#0e4f53"] },
  // ropa en un tono ciruela apagado: distinta, sin rosa chicle
  girl: { ...BASE, garment: ["#c48a9c", "#9c5b70", "#6e3a4b"], accent: ["#3fa7ac", "#187B80", "#0e4f53"] },
  neutral: {
    skin: ["#f1f5f9", "#e2e8f0", "#cbd5e1"],
    garment: ["#e2e8f0", "#cbd5e1", "#94a3b8"],
    pants: ["#e2e8f0", "#cbd5e1", "#94a3b8"],
    hair: ["#cbd5e1", "#94a3b8", "#64748b"],
    shoe: ["#cbd5e1", "#94a3b8", "#64748b"],
    accent: ["#cbd5e1", "#94a3b8", "#64748b"],
  },
  muted: {
    skin: ["#f1f5f9", "#e2e8f0", "#cbd5e1"],
    garment: ["#e2e8f0", "#cbd5e1", "#94a3b8"],
    pants: ["#e2e8f0", "#cbd5e1", "#94a3b8"],
    hair: ["#cbd5e1", "#94a3b8", "#64748b"],
    shoe: ["#cbd5e1", "#94a3b8", "#64748b"],
    accent: ["#cbd5e1", "#94a3b8", "#64748b"],
  },
};

/** Luz arriba a la izquierda: da volumen sin parecer un dibujito. */
export const figureGradients = (variant: FigureVariant, muted: boolean): FigureGradient[] => {
  const palette = PALETTES[muted ? "muted" : variant];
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
