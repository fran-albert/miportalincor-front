import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
  GrowthIndicatorResult,
  GrowthMeasurement,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import {
  formatBmi,
  formatCm,
  formatDate,
  formatIndicator,
  formatKg,
  formatMeasurementAge,
  isOutOfRange,
  type ValueMode,
} from "./growth.utils";

interface Props {
  measurements: GrowthMeasurement[];
  birthIso: string;
  mode: ValueMode;
  showIndicators: boolean;
  canDelete: (measurement: GrowthMeasurement) => boolean;
  onEdit: (measurement: GrowthMeasurement) => void;
  onDelete: (measurement: GrowthMeasurement) => void;
}

const ValueCell = ({
  text,
  result,
  mode,
  showIndicators,
}: {
  text: string;
  result: GrowthIndicatorResult | undefined;
  mode: ValueMode;
  showIndicators: boolean;
}) => {
  const indicator = showIndicators && text !== "—" ? formatIndicator(result, mode) : null;
  return (
    <TableCell className="whitespace-nowrap text-right tabular-nums">
      <span className="text-slate-900">{text}</span>
      {indicator && (
        <span
          className={cn(
            "ml-1.5 text-xs",
            isOutOfRange(result) ? "font-semibold text-orange-600" : "text-slate-500"
          )}
        >
          ({indicator})
        </span>
      )}
    </TableCell>
  );
};

export const MeasurementsTable = ({
  measurements,
  birthIso,
  mode,
  showIndicators,
  canDelete,
  onEdit,
  onDelete,
}: Props) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Fecha</TableHead>
        <TableHead>Edad</TableHead>
        <TableHead className="text-right">Peso</TableHead>
        <TableHead className="text-right">Talla</TableHead>
        <TableHead className="text-right">PC</TableHead>
        <TableHead className="text-right">IMC</TableHead>
        <TableHead className="w-24 text-right">
          <span className="sr-only">Acciones</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {measurements.map((measurement) => {
        const date = formatDate(measurement.date);
        return (
          <TableRow key={measurement.id}>
            <TableCell className="whitespace-nowrap tabular-nums">{date}</TableCell>
            <TableCell className="whitespace-nowrap text-slate-600">
              {formatMeasurementAge(birthIso, measurement)}
            </TableCell>
            <ValueCell
              text={formatKg(measurement.weightKg)}
              result={measurement.indicators.WFA}
              mode={mode}
              showIndicators={showIndicators}
            />
            <ValueCell
              text={formatCm(measurement.heightCm)}
              result={measurement.indicators.LHFA}
              mode={mode}
              showIndicators={showIndicators}
            />
            <ValueCell
              text={formatCm(measurement.headCircumferenceCm)}
              result={measurement.indicators.HCFA}
              mode={mode}
              showIndicators={showIndicators}
            />
            <ValueCell
              text={formatBmi(measurement.bmi)}
              result={measurement.indicators.BMIFA}
              mode={mode}
              showIndicators={showIndicators}
            />
            <TableCell className="whitespace-nowrap text-right">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Corregir el control del ${date}`}
                onClick={() => onEdit(measurement)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              {canDelete(measurement) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Eliminar el control del ${date}`}
                  onClick={() => onDelete(measurement)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </TableCell>
          </TableRow>
        );
      })}
    </TableBody>
  </Table>
);
