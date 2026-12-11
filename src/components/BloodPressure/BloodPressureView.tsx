import { useState } from "react";
import { Download, Loader2, Pencil, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useBloodPressureControls,
  useBloodPressureMutations,
} from "@/hooks/BloodPressure/useBloodPressure";
import { useToastContext } from "@/hooks/Toast/toast-context";
import type {
  BloodPressureControl,
  BloodPressurePeriod,
} from "@/types/BloodPressure/BloodPressure";
import { BloodPressureChart } from "./BloodPressureChart";
import {
  ReadingDraft,
  apiErrorMessage,
  defaultPeriod,
  formatAverage,
  formatDate,
  toIsoDate,
  toTime,
  validateReading,
} from "./bloodPressure.utils";

interface Props {
  patientUserId: string;
  patientName: string;
  /** Médico y administrador pueden borrar; secretaría carga y corrige. */
  canDelete: boolean;
}

const emptyDraft = (): ReadingDraft => {
  const now = new Date();
  return { date: toIsoDate(now), time: toTime(now), systolic: "", diastolic: "" };
};

export const BloodPressureView = ({ patientUserId, patientName, canDelete }: Props) => {
  const { showSuccess, showError } = useToastContext();
  const [period, setPeriod] = useState<BloodPressurePeriod>(() => defaultPeriod());
  const [draft, setDraft] = useState<ReadingDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<BloodPressureControl | null>(null);
  const [isBuildingPdf, setIsBuildingPdf] = useState(false);

  const { data, isLoading, isError } = useBloodPressureControls(patientUserId, period);
  const { createControl, updateControl, deleteControl } =
    useBloodPressureMutations(patientUserId);

  const controls = data?.items ?? [];
  const summary = data?.summary ?? { count: 0, avgSystolic: null, avgDiastolic: null };
  const isSaving = createControl.isPending || updateControl.isPending;
  const today = toIsoDate(new Date());

  const setField = (field: keyof ReadingDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setFormError(null);
  };

  const resetForm = () => {
    setDraft(emptyDraft());
    setEditingId(null);
    setFormError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = validateReading(draft);
    if (problem) {
      setFormError(problem);
      return;
    }
    const reading = {
      date: draft.date,
      time: draft.time,
      systolic: Number(draft.systolic),
      diastolic: Number(draft.diastolic),
    };
    try {
      if (editingId) {
        await updateControl.mutateAsync({ id: editingId, reading });
        showSuccess("Control corregido");
      } else {
        await createControl.mutateAsync(reading);
        showSuccess(
          "Control guardado",
          `${reading.systolic}/${reading.diastolic} mmHg`
        );
      }
      resetForm();
    } catch (error: unknown) {
      setFormError(apiErrorMessage(error, "No se pudo guardar el control."));
    }
  };

  const startEditing = (control: BloodPressureControl) => {
    setEditingId(control.id);
    setFormError(null);
    setDraft({
      date: control.date,
      time: control.time,
      systolic: String(control.systolic),
      diastolic: String(control.diastolic),
    });
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteControl.mutateAsync(toDelete.id);
      showSuccess("Control eliminado");
      if (editingId === toDelete.id) resetForm();
    } catch (error: unknown) {
      showError("No se pudo eliminar", apiErrorMessage(error, "Probá de nuevo."));
    } finally {
      setToDelete(null);
    }
  };

  const downloadPdf = async () => {
    setIsBuildingPdf(true);
    try {
      const { buildBloodPressurePdf } = await import("./buildBloodPressurePdf");
      const blob = await buildBloodPressurePdf({
        patientName,
        period,
        controls,
        summary,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Control de presion - ${patientName}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      showError("No se pudo generar el PDF", "Probá de nuevo.");
    } finally {
      setIsBuildingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-5">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? "Corregir control" : "Nuevo control"}
          </h2>
          <form
            onSubmit={handleSubmit}
            className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="bp-date">Fecha</Label>
              <Input
                id="bp-date"
                type="date"
                max={today}
                value={draft.date}
                onChange={(event) => setField("date", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bp-time">Hora</Label>
              <Input
                id="bp-time"
                type="time"
                value={draft.time}
                onChange={(event) => setField("time", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bp-systolic">Sistólica (mmHg)</Label>
              <Input
                id="bp-systolic"
                type="number"
                inputMode="numeric"
                placeholder="Ej. 130"
                value={draft.systolic}
                onChange={(event) => setField("systolic", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bp-diastolic">Diastólica (mmHg)</Label>
              <Input
                id="bp-diastolic"
                type="number"
                inputMode="numeric"
                placeholder="Ej. 80"
                value={draft.diastolic}
                onChange={(event) => setField("diastolic", event.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingId ? "Guardar cambios" : "Guardar control"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancelar
                </Button>
              )}
            </div>
          </form>
          {formError && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {formError}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-5 p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bp-from">Desde</Label>
                <Input
                  id="bp-from"
                  type="date"
                  max={period.to || undefined}
                  value={period.from}
                  onChange={(event) =>
                    setPeriod((current) => ({ ...current, from: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bp-to">Hasta</Label>
                <Input
                  id="bp-to"
                  type="date"
                  min={period.from || undefined}
                  value={period.to}
                  onChange={(event) =>
                    setPeriod((current) => ({ ...current, to: event.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPeriod({ from: "", to: "" })}
              >
                Ver todo
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={downloadPdf}
              disabled={isBuildingPdf || controls.length === 0}
            >
              {isBuildingPdf ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Descargar PDF
            </Button>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <dt className="text-sm text-slate-600">Promedio del período</dt>
              <dd className="text-2xl font-semibold text-slate-900">
                {formatAverage(summary)}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <dt className="text-sm text-slate-600">Total de controles</dt>
              <dd className="text-2xl font-semibold text-slate-900">{summary.count}</dd>
            </div>
          </dl>

          {isError ? (
            <p role="alert" className="py-8 text-center text-sm text-red-600">
              No se pudieron cargar los controles. Actualizá la página.
            </p>
          ) : isLoading ? (
            <div className="py-10 text-center text-slate-500">
              <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />
              Cargando controles...
            </div>
          ) : controls.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-600">
              No hay controles cargados en este período.
            </p>
          ) : (
            <>
              <BloodPressureChart controls={controls} />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Hora</TableHead>
                    <TableHead className="text-right">Sistólica</TableHead>
                    <TableHead className="text-right">Diastólica</TableHead>
                    <TableHead>Cargó</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {controls.map((control) => (
                    <TableRow key={control.id}>
                      <TableCell>{formatDate(control.date)}</TableCell>
                      <TableCell>{control.time}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {control.systolic}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {control.diastolic}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {control.createdByName ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Corregir el control del ${formatDate(control.date)} ${control.time}`}
                          onClick={() => startEditing(control)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Eliminar el control del ${formatDate(control.date)} ${control.time}`}
                            onClick={() => setToDelete(control)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={Boolean(toDelete)} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este control?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete &&
                `${formatDate(toDelete.date)} ${toDelete.time}: ${toDelete.systolic}/${toDelete.diastolic} mmHg. Deja de contarse en el promedio.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Eliminar control</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
