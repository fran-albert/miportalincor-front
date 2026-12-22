import type {
  GrowthIndicator,
  GrowthIndicatorResult,
  GrowthMeasurement,
  GrowthReference,
  GrowthSex,
  HeightMode,
} from "@/types/Pediatric-Growth/PediatricGrowth";

export type ValueMode = "percentile" | "z";

const DAY_MS = 24 * 60 * 60 * 1000;
export const DAYS_PER_YEAR = 365.25;
export const DAYS_PER_MONTH = DAYS_PER_YEAR / 12;
/** Hasta acá la talla se mide acostado y la edad se dice en meses. */
export const TWO_YEARS_DAYS = 730;
const PRETERM_WEEKS = 37;
export const PEDIATRIC_MAX_YEARS = 19;

const pad = (value: number) => String(value).padStart(2, "0");

/** Fecha local del navegador en AAAA-MM-DD (no UTC: a la noche sería mañana). */
export const toIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Acepta "2025-12-07", "2025-12-07T03:00:00Z" o un Date; devuelve AAAA-MM-DD. */
export const normalizeIsoDate = (value: unknown): string | null => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return toIsoDate(value);
  }
  if (typeof value === "string") {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  }
  return null;
};

const toUtc = (iso: string): number => {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
};

export const daysBetween = (fromIso: string, toIso: string): number =>
  Math.round((toUtc(toIso) - toUtc(fromIso)) / DAY_MS);

