import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Download, Loader2, Plus } from "lucide-react";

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
import { PillTabsList, PillTabsTrigger } from "@/components/ui/pill-tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import {
  useGrowthReference,
  usePatientGrowth,
  usePediatricGrowthMutations,
  useReferencePreference,
} from "@/hooks/Pediatric-Growth/usePediatricGrowth";
import { useToastContext } from "@/hooks/Toast/toast-context";
import type {
  GrowthIndicator,
  GrowthMeasurement,
  GrowthReference,
  GrowthReferenceQuery,
  UpdateGrowthProfileDto,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import { BirthDataDialog } from "./BirthDataDialog";
import { visibleLines, type XDomain } from "./chart.utils";
import { GrowthChart } from "./GrowthChart";
import {
  AGE_RANGES,
  INDICATORS,
  ageRangeDays,
  apiErrorMessage,
  correctedBirthDate,
  daysBetween,
  defaultAgeRange,
  formatCm,
  formatCorrectedAge,
  formatDate,
  formatKg,
  formatNumber,
  formatPediatricAge,
  genderToSex,
  isPreterm,
  lengthRangeCm,
  normalizeIsoDate,
  patientPoints,
  referenceLabel,
  sexLabel,
  toIsoDate,
  TWO_YEARS_DAYS,
  type AgeRange,
  type ParsedMeasurement,
  type ValueMode,
} from "./growth.utils";
import { MeasurementDialog } from "./MeasurementDialog";
import { MeasurementsTable } from "./MeasurementsTable";
import { SegmentedControl } from "./SegmentedControl";

interface Props {
  patientUserId: string;
  patientName: string;
  patientSlug: string;
  /** Del paciente del portal, por si la API todavía no los mandó. */
  fallbackBirthDate: unknown;
  fallbackGender: string | null | undefined;
  sessionUserId: string | undefined;
  isDoctor: boolean;
  isAdmin: boolean;
}

const REFERENCES: { value: GrowthReference; label: string }[] = [
  { value: "WHO", label: "OMS" },
  { value: "SAP", label: "SAP" },
];

const MODES: { value: ValueMode; label: string }[] = [
  { value: "percentile", label: "Percentil" },
  { value: "z", label: "Puntaje Z" },
];

export const PediatricGrowthView = ({
  patientUserId,
  patientName,
  patientSlug,
  fallbackBirthDate,
  fallbackGender,
  sessionUserId,
  isDoctor,
  isAdmin,
}: Props) => {
  const { showSuccess, showError } = useToastContext();
  const [reference, setReference] = useReferencePreference(sessionUserId);
  const [mode, setMode] = useState<ValueMode>("percentile");
  const [indicator, setIndicator] = useState<GrowthIndicator>("WFA");
  const [chosenRange, setChosenRange] = useState<AgeRange | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<GrowthMeasurement | null>(null);
  const [birthDialogOpen, setBirthDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<GrowthMeasurement | null>(null);
  const [isBuildingPdf, setIsBuildingPdf] = useState(false);

  const { data, isLoading, isError } = usePatientGrowth(patientUserId, reference);
  const { createMeasurement, updateMeasurement, deleteMeasurement, updateProfile } =
    usePediatricGrowthMutations(patientUserId);

  const today = toIsoDate(new Date());
  const birthIso =
    normalizeIsoDate(data?.patient.birthDate) ?? normalizeIsoDate(fallbackBirthDate) ?? today;
  const sex = data ? data.patient.sex : genderToSex(fallbackGender);
  const profile = data?.profile ?? null;
  const gestationalWeeks = profile?.gestationalAgeWeeks ?? null;
  const measurements = useMemo(() => data?.measurements ?? [], [data]);
  const targetHeight = data?.targetHeight ?? null;

  const ageDays = daysBetween(birthIso, today);
  const chartAgeDays =
    isPreterm(gestationalWeeks) && ageDays < TWO_YEARS_DAYS && gestationalWeeks !== null
      ? Math.max(0, daysBetween(correctedBirthDate(birthIso, gestationalWeeks), today))
      : ageDays;
  const range = chosenRange ?? defaultAgeRange(chartAgeDays);

  const domain: XDomain =
    indicator === "WFLH"
      ? { unit: "cm", ...lengthRangeCm(chartAgeDays) }
      : { unit: "days", ...ageRangeDays(range) };

  const referenceQuery: GrowthReferenceQuery | null = sex
    ? { reference, indicator, sex, from: domain.from, to: domain.to }
    : null;
  const { data: curves, isFetching: isFetchingCurves } = useGrowthReference(referenceQuery);
  const lines = useMemo(
    () => (curves ? visibleLines(curves.lines, domain) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curves, domain.from, domain.to]
  );
  const points = useMemo(
    () => patientPoints(measurements, indicator, birthIso),
    [measurements, indicator, birthIso]
  );
  const indicatorInfo = INDICATORS.find((item) => item.value === indicator) ?? INDICATORS[0];
  const sourceDiffers = Boolean(curves && curves.source !== reference);
  const percentilesText = curves
    ? `Percentiles ${curves.lines.map((line) => line.percentile).join(", ")}`
    : "";

  const isSaving = createMeasurement.isPending || updateMeasurement.isPending;
  const canDelete = (measurement: GrowthMeasurement) =>
    isAdmin || (isDoctor && String(measurement.authorUserId) === String(sessionUserId));

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (measurement: GrowthMeasurement) => {
    setEditing(measurement);
    setDialogOpen(true);
  };

  const submitMeasurement = async (
    value: ParsedMeasurement,
    addToEvolution: boolean
  ): Promise<string | null> => {
    try {
      if (editing) {
        await updateMeasurement.mutateAsync({ id: editing.id, body: value });
        showSuccess("Control corregido");
      } else {
        const created = await createMeasurement.mutateAsync({
          userId: patientUserId,
          ...value,
          addToEvolution,
        });
        showSuccess(
          "Control guardado",
          created.evolutionAdded ? "También quedó en la evolución." : undefined
        );
      }
      setDialogOpen(false);
      setEditing(null);
      return null;
    } catch (error: unknown) {
      return apiErrorMessage(error, "No se pudo guardar el control. Probá de nuevo.");
    }
  };

  const submitProfile = async (value: UpdateGrowthProfileDto): Promise<string | null> => {
    try {
      await updateProfile.mutateAsync(value);
      showSuccess("Datos de nacimiento guardados");
      setBirthDialogOpen(false);
      return null;
    } catch (error: unknown) {
      return apiErrorMessage(error, "No se pudieron guardar los datos. Probá de nuevo.");
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteMeasurement.mutateAsync(toDelete.id);
      showSuccess("Control eliminado");
    } catch (error: unknown) {
      showError("No se pudo eliminar", apiErrorMessage(error, "Probá de nuevo."));
    } finally {
      setToDelete(null);
    }
  };

  const parentsText =
    profile?.fatherHeightCm || profile?.motherHeightCm
      ? [
          profile?.fatherHeightCm ? `Padre ${formatCm(profile.fatherHeightCm)}` : null,
          profile?.motherHeightCm ? `Madre ${formatCm(profile.motherHeightCm)}` : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : null;
  const birthText = [
    gestationalWeeks ? `${gestationalWeeks} semanas` : null,
    profile?.birthWeightKg ? `${formatKg(profile.birthWeightKg)} al nacer` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const ageText = formatPediatricAge(birthIso, today);
  const correctedText = formatCorrectedAge(birthIso, today, gestationalWeeks);
  const targetText = targetHeight
    ? `${formatCm(targetHeight.cm)} (${formatNumber(targetHeight.minCm, 1)} a ${formatCm(targetHeight.maxCm)})`
    : null;

  const downloadPdf = async () => {
    setIsBuildingPdf(true);
    try {
      const { buildGrowthPdf } = await import("./buildGrowthPdf");
      const blob = await buildGrowthPdf({
        patientName,
        sexText: sexLabel(sex),
        birthIso,
        ageText: correctedText ? `${ageText}, corregida ${correctedText}` : ageText,
        referenceText: referenceLabel(reference),
        mode,
        measurements,
        targetHeight,
        parentsText,
        chart:
          sex && curves
            ? {
                title: indicatorInfo.title,
                unit: indicatorInfo.unit,
                domain,
                lines,
                points,
                sourceNote: `${percentilesText} · referencia ${referenceLabel(curves.source)}`,
              }
            : null,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Crecimiento - ${patientName}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      showError("No se pudo generar el PDF", "Probá de nuevo.");
    } finally {
      setIsBuildingPdf(false);
    }
  };

  if (isError) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-red-600" role="alert">
          No se pudieron cargar los controles. Actualizá la página.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="border-slate-200 bg-white">
        <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1.5">
            <p className="text-lg font-semibold text-slate-900">{patientName}</p>
            <p className="text-sm text-slate-700">
              {sexLabel(sex)} · <span className="font-medium">{ageText}</span>
              {correctedText && <span className="text-slate-500"> (corregida {correctedText})</span>}
              <span className="text-slate-500"> · nació el {formatDate(birthIso)}</span>
            </p>
            {(parentsText || birthText || targetText) && (
              <p className="text-sm text-slate-600">
                {[birthText, parentsText].filter(Boolean).join(" · ")}
                {targetText && (
                  <>
                    {(birthText || parentsText) && " · "}
                    <span className="text-slate-900">Talla diana {targetText}</span>
                  </>
                )}
              </p>
            )}
            <button
              type="button"
              onClick={() => setBirthDialogOpen(true)}
              className="text-sm font-medium text-greenPrimary underline-offset-4 hover:underline"
            >
              {profile ? "Editar datos de nacimiento" : "Cargar datos de nacimiento y altura de los padres"}
            </button>
          </div>
          <Button onClick={openNew} size="lg" className="w-full md:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo control
          </Button>
        </CardContent>
      </Card>

      {!sex && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            El paciente no tiene el sexo cargado y sin ese dato no se calculan percentiles ni se
            dibujan las curvas.{" "}
            <Link to={`/pacientes/${patientSlug}/perfil`} className="font-medium underline">
              Cargarlo en el perfil
            </Link>
          </p>
        </div>
      )}

      {sex && (
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            label="Referencia de las curvas"
            value={reference}
            options={REFERENCES}
            onChange={setReference}
          />
          <SegmentedControl label="Mostrar" value={mode} options={MODES} onChange={setMode} />
        </div>
      )}

      <Card className="border-slate-200 bg-white">
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-base font-semibold text-slate-900">Controles</h2>
            <span className="text-sm text-slate-500">
              {measurements.length === 1 ? "1 control" : `${measurements.length} controles`}
            </span>
          </div>
          {isLoading ? (
            <div className="py-10 text-center text-slate-500">
              <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />
              Cargando controles...
            </div>
          ) : measurements.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-600">
              Todavía no hay controles. Cargá el primero con «Nuevo control».
            </p>
          ) : (
            <div className="px-2 pb-2">
              <MeasurementsTable
                measurements={measurements}
                birthIso={birthIso}
                mode={mode}
                showIndicators={Boolean(sex)}
                canDelete={canDelete}
                onEdit={openEdit}
                onDelete={setToDelete}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {sex && (
        <Card className="border-slate-200 bg-white">
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">Curvas</h2>
              <div className="flex flex-wrap items-center gap-2">
                {indicator !== "WFLH" && (
                  <Select value={range} onValueChange={(value) => setChosenRange(value as AgeRange)}>
                    <SelectTrigger className="h-9 w-[150px]" aria-label="Rango de edad">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {AGE_RANGES.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={downloadPdf}
                  disabled={isBuildingPdf || measurements.length === 0}
                >
                  {isBuildingPdf ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="mr-2 h-4 w-4" />
                  )}
                  PDF
                </Button>
              </div>
            </div>

            <Tabs
              value={indicator}
              onValueChange={(value) => {
                setIndicator(value as GrowthIndicator);
                setChosenRange(null);
              }}
            >
              <PillTabsList>
                {INDICATORS.map((item) => (
                  <PillTabsTrigger key={item.value} value={item.value}>
                    {item.tab}
                  </PillTabsTrigger>
                ))}
              </PillTabsList>
            </Tabs>

            {indicator === "LHFA" && targetText && (
              <p className="text-sm text-slate-600">
                <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-greenPrimary/40 align-middle" />
                Talla diana {targetText}
                {domain.to < 18 * 365 && (
                  <>
                    {" · "}
                    <button
                      type="button"
                      className="font-medium text-greenPrimary underline-offset-4 hover:underline"
                      onClick={() => setChosenRange("0-19")}
                    >
                      Ver hasta los 19 años
                    </button>
                  </>
                )}
              </p>
            )}

            {lines.length === 0 && !isFetchingCurves ? (
              <p className="py-16 text-center text-sm text-slate-500">
                No hay referencia {referenceLabel(reference)} para este rango.
              </p>
            ) : (
              <div className={isFetchingCurves && lines.length === 0 ? "opacity-50" : undefined}>
                <GrowthChart
                  title={indicatorInfo.title}
                  unit={indicatorInfo.unit}
                  domain={domain}
                  lines={lines}
                  points={points}
                  mode={mode}
                  targetHeight={indicator === "LHFA" ? targetHeight : null}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-greenPrimary" />
                {patientName.split(" ")[0]}
              </span>
              {percentilesText && (
                <span>
                  {percentilesText} · {referenceLabel(reference)}
                </span>
              )}
              {sourceDiffers && curves && (
                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-slate-600">
                  referencia {referenceLabel(curves.source)}
                </span>
              )}
              {isFetchingCurves && <Loader2 className="h-3 w-3 animate-spin" aria-label="Cargando curvas" />}
            </div>
          </CardContent>
        </Card>
      )}

      <MeasurementDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        userId={patientUserId}
        birthIso={birthIso}
        sex={sex}
        gestationalAgeWeeks={gestationalWeeks}
        reference={reference}
        mode={mode}
        editing={editing}
        isSaving={isSaving}
        onSubmit={submitMeasurement}
      />

      <BirthDataDialog
        open={birthDialogOpen}
        onOpenChange={setBirthDialogOpen}
        profile={profile}
        isSaving={updateProfile.isPending}
        onSubmit={submitProfile}
      />

      <AlertDialog open={Boolean(toDelete)} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este control?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete &&
                `Control del ${formatDate(toDelete.date)}: ${[
                  toDelete.weightKg !== null ? formatKg(toDelete.weightKg) : null,
                  toDelete.heightCm !== null ? formatCm(toDelete.heightCm) : null,
                  toDelete.headCircumferenceCm !== null
                    ? `PC ${formatCm(toDelete.headCircumferenceCm)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}. Deja de verse en la tabla y en las curvas.`}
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
