export type GrowthReference = "WHO" | "SAP";

/** Peso/edad, talla/edad, PC/edad, IMC/edad y peso/talla. */
export type GrowthIndicator = "WFA" | "LHFA" | "HCFA" | "BMIFA" | "WFLH";

export type GrowthSex = "M" | "F";

export type HeightMode = "LYING" | "STANDING";

export interface GrowthIndicatorResult {
  z: number;
  percentile: number;
  /** Referencia con la que se calculó (la SAP usa la OMS en PC, IMC y peso/talla). */
  source: GrowthReference;
}

export type GrowthIndicators = Partial<Record<GrowthIndicator, GrowthIndicatorResult>>;

export interface GrowthPatient {
  userId: string;
  birthDate: string;
  sex: GrowthSex | null;
}

export interface GrowthProfile {
  fatherHeightCm: number | null;
  motherHeightCm: number | null;
  gestationalAgeWeeks: number | null;
  birthWeightKg: number | null;
}

export interface TargetHeight {
  cm: number;
  minCm: number;
  maxCm: number;
}

export interface GrowthMeasurement {
  id: string;
  date: string;
  ageDays: number;
  correctedAgeDays: number | null;
  weightKg: number | null;
  heightCm: number | null;
  heightMode: HeightMode | null;
  headCircumferenceCm: number | null;
  bmi: number | null;
  heartRate: number | null;
  systolic: number | null;
  diastolic: number | null;
  note: string | null;
  authorUserId: string;
  authorName: string | null;
  indicators: GrowthIndicators;
}

export interface PatientGrowth {
  patient: GrowthPatient;
  profile: GrowthProfile | null;
  targetHeight: TargetHeight | null;
  reference: GrowthReference;
  /** Del más nuevo al más viejo. */
  measurements: GrowthMeasurement[];
}

export interface GrowthCalculationRequest {
  userId: string;
  date: string;
  weightKg?: number;
  heightCm?: number;
  heightMode?: HeightMode;
  headCircumferenceCm?: number;
  reference?: GrowthReference;
}

export interface GrowthCalculation {
  ageDays: number;
  correctedAgeDays: number | null;
  bmi: number | null;
  indicators: GrowthIndicators;
}

export interface GrowthMeasurementInput {
  date: string;
  weightKg?: number;
  heightCm?: number;
  heightMode?: HeightMode;
  headCircumferenceCm?: number;
  heartRate?: number;
  systolic?: number;
  diastolic?: number;
  note?: string;
}

export interface CreateGrowthMeasurementDto extends GrowthMeasurementInput {
  userId: string;
  addToEvolution?: boolean;
  /** Lo que el médico escribe además de las medidas: va en la misma evolución. */
  evolutionText?: string;
}

export interface CreatedGrowthMeasurement extends GrowthMeasurement {
  evolutionAdded: boolean;
}

export interface UpdateGrowthProfileDto {
  fatherHeightCm?: number;
  motherHeightCm?: number;
  gestationalAgeWeeks?: number;
  birthWeightKg?: number;
}

export interface GrowthReferencePoint {
  x: number;
  y: number;
}

export interface GrowthReferenceLine {
  percentile: number;
  points: GrowthReferencePoint[];
}

export interface GrowthReferenceCurves {
  reference: GrowthReference;
  indicator: GrowthIndicator;
  sex: GrowthSex;
  xUnit: "days" | "cm";
  source: GrowthReference;
  lines: GrowthReferenceLine[];
}

export interface GrowthReferenceQuery {
  reference: GrowthReference;
  indicator: GrowthIndicator;
  sex: GrowthSex;
  from: number;
  to: number;
  /** Solo peso/talla: acostado (OMS hasta 2 años) o parado. */
  heightMode?: HeightMode;
}