export const addDays = (iso: string, days: number): string => {
  const date = new Date(toUtc(iso) + days * DAY_MS);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

interface CalendarAge {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

/** Edad de calendario, como la cuenta el pediatra (no días / 30). */
export const calendarAge = (birthIso: string, dateIso: string): CalendarAge => {
  const [by, bm, bd] = birthIso.split("-").map(Number);
  const [dy, dm] = dateIso.split("-").map(Number);
  // cumple-mes: el mismo día del mes, o el último si ese mes es más corto
  const monthAnchor = (monthsAfterBirth: number): string => {
    const lastDay = new Date(Date.UTC(by, bm - 1 + monthsAfterBirth + 1, 0)).getUTCDate();
    const anchor = new Date(Date.UTC(by, bm - 1 + monthsAfterBirth, Math.min(bd, lastDay)));
    return `${anchor.getUTCFullYear()}-${pad(anchor.getUTCMonth() + 1)}-${pad(anchor.getUTCDate())}`;
  };
  let totalMonths = (dy - by) * 12 + (dm - bm);
  if (monthAnchor(totalMonths) > dateIso) totalMonths -= 1;
  const days = daysBetween(monthAnchor(Math.max(totalMonths, 0)), dateIso);
  return {
    years: Math.floor(Math.max(totalMonths, 0) / 12),
    months: Math.max(totalMonths, 0) % 12,
    days,
    totalDays: daysBetween(birthIso, dateIso),
  };
};

/**
 * «10 días», «2 m 18 d», «12 m 7 d», «3 a 4 m», «7 a».
 * Días hasta el mes, meses y días hasta los 2 años, años y meses después.
 */
export const formatPediatricAge = (birthIso: string, dateIso: string): string => {
  const age = calendarAge(birthIso, dateIso);
  if (age.totalDays < 0) return "—";
  const totalMonths = age.years * 12 + age.months;
  if (totalMonths === 0) {
    return age.days === 1 ? "1 día" : `${age.days} días`;
  }
  if (totalMonths < 24) {
    return age.days === 0 ? `${totalMonths} m` : `${totalMonths} m ${age.days} d`;
  }
  return age.months === 0 ? `${age.years} a` : `${age.years} a ${age.months} m`;
};

/** Edad corregida: se cuenta desde la fecha en que habría cumplido 40 semanas. */
export const correctedBirthDate = (birthIso: string, gestationalAgeWeeks: number): string =>
  addDays(birthIso, Math.round((40 - gestationalAgeWeeks) * 7));

export const isPreterm = (gestationalAgeWeeks: number | null | undefined): boolean =>
  typeof gestationalAgeWeeks === "number" && gestationalAgeWeeks < PRETERM_WEEKS;

/** Edad corregida en texto, o null si no corresponde (a término o ya con 2 años). */
export const formatCorrectedAge = (
  birthIso: string,
  dateIso: string,
  gestationalAgeWeeks: number | null | undefined
): string | null => {
  if (!isPreterm(gestationalAgeWeeks) || typeof gestationalAgeWeeks !== "number") {
    return null;
  }
  if (daysBetween(birthIso, dateIso) >= TWO_YEARS_DAYS) return null;
  const corrected = correctedBirthDate(birthIso, gestationalAgeWeeks);
  if (daysBetween(corrected, dateIso) < 0) return "antes de término";
  return formatPediatricAge(corrected, dateIso);
};

/** «4 m (corregida 2 m 2 d)» cuando la API mandó edad corregida. */
export const formatMeasurementAge = (
  birthIso: string,
  measurement: Pick<GrowthMeasurement, "date" | "ageDays" | "correctedAgeDays">
): string => {
  const age = formatPediatricAge(birthIso, measurement.date);
  const { ageDays, correctedAgeDays } = measurement;
  if (correctedAgeDays === null || correctedAgeDays === ageDays) return age;
  if (correctedAgeDays < 0) return `${age} (antes de término)`;
  const correctedBirth = addDays(measurement.date, -correctedAgeDays);
  return `${age} (corregida ${formatPediatricAge(correctedBirth, measurement.date)})`;
};

export const isPediatricPatient = (
  birthDate: unknown,
  today: string = toIsoDate(new Date())
): boolean => {
  const birth = normalizeIsoDate(birthDate);
  if (!birth) return false;
  return calendarAge(birth, today).years < PEDIATRIC_MAX_YEARS;
};

export const defaultHeightMode = (birthIso: string, dateIso: string): HeightMode =>
  daysBetween(birthIso, dateIso) < TWO_YEARS_DAYS ? "LYING" : "STANDING";

/** El portal guarda el sexo como texto libre: «Masculino», «Femenino», «M»… */
export const genderToSex = (gender: string | null | undefined): GrowthSex | null => {
  const value = (gender ?? "").trim().toLowerCase();
  if (!value) return null;
  if (["m", "masculino", "hombre", "varon", "varón", "male"].includes(value)) return "M";
  if (["f", "femenino", "mujer", "female"].includes(value)) return "F";
  return null;
};

export const sexLabel = (sex: GrowthSex | null): string =>
  sex === "M" ? "Varón" : sex === "F" ? "Mujer" : "Sexo sin cargar";

export const referenceLabel = (reference: GrowthReference): string =>
  reference === "WHO" ? "OMS" : "SAP";

// ---------- números ----------

/** «6,15», «6.15» o «6150» con coma o punto. Vacío → null, basura → NaN. */
export const parseDecimal = (text: string): number | null => {
  const clean = text.trim().replace(/\s/g, "").replace(",", ".");
  if (!clean) return null;
  if (!/^\d+(\.\d+)?$/.test(clean)) return Number.NaN;
  return Number(clean);
};

export const formatNumber = (value: number, maxDecimals = 2): string =>
  value.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });

export const formatKg = (value: number | null): string =>
  value === null ? "—" : `${formatNumber(value, 3)} kg`;

export const formatCm = (value: number | null): string =>
  value === null ? "—" : `${formatNumber(value, 1)} cm`;

export const formatBmi = (value: number | null): string =>
  value === null ? "—" : formatNumber(value, 1);

/** Fuera de P3–P97 se marca en naranja; lo normal va en gris, sin colores. */
export const isOutOfRange = (result: GrowthIndicatorResult | undefined): boolean =>
  Boolean(result && (result.percentile < 3 || result.percentile > 97));

export const formatPercentile = (percentile: number): string => {
  if (percentile < 1) return "<P1";
  if (percentile > 99) return ">P99";
  return `P${Math.round(percentile)}`;
};

export const formatZ = (z: number): string => {
  const rounded = Math.round(z * 10) / 10;
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return `z ${sign}${formatNumber(Math.abs(rounded), 1)}`;
};

