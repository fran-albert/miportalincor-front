import type {
  BloodPressureControl,
  BloodPressurePeriod,
  BloodPressureSummary,
} from "@/types/BloodPressure/BloodPressure";

const pad = (value: number) => String(value).padStart(2, "0");

/** Fecha local del navegador en AAAA-MM-DD (no UTC: a la noche sería mañana). */
export const toIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const toTime = (date: Date): string =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** Los últimos tres meses, que es lo máximo que dura un seguimiento. */
export const defaultPeriod = (today: Date = new Date()): BloodPressurePeriod => {
  const from = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate());
  return { from: toIsoDate(from), to: toIsoDate(today) };
};

/** AAAA-MM-DD → DD/MM/AAAA, sin pasar por Date para no correr el día. */
export const formatDate = (isoDate: string): string => {
  const [year, month, day] = isoDate.split("-");
  return year && month && day ? `${day}/${month}/${year}` : isoDate;
};

export const formatShortDate = (isoDate: string): string =>
  formatDate(isoDate).slice(0, 5);

export const formatPeriod = (period: BloodPressurePeriod): string => {
  if (period.from && period.to) {
    return `${formatDate(period.from)} al ${formatDate(period.to)}`;
  }
  if (period.from) return `desde el ${formatDate(period.from)}`;
  if (period.to) return `hasta el ${formatDate(period.to)}`;
  return "todos los controles";
};

export const formatAverage = (summary: BloodPressureSummary): string =>
  summary.avgSystolic === null || summary.avgDiastolic === null
    ? "sin controles"
    : `${summary.avgSystolic}/${summary.avgDiastolic} mmHg`;

/** Del más viejo al más nuevo, como se lee una evolución. */
export const chronological = (
  controls: BloodPressureControl[]
): BloodPressureControl[] =>
  [...controls].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );

export interface ReadingDraft {
  date: string;
  time: string;
  systolic: string;
  diastolic: string;
}

/** Devuelve el motivo por el que no se puede guardar, o null si está bien. */
export const validateReading = (
  draft: ReadingDraft,
  today: string = toIsoDate(new Date())
): string | null => {
  if (!draft.date) return "Falta la fecha.";
  if (draft.date > today) return "La fecha no puede ser futura.";
  if (!draft.time) return "Falta la hora.";
  const systolic = Number(draft.systolic);
  const diastolic = Number(draft.diastolic);
  if (!draft.systolic || !Number.isInteger(systolic)) {
    return "Falta la sistólica.";
  }
  if (!draft.diastolic || !Number.isInteger(diastolic)) {
    return "Falta la diastólica.";
  }
  if (systolic < 50 || systolic > 300) {
    return "La sistólica tiene que estar entre 50 y 300 mmHg.";
  }
  if (diastolic < 30 || diastolic > 200) {
    return "La diastólica tiene que estar entre 30 y 200 mmHg.";
  }
  if (systolic <= diastolic) {
    return "La sistólica tiene que ser mayor que la diastólica.";
  }
  return null;
};

interface ApiErrorShape {
  response?: { data?: { message?: string | string[] } };
}

export const apiErrorMessage = (error: unknown, fallback: string): string => {
  const message = (error as ApiErrorShape | null)?.response?.data?.message;
  if (Array.isArray(message)) return message.join(" ");
  return message || fallback;
};

export interface ChartPoint {
  x: number;
  systolicY: number;
  diastolicY: number;
  label: string;
}

export interface ChartGeometry {
  points: ChartPoint[];
  ticks: { value: number; y: number }[];
}

/**
 * Posiciones del gráfico de evolución dentro de una caja de `width` × `height`.
 * La usa el PDF, que dibuja sus propias líneas.
 */
export const chartGeometry = (
  controls: BloodPressureControl[],
  width: number,
  height: number
): ChartGeometry => {
  const ordered = chronological(controls);
  if (ordered.length === 0) return { points: [], ticks: [] };

  const values = ordered.flatMap((control) => [control.systolic, control.diastolic]);
  const min = Math.floor((Math.min(...values) - 5) / 10) * 10;
  const max = Math.ceil((Math.max(...values) + 5) / 10) * 10;
  const toY = (value: number) => height - ((value - min) / (max - min)) * height;
  const step = ordered.length > 1 ? width / (ordered.length - 1) : 0;

  const tickStep = max - min > 80 ? 20 : 10;
  const ticks: { value: number; y: number }[] = [];
  for (let value = min; value <= max; value += tickStep) {
    ticks.push({ value, y: toY(value) });
  }

  return {
    points: ordered.map((control, index) => ({
      x: ordered.length > 1 ? index * step : width / 2,
      systolicY: toY(control.systolic),
      diastolicY: toY(control.diastolic),
      label: formatShortDate(control.date),
    })),
    ticks,
  };
};
