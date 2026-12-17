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
  UpdateGrowthProfileDto,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import { formatNumber, parseDecimal } from "./growth.utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: GrowthProfile | null;
  isSaving: boolean;
  onSubmit: (value: UpdateGrowthProfileDto) => Promise<string | null>;
}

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
  { key: "fatherHeightCm", id: "father", label: "Altura del padre", unit: "cm", placeholder: "Ej. 178", min: 120, max: 220 },
  { key: "motherHeightCm", id: "mother", label: "Altura de la madre", unit: "cm", placeholder: "Ej. 165", min: 120, max: 220 },
  { key: "gestationalAgeWeeks", id: "weeks", label: "Semanas de gestación", unit: "sem", placeholder: "Ej. 39", min: 22, max: 44, integer: true },
  { key: "birthWeightKg", id: "birth-weight", label: "Peso al nacer", unit: "kg", placeholder: "Ej. 3,4", min: 0.3, max: 7 },
];

type Draft = Record<keyof UpdateGrowthProfileDto, string>;

const toText = (value: number | null | undefined): string =>
  value === null || value === undefined ? "" : String(value).replace(".", ",");

export const BirthDataDialog = ({ open, onOpenChange, profile, isSaving, onSubmit }: Props) => {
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
    setError(null);
  }, [open, profile]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value: UpdateGrowthProfileDto = {};
    for (const field of FIELDS) {
      const parsed = parseDecimal(draft[field.key]);
      if (parsed === null) continue;
      if (Number.isNaN(parsed) || (field.integer && !Number.isInteger(parsed))) {
        setError(`${field.label}: no es un número válido.`);
        return;
      }
      if (parsed < field.min || parsed > field.max) {
        setError(
          `${field.label}: tiene que estar entre ${formatNumber(field.min)} y ${formatNumber(field.max)} ${field.unit}.`
        );
        return;
      }
      value[field.key] = parsed;
    }
    const problem = await onSubmit(value);
    if (problem) setError(problem);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Datos de nacimiento</DialogTitle>
          <DialogDescription>
            Con la altura de los padres se calcula la talla diana. Antes de las 37 semanas,
            hasta los 2 años se usa la edad corregida.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          {FIELDS.map((field) => (
            <div key={field.key} className="grid grid-cols-[10rem_1fr] items-center gap-3">
              <Label htmlFor={`birth-${field.id}`} className="text-slate-700">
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
                    setDraft((current) => ({ ...current, [field.key]: event.target.value }));
                    setError(null);
                  }}
                  className="pr-12 tabular-nums"
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">
                  {field.unit}
                </span>
              </div>
            </div>
          ))}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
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
