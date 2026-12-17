import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  formatDate,
  formatIndicator,
  formatMeasurementAge,
  formatNumber,
  isOutOfRange,
  type ValueMode,
} from "./growth.utils";

interface Props {
  measurements: GrowthMeasurement[];
  birthIso: string;
  mode: ValueMode;
  showIndicators: boolean;
  canEdit: (measurement: GrowthMeasurement) => boolean;
  canDelete: (measurement: GrowthMeasurement) => boolean;
  onEdit: (measurement: GrowthMeasurement) => void;
  onDelete: (measurement: GrowthMeasurement) => void;
}

interface Column {
  key: string;
  label: string;
  value: (measurement: GrowthMeasurement) => number | null;
  decimals: number;
  result: (measurement: GrowthMeasurement) => GrowthIndicatorResult | undefined;
}

const COLUMNS: Column[] = [
  { key: "weight", label: "Peso (kg)", value: (m) => m.weightKg, decimals: 3, result: (m) => m.indicators.WFA },
  { key: "height", label: "Talla (cm)", value: (m) => m.heightCm, decimals: 1, result: (m) => m.indicators.LHFA },
  { key: "head", label: "Cabeza (cm)", value: (m) => m.headCircumferenceCm, decimals: 1, result: (m) => m.indicators.HCFA },
  { key: "bmi", label: "IMC (kg/m²)", value: (m) => m.bmi, decimals: 1, result: (m) => m.indicators.BMIFA },
];

export const IndicatorChip = ({
  result,
  mode,
  className,
}: {
  result: GrowthIndicatorResult | undefined;
  mode: ValueMode;
  className?: string;
}) => {
  const text = formatIndicator(result, mode);
  if (!text) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
        isOutOfRange(result)
          ? "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200"
          : "bg-slate-100 text-slate-600",
        className
      )}
    >
      {text}
    </span>
  );
};

const RowActions = ({
  measurement,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  measurement: GrowthMeasurement;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) => {
  if (!canEdit && !canDelete) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Acciones del control del ${formatDate(measurement.date)}`}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canEdit && (
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil className="mr-2 h-4 w-4" />
            Corregir
          </DropdownMenuItem>
        )}
        {canDelete && (
          <DropdownMenuItem onSelect={onDelete} className="text-red-600 focus:text-red-600">
            <Trash2 className="mr-2 h-4 w-4" />
            Eliminar
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const MeasurementsTable = ({
  measurements,
  birthIso,
  mode,
  showIndicators,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: Props) => (
  <>
    {/* escritorio y notebook */}
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-6">Control</TableHead>
            {COLUMNS.map((column) => (
              <TableHead key={column.key} className="text-right">
                {column.label}
              </TableHead>
            ))}
            <TableHead className="w-16 pr-6">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {measurements.map((measurement, index) => (
            <TableRow
              key={measurement.id}
              className={cn(index === 0 && "bg-slate-50/80 hover:bg-slate-50")}
            >
              <TableCell className="py-3.5 pl-6">
                <p className="font-medium tabular-nums text-slate-900">
                  {formatDate(measurement.date)}
                  {index === 0 && (
                    <span className="ml-2 text-xs font-normal text-greenPrimary">último</span>
                  )}
                </p>
                <p className="text-sm text-slate-500">{formatMeasurementAge(birthIso, measurement)}</p>
              </TableCell>
              {COLUMNS.map((column) => {
                const value = column.value(measurement);
                return (
                  <TableCell key={column.key} className="py-3.5 text-right align-top">
                    {value === null ? (
                      <span className="text-slate-300">—</span>
                    ) : (
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-base font-medium tabular-nums text-slate-900">
                          {formatNumber(value, column.decimals)}
                        </span>
                        {showIndicators && <IndicatorChip result={column.result(measurement)} mode={mode} />}
                      </div>
                    )}
                  </TableCell>
                );
              })}
              <TableCell className="pr-6 text-right">
                <RowActions
                  measurement={measurement}
                  canEdit={canEdit(measurement)}
                  canDelete={canDelete(measurement)}
                  onEdit={() => onEdit(measurement)}
                  onDelete={() => onDelete(measurement)}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>

    {/* celular: una tarjeta por control */}
    <ul className="divide-y divide-slate-100 md:hidden">
      {measurements.map((measurement, index) => (
        <li key={measurement.id} className={cn("px-4 py-4", index === 0 && "bg-slate-50/80")}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-medium tabular-nums text-slate-900">
                {formatDate(measurement.date)}
                {index === 0 && <span className="ml-2 text-xs font-normal text-greenPrimary">último</span>}
              </p>
              <p className="text-sm text-slate-500">{formatMeasurementAge(birthIso, measurement)}</p>
            </div>
            <RowActions
              measurement={measurement}
              canEdit={canEdit(measurement)}
              canDelete={canDelete(measurement)}
              onEdit={() => onEdit(measurement)}
              onDelete={() => onDelete(measurement)}
            />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
            {COLUMNS.map((column) => {
              const value = column.value(measurement);
              return (
                <div key={column.key}>
                  <dt className="text-xs text-slate-500">{column.label}</dt>
                  <dd className="flex items-center gap-2">
                    <span className="text-base font-medium tabular-nums text-slate-900">
                      {value === null ? "—" : formatNumber(value, column.decimals)}
                    </span>
                    {value !== null && showIndicators && (
                      <IndicatorChip result={column.result(measurement)} mode={mode} />
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </li>
      ))}
    </ul>
  </>
);