export const formatIndicator = (
  result: GrowthIndicatorResult | undefined,
  mode: ValueMode
): string | null => {
  if (!result) return null;
  return mode === "z" ? formatZ(result.z) : formatPercentile(result.percentile);
};

// ---------- carga ----------

export interface MeasurementDraft {
  date: string;
  weight: string;
  height: string;
  heightMode: HeightMode;
  headCircumference: string;
  heartRate: string;
  systolic: string;
  diastolic: string;
  note: string;
}

export interface ParsedMeasurement {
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

interface FieldRule {
  key: keyof MeasurementDraft;
  label: string;
  min: number;
  max: number;
  unit: string;
  integer?: boolean;
}

const RULES: FieldRule[] = [
  { key: "weight", label: "El peso", min: 0.3, max: 150, unit: "kg" },
  { key: "height", label: "La talla", min: 25, max: 220, unit: "cm" },
  { key: "headCircumference", label: "El perímetro cefálico", min: 20, max: 70, unit: "cm" },
  { key: "heartRate", label: "La frecuencia cardíaca", min: 30, max: 260, unit: "lpm", integer: true },
  { key: "systolic", label: "La presión máxima", min: 40, max: 250, unit: "mmHg", integer: true },
  { key: "diastolic", label: "La presión mínima", min: 20, max: 160, unit: "mmHg", integer: true },
];

export const NOTE_MAX_LENGTH = 300;

export const EVOLUTION_TEXT_MAX_LENGTH = 5000;

/** Desde los 3 años la presión se toma en el control: el campo va a la vista. */
export const showsBloodPressure = (birthIso: string, dateIso: string): boolean =>
  Boolean(dateIso) && dateIso >= birthIso && calendarAge(birthIso, dateIso).years >= 3;

const GRAMS_FROM = 1000;

/**
 * El peso en kg. Un entero de 4 cifras o más está en gramos: «8240» → 8,24.
 * Con 3 cifras no: «615» puede ser 6,15 sin la coma, y se rechaza.
 */
export const parseWeightKg = (text: string): number | null => {
  const value = parseDecimal(text);
  if (value === null || !Number.isInteger(value) || value < GRAMS_FROM) return value;
  return value / 1000;
};

const parseField = (key: keyof MeasurementDraft, text: string): number | null =>
  key === "weight" ? parseWeightKg(text) : parseDecimal(text);

/** Un valor para el percentil al tipear: solo si es un número plausible. */
export const plausibleValue = (
  key: "weight" | "height" | "headCircumference",
  text: string
): number | undefined => {
  const rule = RULES.find((item) => item.key === key);
  const value = parseField(key, text);
  if (!rule || value === null || Number.isNaN(value)) return undefined;
  return value >= rule.min && value <= rule.max ? value : undefined;
};

export type DraftValidation =
  | { ok: true; value: ParsedMeasurement }
  | { ok: false; error: string };

export const validateDraft = (
  draft: MeasurementDraft,
  birthIso: string,
  today: string = toIsoDate(new Date())
): DraftValidation => {
  if (!draft.date) return { ok: false, error: "Falta la fecha." };
  if (draft.date > today) return { ok: false, error: "La fecha no puede ser futura." };
  if (draft.date < birthIso) {
    return { ok: false, error: "La fecha es anterior al nacimiento." };
  }

  const numbers: Partial<Record<keyof MeasurementDraft, number>> = {};
  for (const rule of RULES) {
    const value = parseField(rule.key, String(draft[rule.key]));
    if (value === null) continue;
    if (Number.isNaN(value) || (rule.integer && !Number.isInteger(value))) {
      return { ok: false, error: `${rule.label} no es un número válido.` };
    }
    if (value < rule.min || value > rule.max) {
      return {
        ok: false,
        error: `${rule.label} tiene que estar entre ${formatNumber(rule.min)} y ${formatNumber(rule.max)} ${rule.unit}.`,
      };
    }
    numbers[rule.key] = value;
  }

  if (
    numbers.weight === undefined &&
    numbers.height === undefined &&
    numbers.headCircumference === undefined
  ) {
    return { ok: false, error: "Cargá al menos el peso, la talla o el perímetro cefálico." };
  }
  if ((numbers.systolic === undefined) !== (numbers.diastolic === undefined)) {
    return { ok: false, error: "Para la presión cargá la máxima y la mínima." };
  }
  if (
    numbers.systolic !== undefined &&
    numbers.diastolic !== undefined &&
    numbers.systolic <= numbers.diastolic
  ) {
    return { ok: false, error: "La presión máxima tiene que ser mayor que la mínima." };
  }
  const note = draft.note.trim();
  if (note.length > NOTE_MAX_LENGTH) {
    return { ok: false, error: `La nota no puede pasar de ${NOTE_MAX_LENGTH} caracteres.` };
  }

  return {
    ok: true,
    value: {
      date: draft.date,
      weightKg: numbers.weight,
      heightCm: numbers.height,
      heightMode: numbers.height !== undefined ? draft.heightMode : undefined,
      headCircumferenceCm: numbers.headCircumference,
      heartRate: numbers.heartRate,
      systolic: numbers.systolic,
      diastolic: numbers.diastolic,
      note: note || undefined,
    },
  };
};

/** IMC con los valores tipeados; null si falta peso o talla. */
export const draftBmi = (draft: MeasurementDraft): number | null => {
  const weight = plausibleValue("weight", draft.weight);
  const height = plausibleValue("height", draft.height);
  if (weight === undefined || height === undefined) return null;
  return weight / (height / 100) ** 2;
};

const toText = (value: number | null): string =>
  value === null ? "" : String(value).replace(".", ",");

export const draftFromMeasurement = (measurement: GrowthMeasurement): MeasurementDraft => ({
  date: measurement.date.slice(0, 10),
  weight: toText(measurement.weightKg),
  height: toText(measurement.heightCm),
  heightMode: measurement.heightMode ?? "LYING",
  headCircumference: toText(measurement.headCircumferenceCm),
  heartRate: toText(measurement.heartRate),
  systolic: toText(measurement.systolic),
  diastolic: toText(measurement.diastolic),
  note: measurement.note ?? "",
});

// ---------- curvas ----------

export type AgeRange = "0-2" | "0-5" | "5-19" | "0-19";

export const AGE_RANGES: { value: AgeRange; label: string; from: number; to: number }[] = [
  { value: "0-2", label: "0 a 2 años", from: 0, to: 2 },
  { value: "0-5", label: "0 a 5 años", from: 0, to: 5 },
  { value: "5-19", label: "5 a 19 años", from: 5, to: 19 },
  { value: "0-19", label: "0 a 19 años", from: 0, to: 19 },
];

export const defaultAgeRange = (ageDays: number): AgeRange => {
  if (ageDays < TWO_YEARS_DAYS) return "0-2";
  if (ageDays < 5 * DAYS_PER_YEAR) return "0-5";
  return "5-19";
};

export const ageRangeDays = (range: AgeRange): { from: number; to: number } => {
  const found = AGE_RANGES.find((item) => item.value === range) ?? AGE_RANGES[0];
  return {
    from: Math.round(found.from * DAYS_PER_YEAR),
    to: Math.round(found.to * DAYS_PER_YEAR),
  };
};

/** Peso para la talla: acostado (45–110 cm) hasta los 2 años, parado (65–120) después. */
export const lengthRangeCm = (ageDays: number): { from: number; to: number } =>
  ageDays < TWO_YEARS_DAYS ? { from: 45, to: 110 } : { from: 65, to: 120 };

/** Marcas del eje X: meses hasta los 2 años, años después. */
export const ageTicks = (fromDays: number, toDays: number): number[] => {
  const spanYears = (toDays - fromDays) / DAYS_PER_YEAR;
  const ticks: number[] = [];
  if (spanYears <= 2.01) {
    for (let month = 0; month <= 24; month += 2) {
      const days = Math.round(month * DAYS_PER_MONTH);
      if (days >= fromDays && days <= toDays) ticks.push(days);
    }
    return ticks;
  }
  if (spanYears <= 5.01) {
    for (let month = 0; month <= 60; month += 6) {
      const days = Math.round(month * DAYS_PER_MONTH);
      if (days >= fromDays && days <= toDays) ticks.push(days);
    }
    return ticks;
  }
  const stepYears = spanYears > 15 ? 2 : 1;
  const firstYear = Math.ceil(fromDays / DAYS_PER_YEAR);
  for (let year = firstYear; year * DAYS_PER_YEAR <= toDays + 1; year += 1) {
    if ((year - firstYear) % stepYears === 0 || year === 19) {
      ticks.push(Math.round(year * DAYS_PER_YEAR));
    }
  }
  return ticks;
};

export const formatAgeTick = (days: number): string => {
  if (days < TWO_YEARS_DAYS - 5) {
    return `${Math.round(days / DAYS_PER_MONTH)} m`;
  }
  const years = days / DAYS_PER_YEAR;
  const rounded = Math.round(years * 2) / 2;
  return Number.isInteger(rounded) ? `${rounded} a` : `${formatNumber(rounded, 1)} a`;
};

export const INDICATORS: { value: GrowthIndicator; tab: string; title: string; unit: string }[] = [
  { value: "WFA", tab: "Peso", title: "Peso para la edad", unit: "kg" },
  { value: "LHFA", tab: "Talla", title: "Talla para la edad", unit: "cm" },
  { value: "HCFA", tab: "Cabeza", title: "Perímetro cefálico para la edad", unit: "cm" },
  { value: "BMIFA", tab: "IMC", title: "IMC para la edad", unit: "kg/m²" },
  { value: "WFLH", tab: "Peso para la talla", title: "Peso para la talla", unit: "kg" },
];

export interface PatientPoint {
  id: string;
  x: number;
  y: number;
  date: string;
  ageLabel: string;
  valueLabel: string;
  result: GrowthIndicatorResult | undefined;
}

/** Los controles del chico como puntos de la curva elegida, del más viejo al más nuevo. */
export const patientPoints = (
  measurements: GrowthMeasurement[],
  indicator: GrowthIndicator,
  birthIso: string
): PatientPoint[] => {
  const points: PatientPoint[] = [];
  for (const measurement of measurements) {
    const ageX = measurement.correctedAgeDays ?? measurement.ageDays;
    const base = {
      id: measurement.id,
      date: measurement.date.slice(0, 10),
      ageLabel: formatMeasurementAge(birthIso, measurement),
      result: measurement.indicators[indicator],
    };
    if (indicator === "WFA" && measurement.weightKg !== null) {
      points.push({ ...base, x: ageX, y: measurement.weightKg, valueLabel: formatKg(measurement.weightKg) });
    } else if (indicator === "LHFA" && measurement.heightCm !== null) {
      points.push({ ...base, x: ageX, y: measurement.heightCm, valueLabel: formatCm(measurement.heightCm) });
    } else if (indicator === "HCFA" && measurement.headCircumferenceCm !== null) {
      points.push({
        ...base,
        x: ageX,
        y: measurement.headCircumferenceCm,
        valueLabel: formatCm(measurement.headCircumferenceCm),
      });
    } else if (indicator === "BMIFA" && measurement.bmi !== null) {
      points.push({ ...base, x: ageX, y: measurement.bmi, valueLabel: `IMC ${formatBmi(measurement.bmi)}` });
    } else if (
      indicator === "WFLH" &&
      measurement.weightKg !== null &&
      measurement.heightCm !== null
    ) {
      points.push({
        ...base,
        x: measurement.heightCm,
        y: measurement.weightKg,
        valueLabel: `${formatKg(measurement.weightKg)} con ${formatCm(measurement.heightCm)}`,
      });
    }
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
};

export const formatDate = (isoDate: string): string => {
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : isoDate;
};

interface ApiErrorShape {
  response?: { data?: { message?: string | string[] } };
}

export const apiErrorMessage = (error: unknown, fallback: string): string => {
  const message = (error as ApiErrorShape | null)?.response?.data?.message;
  if (Array.isArray(message)) return message.join(" ");
  return message || fallback;
};

// ---------- palabras simples y evolución ----------

/** Lo que entiende cualquiera: fuera de P3–P97 se avisa, lo demás está bien. */
export const percentileWords = (result: GrowthIndicatorResult | undefined): string | null => {
  if (!result) return null;
  if (result.percentile < 3) return "por debajo de lo esperado";
  if (result.percentile > 97) return "por encima de lo esperado";
  return "dentro de lo esperado";
};

/** Igual que la API (`age-label.ts`): «10 d», «2 m 17 d», «3 a 2 m». */
export const formatApiAge = (birthIso: string, dateIso: string): string => {
  const age = calendarAge(birthIso, dateIso);
  const totalMonths = age.years * 12 + age.months;
  if (totalMonths < 1) return `${age.days} d`;
  if (totalMonths < 24) return age.days > 0 ? `${totalMonths} m ${age.days} d` : `${totalMonths} m`;
  return age.months > 0 ? `${age.years} a ${age.months} m` : `${age.years} a`;
};

export const formatApiAgeFromDays = (ageDays: number): string => {
  const totalMonths = Math.floor(ageDays / DAYS_PER_MONTH);
  const days = Math.round(ageDays - totalMonths * DAYS_PER_MONTH);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (totalMonths < 1) return `${days} d`;
  if (totalMonths < 24) return days > 0 ? `${totalMonths} m ${days} d` : `${totalMonths} m`;
  return months > 0 ? `${years} a ${months} m` : `${years} a`;
};

const apiNumber = (value: number, maxDecimals: number): string =>
  value
    .toFixed(maxDecimals)
    .replace(/\.?0+$/, "")
    .replace(".", ",");

const apiPercentile = (result: GrowthIndicatorResult | undefined): string => {
  if (!result) return "";
  if (result.percentile < 1) return " (P<1)";
  if (result.percentile > 99) return " (P>99)";
  return ` (P${Math.round(result.percentile)})`;
};

export interface EvolutionLineInput {
  birthIso: string;
  date: string;
  correctedAgeDays: number | null;
  weightKg: number | null;
  heightCm: number | null;
  headCircumferenceCm: number | null;
  bmi: number | null;
  heartRate: number | null;
  systolic: number | null;
  diastolic: number | null;
  indicators: Partial<Record<GrowthIndicator, GrowthIndicatorResult>>;
}

/**
 * La misma línea que escribe la API en la evolución «Control de crecimiento»
 * (`domain/evolution-line.ts`): si cambia allá, cambia acá.
 */
export const buildEvolutionLine = (input: EvolutionLineInput): string => {
  const age = formatApiAge(input.birthIso, input.date);
  const ageText =
    input.correctedAgeDays !== null
      ? `${age}, corregida ${formatApiAgeFromDays(input.correctedAgeDays)}`
      : age;
  const parts: string[] = [];
  if (input.weightKg !== null) {
    parts.push(`Peso ${apiNumber(input.weightKg, 3)} kg${apiPercentile(input.indicators.WFA)}`);
  }
  if (input.heightCm !== null) {
    parts.push(`Talla ${apiNumber(input.heightCm, 1)} cm${apiPercentile(input.indicators.LHFA)}`);
  }
  if (input.headCircumferenceCm !== null) {
    parts.push(`PC ${apiNumber(input.headCircumferenceCm, 1)} cm${apiPercentile(input.indicators.HCFA)}`);
  }
  if (input.bmi !== null && daysBetween(input.birthIso, input.date) >= TWO_YEARS_DAYS) {
    parts.push(`IMC ${apiNumber(input.bmi, 1)}${apiPercentile(input.indicators.BMIFA)}`);
  }
  if (input.heartRate !== null) parts.push(`FC ${input.heartRate}`);
  if (input.systolic !== null && input.diastolic !== null) {
    parts.push(`TA ${input.systolic}/${input.diastolic}`);
  }
  return `Control (${ageText}): ${parts.join(" · ")}`;
};
