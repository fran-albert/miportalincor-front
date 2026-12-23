import { CalendarPlus, Check, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  GrowthIndicatorResult,
  GrowthMeasurement,
  GrowthSex,
  TargetHeight,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import { ChildFigure } from "./ChildFigure";
import {
  daysBetween,
  formatCm,
  formatDate,
  formatIndicator,
  formatKg,
  formatNumber,
  isOutOfRange,
  percentileWords,
  type ValueMode,
} from "./growth.utils";

interface PatientLine {
  name: string;
  sexText: string;
  ageText: string;
  correctedText: string | null;
  birthIso: string;
}

interface SummaryProps {
  patient: PatientLine;
  sex: GrowthSex | null;
  ageDays: number;
  latest: GrowthMeasurement;
  mode: ValueMode;
  today: string;
  targetHeight: TargetHeight | null;
  birthText: string | null;
  onNewControl: () => void;
  onEditBirth: () => void;
}

const PatientHeading = ({ patient }: { patient: PatientLine }) => (
  <div className="space-y-1">
    <h2 className="text-xl font-semibold text-slate-900">{patient.name}</h2>
    <p className="text-sm text-slate-600">
      {patient.sexText} · <span className="font-medium text-slate-900">{patient.ageText}</span>
      {patient.correctedText && <span> (corregida {patient.correctedText})</span>}
      <span className="text-slate-500"> · nació el {formatDate(patient.birthIso)}</span>
    </p>
  </div>
);

const ValueRow = ({
  label,
  value,
  result,
  mode,
}: {
  label: string;
  value: string | null;
  result: GrowthIndicatorResult | undefined;
  mode: ValueMode;
}) => {
  const indicator = formatIndicator(result, mode);
  const words = percentileWords(result);
  const warn = isOutOfRange(result);
  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-baseline gap-x-4 gap-y-0.5 py-3 sm:grid-cols-[6rem_7.5rem_1fr]">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums text-slate-900">
        {value ?? <span className="text-base font-normal text-slate-400">sin dato</span>}
      </dd>
      {value && indicator && (
        <dd
          className={cn(
            "col-start-2 text-sm sm:col-start-3",
            warn ? "font-medium text-orange-700" : "text-slate-500"
          )}
        >
          {indicator} · {words}
        </dd>
      )}
    </div>
  );
};

const lastControlText = (date: string, today: string): string => {
  const days = daysBetween(date, today);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 60) return `hace ${days} días`;
  return `hace ${Math.round(days / 30.4)} meses`;
};

/** «Cómo está hoy»: una sola pieza visual con el último control. */
export const GrowthSummary = ({
  patient,
  sex,
  ageDays,
  latest,
  mode,
  today,
  targetHeight,
  birthText,
  onNewControl,
  onEditBirth,
}: SummaryProps) => (
  <Card className="border-slate-200 bg-white">
    <CardContent className="grid gap-6 p-6 md:grid-cols-[minmax(200px,250px)_1fr] md:gap-10">
      <div className="mx-auto w-full max-w-[250px] md:max-w-none">
        <ChildFigure
          sex={sex}
          ageDays={ageDays}
          heightCm={latest.heightCm}
          targetHeight={targetHeight}
          className="h-auto w-full"
        />
      </div>

      <div className="flex flex-col justify-center gap-4">
        <PatientHeading patient={patient} />

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Último control · {formatDate(latest.date)} ({lastControlText(latest.date, today)})
          </p>
          <dl className="mt-1 divide-y divide-slate-100">
            <ValueRow label="Peso" value={latest.weightKg === null ? null : formatKg(latest.weightKg)} result={latest.indicators.WFA} mode={mode} />
            <ValueRow label="Talla" value={latest.heightCm === null ? null : formatCm(latest.heightCm)} result={latest.indicators.LHFA} mode={mode} />
            <ValueRow
              label="Cabeza"
              value={latest.headCircumferenceCm === null ? null : formatCm(latest.headCircumferenceCm)}
              result={latest.indicators.HCFA}
              mode={mode}
            />
          </dl>
        </div>

        {(targetHeight || birthText) && (
          <p className="text-sm text-slate-600">
            {targetHeight && (
              <span className="text-slate-900">
                Talla diana {formatCm(targetHeight.cm)}{" "}
                <span className="text-slate-500">
                  ({formatNumber(targetHeight.minCm, 1)} a {formatCm(targetHeight.maxCm)})
                </span>
              </span>
            )}
            {targetHeight && birthText && " · "}
            {birthText}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button onClick={onNewControl} size="lg">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo control
          </Button>
          <Button variant="ghost" onClick={onEditBirth} className="text-slate-700">
            Datos de nacimiento
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
);

interface EmptyProps {
  patient: PatientLine;
  firstName: string;
  sex: GrowthSex | null;
  ageDays: number;
  hasBirthData: boolean;
  birthText: string | null;
  onNewControl: () => void;
  onEditBirth: () => void;
}

const Step = ({
  number,
  done,
  title,
  text,
  action,
}: {
  number: number;
  done?: boolean;
  title: string;
  text: string;
  action: React.ReactNode;
}) => (
  <li className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center">
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
        done ? "bg-greenPrimary text-white" : "border border-slate-300 text-slate-700"
      )}
      aria-hidden
    >
      {done ? <Check className="h-4 w-4" /> : number}
    </span>
    <div className="flex-1 space-y-0.5">
      <p className="font-medium text-slate-900">{title}</p>
      <p className="text-sm text-slate-600">{text}</p>
    </div>
    <div className="shrink-0">{action}</div>
  </li>
);

/** Paciente nuevo: qué cargar y dónde, en dos pasos. */
export const GrowthEmptyState = ({
  patient,
  firstName,
  sex,
  ageDays,
  hasBirthData,
  birthText,
  onNewControl,
  onEditBirth,
}: EmptyProps) => (
  <Card className="border-slate-200 bg-white">
    <CardContent className="grid gap-6 p-6 md:grid-cols-[minmax(160px,200px)_1fr] md:gap-10">
      <div className="mx-auto w-full max-w-[180px] md:max-w-none">
        <ChildFigure sex={sex} ageDays={ageDays} heightCm={null} targetHeight={null} className="h-auto w-full" />
      </div>
      <div className="flex flex-col justify-center gap-5">
        <PatientHeading patient={patient} />
        <p className="text-slate-700">
          Todavía no hay controles de {firstName}. Son dos pasos y el resto aparece solo.
        </p>
        <ol className="space-y-3">
          <Step
            number={1}
            done={hasBirthData}
            title="Datos de nacimiento"
            text={
              hasBirthData && birthText
                ? birthText
                : "Sexo, semanas de gestación, peso al nacer y altura de los padres. Opcional."
            }
            action={
              <Button variant="outline" onClick={onEditBirth}>
                {hasBirthData ? "Editar" : "Cargar"}
              </Button>
            }
          />
          <Step
            number={2}
            title="Primer control"
            text="Peso, talla y perímetro cefálico. El percentil aparece mientras escribís."
            action={
              <Button onClick={onNewControl}>
                <CalendarPlus className="mr-2 h-4 w-4" />
                Nuevo control
              </Button>
            }
          />
        </ol>
        <p className="text-sm text-slate-500">
          Más adelante los datos de nacimiento se corrigen con «Datos de nacimiento», al lado de
          «Nuevo control».
        </p>
      </div>
    </CardContent>
  </Card>
);
