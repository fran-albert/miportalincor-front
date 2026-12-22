import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useGrowthPreview } from "@/hooks/Pediatric-Growth/usePediatricGrowth";
import { cn } from "@/lib/utils";
import type {
  GrowthCalculationRequest,
  GrowthIndicatorResult,
  GrowthMeasurement,
  GrowthReference,
  GrowthSex,
  HeightMode,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import { SegmentedControl } from "./SegmentedControl";
import {
  EVOLUTION_TEXT_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  buildEvolutionLine,
  defaultHeightMode,
  draftBmi,
  draftFromMeasurement,
  formatBmi,
  formatCorrectedAge,
  formatIndicator,
  formatKg,
  formatPediatricAge,
  isOutOfRange,
  parseDecimal,
  plausibleValue,
  showsBloodPressure,
  toIsoDate,
  validateDraft,
  type MeasurementDraft,
  type ParsedMeasurement,
  type ValueMode,
} from "./growth.utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  birthIso: string;
  sex: GrowthSex | null;
  gestationalAgeWeeks: number | null;
  reference: GrowthReference;
  mode: ValueMode;
  /** Con un control, el diálogo lo corrige; sin control, carga uno nuevo. */
  editing: GrowthMeasurement | null;
  isSaving: boolean;
  /** Solo un médico escribe en la evolución. */
  canWriteEvolution: boolean;
  onSubmit: (
    value: ParsedMeasurement,
    addToEvolution: boolean,
    evolutionText?: string
  ) => Promise<string | null>;
}

const HEIGHT_MODES: { value: HeightMode; label: string }[] = [
  { value: "LYING", label: "Acostado" },
  { value: "STANDING", label: "Parado" },
];

const emptyDraft = (birthIso: string): MeasurementDraft => {
  const today = toIsoDate(new Date());
  return {
    date: today,
    weight: "",
    height: "",
    heightMode: defaultHeightMode(birthIso, today),
    headCircumference: "",
    heartRate: "",
    systolic: "",
    diastolic: "",
    note: "",
  };
};

const IndicatorHint = ({
  result,
  mode,
  hidden,
}: {
  result: GrowthIndicatorResult | undefined;
  mode: ValueMode;
  hidden: boolean;
}) => {
  const text = hidden ? null : formatIndicator(result, mode);
  return (
    <span
      aria-live="polite"
      className={cn(
        "w-16 shrink-0 text-sm tabular-nums",
        isOutOfRange(result) && !hidden ? "font-semibold text-orange-600" : "text-slate-500"
      )}
    >
      {text}
    </span>
  );
};

interface NumberFieldProps {
  id: string;
  label: string;
  unit: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  hint?: React.ReactNode;
}

const NumberField = ({ id, label, unit, value, placeholder, onChange, hint }: NumberFieldProps) => (
  <div className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3">
    <Label htmlFor={id} className="text-slate-700">
      {label}
    </Label>
    <div className="relative">
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="pr-10 tabular-nums"
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">
        {unit}
      </span>
    </div>
    {hint ?? <span className="w-16" />}
  </div>
);

