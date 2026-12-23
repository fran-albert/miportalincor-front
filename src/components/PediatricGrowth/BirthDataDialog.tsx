import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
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
import type {
  GrowthProfile,
  GrowthSex,
  UpdateGrowthProfileDto,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import { formatNumber, parseDecimal, parseWeightKg, sexLabel } from "./growth.utils";
import { SegmentedControl } from "./SegmentedControl";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: GrowthProfile | null;
  /** El sexo es de la ficha del paciente; acá se muestra y, si se puede, se corrige. */
  sex: GrowthSex | null;
  canEditSex: boolean;
  isSaving: boolean;
  onSubmit: (
    value: UpdateGrowthProfileDto,
    sex: GrowthSex | null,
  ) => Promise<string | null>;
}

const SEX_OPTIONS: { value: GrowthSex; label: string }[] = [
  { value: "M", label: "Varón" },
  { value: "F", label: "Mujer" },
];

interface Field {
  key: keyof UpdateGrowthProfileDto;
  id: string;
  label: string;
  unit: string;
  placeholder: string;
  min: number;
  max: number;
  integer?: boolean;
}

const FIELDS: Field[] = [
  {
    key: "gestationalAgeWeeks",
    id: "weeks",
    label: "Semanas de gestación",
    unit: "sem",
    placeholder: "Ej. 39",
    min: 22,
    max: 44,
    integer: true,
  },
  {
    key: "birthWeightKg",
    id: "birth-weight",
    label: "Peso al nacer",
    unit: "kg",
    placeholder: "Ej. 3,4",
    min: 0.3,
    max: 7,
  },
  {
    key: "fatherHeightCm",
    id: "father",
    label: "Altura del padre",
    unit: "cm",
    placeholder: "Ej. 178",
    min: 120,
    max: 220,
  },
  {
    key: "motherHeightCm",
    id: "mother",
    label: "Altura de la madre",
    unit: "cm",
    placeholder: "Ej. 165",
    min: 120,
    max: 220,
  },
];

const GROUPS: { title: string; keys: (keyof UpdateGrowthProfileDto)[] }[] = [
  { title: "Nacimiento", keys: ["gestationalAgeWeeks", "birthWeightKg"] },
  {
    title: "Padres (para la talla diana)",
    keys: ["fatherHeightCm", "motherHeightCm"],
  },
];

type Draft = Record<keyof UpdateGrowthProfileDto, string>;

const toText = (value: number | null | undefined): string =>
  value === null || value === undefined ? "" : String(value).replace(".", ",");

export const BirthDataDialog = ({
  open,
  onOpenChange,
  profile,
  sex,
  canEditSex,
  isSaving,
  onSubmit,
}: Props) => {
  const [chosenSex, setChosenSex] = useState<GrowthSex | null>(sex);
  const [draft, setDraft] = useState<Draft>({
    fatherHeightCm: "",
    motherHeightCm: "",
    gestationalAgeWeeks: "",
    birthWeightKg: "",
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft({
      fatherHeightCm: toText(profile?.fatherHeightCm),
      motherHeightCm: toText(profile?.motherHeightCm),
      gestationalAgeWeeks: toText(profile?.gestationalAgeWeeks),
      birthWeightKg: toText(profile?.birthWeightKg),
    });
    setChosenSex(sex);
    setError(null);
  }, [open, profile, sex]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value: UpdateGrowthProfileDto = {};
    for (const field of FIELDS) {
      const parsed =
        field.key === "birthWeightKg"
          ? parseWeightKg(draft[field.key])
          : parseDecimal(draft[field.key]);
      if (parsed === null) continue;
      if (
        Number.isNaN(parsed) ||
        (field.integer && !Number.isInteger(parsed))
      ) {
        setError(`${field.label}: no es un número válido.`);
        return;
      }
      if (parsed < field.min || parsed > field.max) {
        setError(
          `${field.label}: tiene que estar entre ${formatNumber(field.min)} y ${formatNumber(field.max)} ${field.unit}.`,
        );
        return;
      }
      value[field.key] = parsed;
    }
    const problem = await onSubmit(value, chosenSex !== sex ? chosenSex : null);
    if (problem) setError(problem);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Datos de nacimiento</DialogTitle>
          <DialogDescription>
            Todo es opcional: completá lo que sepas y salteá el resto.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="space-y-2">
            {canEditSex ? (
              <div className="grid grid-cols-[9.5rem_1fr] items-center gap-3">
                <span className="text-sm font-medium text-slate-700">Sexo</span>
                <SegmentedControl
                  label="Sexo"
                  value={chosenSex}
                  options={SEX_OPTIONS}
                  onChange={(value) => {
                    setChosenSex(value);
                    setError(null);
                  }}
                  className="w-fit"
                />
              </div>
            ) : (
              <p className="grid grid-cols-[9.5rem_1fr] gap-3 text-sm text-slate-700">
                <span className="font-medium">Sexo</span>
                <span>
                  {sex ? sexLabel(sex) : "Sin cargar"}
                  <span className="block text-xs text-slate-500">
                    {sex
                      ? "Es el de la ficha del paciente."
                      : "Pedile a secretaría que lo cargue en la ficha del paciente."}
                  </span>
                </span>
              </p>
            )}
            {canEditSex && (
              <p className="text-xs text-slate-500">
                Se guarda en la ficha del paciente. Sin el sexo no se calculan
                los percentiles.
              </p>
            )}
          </div>
          {GROUPS.map((group) => (
            <fieldset key={group.title} className="space-y-3">
              <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                {group.title}
              </legend>
              {FIELDS.filter((field) => group.keys.includes(field.key)).map(
                (field) => (
                  <div
                    key={field.key}
                    className="grid grid-cols-[9.5rem_1fr] items-center gap-3"
                  >
                    <Label
                      htmlFor={`birth-${field.id}`}
                      className="text-slate-700"
                    >
                      {field.label}
                    </Label>
                    <div className="relative">
                      <Input
                        id={`birth-${field.id}`}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder={field.placeholder}
                        value={draft[field.key]}
                        onChange={(event) => {
                          setDraft((current) => ({
                            ...current,
                            [field.key]: event.target.value,
                          }));
                          setError(null);
                        }}
                        className="pr-12 tabular-nums"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">
                        {field.unit}
                      </span>
                    </div>
                  </div>
                ),
              )}
            </fieldset>
          ))}
          <p className="text-xs text-slate-500">
            Antes de las 37 semanas, hasta los 2 años los percentiles usan la
            edad corregida.
          </p>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Ahora no
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