export const MeasurementDialog = ({
  open,
  onOpenChange,
  userId,
  birthIso,
  sex,
  gestationalAgeWeeks,
  reference,
  mode,
  editing,
  isSaving,
  canWriteEvolution,
  onSubmit,
}: Props) => {
  const [draft, setDraft] = useState<MeasurementDraft>(() => emptyDraft(birthIso));
  const [addToEvolution, setAddToEvolution] = useState(true);
  const [evolutionText, setEvolutionText] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const next = editing ? draftFromMeasurement(editing) : emptyDraft(birthIso);
    setDraft(next);
    setAddToEvolution(true);
    setEvolutionText("");
    setError(null);
    setMoreOpen(
      Boolean(editing && (editing.heartRate || editing.systolic || editing.note))
    );
  }, [open, editing, birthIso]);

  const setField = (field: keyof MeasurementDraft, value: string) => {
    setDraft((current) => {
      const next = { ...current, [field]: value };
      if (field === "date" && value && !editing) {
        next.heightMode = defaultHeightMode(birthIso, value);
      }
      return next;
    });
    setError(null);
  };

  const weight = plausibleValue("weight", draft.weight);
  const height = plausibleValue("height", draft.height);
  const headCircumference = plausibleValue("headCircumference", draft.headCircumference);

  const previewRequest = useMemo<GrowthCalculationRequest | null>(() => {
    if (!open || !sex || !draft.date || draft.date < birthIso) return null;
    if (weight === undefined && height === undefined && headCircumference === undefined) {
      return null;
    }
    return {
      userId,
      date: draft.date,
      weightKg: weight,
      heightCm: height,
      heightMode: height !== undefined ? draft.heightMode : undefined,
      headCircumferenceCm: headCircumference,
      reference,
    };
  }, [open, sex, draft.date, draft.heightMode, birthIso, weight, height, headCircumference, userId, reference]);

  const { data: preview } = useGrowthPreview(previewRequest);
  const indicators = previewRequest ? preview?.indicators ?? {} : {};
  const bmi = draftBmi(draft);
  const vitals = {
    heartRate: parseDecimal(draft.heartRate) || null,
    systolic: parseDecimal(draft.systolic) || null,
    diastolic: parseDecimal(draft.diastolic) || null,
  };
  const weightInGrams = weight !== undefined && weight !== parseDecimal(draft.weight);
  const pressureInView = showsBloodPressure(birthIso, draft.date);
  const writesEvolution = canWriteEvolution && !editing && addToEvolution;
  const evolutionLine =
    previewRequest && preview
      ? buildEvolutionLine({
          birthIso,
          date: draft.date,
          correctedAgeDays: preview.correctedAgeDays,
          weightKg: weight ?? null,
          heightCm: height ?? null,
          headCircumferenceCm: headCircumference ?? null,
          bmi: preview.bmi,
          ...vitals,
          indicators,
        })
      : previewRequest === null &&
          sex === null &&
          (weight !== undefined || height !== undefined || headCircumference !== undefined)
        ? buildEvolutionLine({
            birthIso,
            date: draft.date,
            correctedAgeDays: null,
            weightKg: weight ?? null,
            heightCm: height ?? null,
            headCircumferenceCm: headCircumference ?? null,
            bmi,
            ...vitals,
            indicators: {},
          })
        : null;

  const ageText = draft.date && draft.date >= birthIso ? formatPediatricAge(birthIso, draft.date) : null;
  const correctedText = draft.date ? formatCorrectedAge(birthIso, draft.date, gestationalAgeWeeks) : null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = validateDraft(draft, birthIso);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const problem = await onSubmit(
      result.value,
      canWriteEvolution && addToEvolution,
      writesEvolution ? evolutionText.trim() || undefined : undefined
    );
    if (problem) setError(problem);
  };

  const pressureField = (
    <div className="grid grid-cols-[7.5rem_1fr] items-center gap-3">
      <span className="text-sm font-medium text-slate-700">Presión</span>
      <div className="flex items-center gap-2">
        <Input
          aria-label="Presión máxima"
          inputMode="numeric"
          placeholder="Máx."
          value={draft.systolic}
          onChange={(event) => setField("systolic", event.target.value)}
          className="tabular-nums"
        />
        <span className="text-slate-400">/</span>
        <Input
          aria-label="Presión mínima"
          inputMode="numeric"
          placeholder="Mín."
          value={draft.diastolic}
          onChange={(event) => setField("diastolic", event.target.value)}
          className="tabular-nums"
        />
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[92vh] overflow-y-auto sm:max-w-lg"
        onInteractOutside={(event) => {
          // Un clic afuera no puede borrar lo que ya escribió.
          if (evolutionText.trim()) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{editing ? "Corregir control" : "Nuevo control"}</DialogTitle>
          <DialogDescription>
            Cargá lo que midas; con un solo dato alcanza.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-[7.5rem_1fr] items-center gap-3">
            <Label htmlFor="growth-date" className="text-slate-700">
              Fecha
            </Label>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Input
                id="growth-date"
                type="date"
                min={birthIso}
                max={toIsoDate(new Date())}
                value={draft.date}
                onChange={(event) => setField("date", event.target.value)}
                className="w-auto"
              />
              {ageText && (
                <span className="text-sm text-slate-600">
                  {ageText}
                  {correctedText && (
                    <span className="text-slate-500"> (corregida {correctedText})</span>
                  )}
                </span>
              )}
            </div>
          </div>

          <NumberField
            id="growth-weight"
            label="Peso"
            unit="kg"
            placeholder="Ej. 6,15"
            value={draft.weight}
            onChange={(value) => setField("weight", value)}
            hint={<IndicatorHint result={indicators.WFA} mode={mode} hidden={weight === undefined} />}
          />
          {weightInGrams && (
            <p className="!mt-1 pl-[8.25rem] text-xs text-slate-500" data-testid="growth-weight-kg">
              Son {formatKg(weight)}
            </p>
          )}

          <div className="space-y-2">
            <NumberField
              id="growth-height"
              label="Talla"
              unit="cm"
              placeholder="Ej. 59"
              value={draft.height}
              onChange={(value) => setField("height", value)}
              hint={<IndicatorHint result={indicators.LHFA} mode={mode} hidden={height === undefined} />}
            />
            <div className="grid grid-cols-[7.5rem_1fr] gap-3">
              <span />
              <SegmentedControl
                label="Cómo se midió la talla"
                value={draft.heightMode}
                options={HEIGHT_MODES}
                onChange={(value) => setDraft((current) => ({ ...current, heightMode: value }))}
                className="w-fit"
              />
            </div>
          </div>

          <NumberField
            id="growth-head"
            label="Perímetro cefálico"
            unit="cm"
            placeholder="Ej. 40"
            value={draft.headCircumference}
            onChange={(value) => setField("headCircumference", value)}
            hint={
              <IndicatorHint
                result={indicators.HCFA}
                mode={mode}
                hidden={headCircumference === undefined}
              />
            }
          />

          <div className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3">
            <span className="text-sm font-medium text-slate-700">IMC</span>
            <span className="text-sm tabular-nums text-slate-900" data-testid="growth-bmi">
              {bmi === null ? (
                <span className="text-slate-400">Se calcula con peso y talla</span>
              ) : (
                `${formatBmi(bmi)} kg/m²`
              )}
            </span>
            <IndicatorHint result={indicators.BMIFA} mode={mode} hidden={bmi === null} />
          </div>

          {!sex && (
            <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              Sin el sexo del paciente no se calculan percentiles. El control se guarda igual.
            </p>
          )}

          {pressureInView && pressureField}

          <Collapsible open={moreOpen} onOpenChange={setMoreOpen}>
            <CollapsibleTrigger asChild>
              <Button type="button" variant="ghost" size="sm" className="-ml-2 text-slate-600">
                <ChevronDown
                  className={cn("mr-1 h-4 w-4", moreOpen && "rotate-180")}
                />
                Más datos
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 pt-2">
              <NumberField
                id="growth-heart-rate"
                label="FC"
                unit="lpm"
                placeholder="Ej. 120"
                value={draft.heartRate}
                onChange={(value) => setField("heartRate", value)}
              />
              {!pressureInView && pressureField}
              {!writesEvolution && (
                <div className="space-y-1.5">
                  <Label htmlFor="growth-note" className="text-slate-700">
                    Nota
                  </Label>
                  <Textarea
                    id="growth-note"
                    rows={2}
                    maxLength={NOTE_MAX_LENGTH}
                    value={draft.note}
                    onChange={(event) => setField("note", event.target.value)}
                  />
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>

          {!editing && canWriteEvolution && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <Checkbox
                  checked={addToEvolution}
                  onCheckedChange={(checked) => setAddToEvolution(checked === true)}
                />
                Pasar a la evolución
              </label>
              {addToEvolution && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="growth-evolution" className="text-slate-700">
                      Resto de la consulta
                    </Label>
                    <Textarea
                      id="growth-evolution"
                      rows={5}
                      maxLength={EVOLUTION_TEXT_MAX_LENGTH}
                      placeholder="Vacunas, alimentación, desarrollo, indicaciones, próximo control…"
                      value={evolutionText}
                      onChange={(event) => setEvolutionText(event.target.value)}
                    />
                  </div>
                  <div className="rounded-md border-l-2 border-greenPrimary/50 bg-slate-50 px-3 py-2.5">
                    <p className="text-xs text-slate-500">
                      Queda todo en una sola evolución, «Control de crecimiento»:
                    </p>
                    <p className="mt-1 text-sm text-slate-800" data-testid="evolution-preview">
                      {evolutionLine ?? (
                        <span className="text-slate-400">Cargá un dato para ver cómo queda.</span>
                      )}
                    </p>
                    {evolutionText.trim() && (
                      <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-800">
                        {evolutionText.trim()}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? "Guardar cambios" : "Guardar control"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
