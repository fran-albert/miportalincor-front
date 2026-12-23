import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  Gauge,
  Loader2,
  Ruler,
  Scale,
  ScanFace,
  Weight,
  X,
  type LucideIcon,
} from "lucide-react";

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getGrowthReference } from "@/api/Pediatric-Growth/pediatric-growth.action";
import {
  useGrowthReference,
  usePatientGrowth,
  usePediatricGrowthMutations,
  useReferencePreference,
  useUpdatePatientSex,
} from "@/hooks/Pediatric-Growth/usePediatricGrowth";
import { useToastContext } from "@/hooks/Toast/toast-context";
import type {
  GrowthIndicator,
  GrowthMeasurement,
  GrowthReference,
  GrowthReferenceQuery,
  GrowthSex,
  HeightMode,
  UpdateGrowthProfileDto,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import { BirthDataDialog } from "./BirthDataDialog";
import { visibleLines, type XDomain } from "./chart.utils";
import { GrowthChart } from "./GrowthChart";
import type { GrowthPdfChart } from "./GrowthPdf";
import { GrowthEmptyState, GrowthSummary } from "./GrowthSummary";
import {
  AGE_RANGES,
  INDICATORS,
  ageRangeDays,
  apiErrorMessage,
  correctedBirthDate,
  daysBetween,
  defaultAgeRange,
  defaultHeightMode,
  formatCm,
  formatCorrectedAge,
  formatDate,
  formatKg,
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
  sessionName: string | null;
  isDoctor: boolean;
  isSecretary: boolean;
  isAdmin: boolean;
}

const SEX_OPTIONS: { value: GrowthSex; label: string }[] = [
  { value: "M", label: "Varón" },
  { value: "F", label: "Mujer" },
];

const REFERENCES: { value: GrowthReference; label: string }[] = [
  { value: "WHO", label: "OMS" },
  { value: "SAP", label: "SAP" },
];

const MODES: { value: ValueMode; label: string }[] = [
  { value: "percentile", label: "Percentil" },
  { value: "z", label: "Puntaje Z" },
];

const TAB_ICONS: Record<GrowthIndicator, LucideIcon> = {
  WFA: Weight,
  LHFA: Ruler,
  HCFA: ScanFace,
  BMIFA: Gauge,
  WFLH: Scale,
};

const TAB_TRIGGER =
  "-mb-px h-11 gap-2 rounded-none border-b-2 border-transparent bg-transparent px-3 text-sm font-medium text-slate-500 shadow-none hover:text-slate-900 data-[state=active]:border-greenPrimary data-[state=active]:bg-transparent data-[state=active]:text-slate-900 data-[state=active]:shadow-none";

export const PediatricGrowthView = ({
  patientUserId,
  patientName,
  patientSlug,
  fallbackBirthDate,
  fallbackGender,
  sessionUserId,
  sessionName,
  isDoctor,
  isSecretary,
  isAdmin,
}: Props) => {
  const canEditSex = isSecretary || isAdmin;
  const updateSex = useUpdatePatientSex(patientUserId);
  const { showSuccess, showError } = useToastContext();
  const queryClient = useQueryClient();
  const [reference, setReference] = useReferencePreference(sessionUserId);
  const [mode, setMode] = useState<ValueMode>("percentile");
  const [indicator, setIndicator] = useState<GrowthIndicator>("WFA");
  const [chosenRange, setChosenRange] = useState<AgeRange | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<GrowthMeasurement | null>(null);
  const [birthDialogOpen, setBirthDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<GrowthMeasurement | null>(null);
  const [isBuildingPdf, setIsBuildingPdf] = useState(false);
  const [evolutionNotice, setEvolutionNotice] = useState<string | null>(null);

  const { data, isLoading, isError } = usePatientGrowth(patientUserId, reference);
  const { createMeasurement, updateMeasurement, deleteMeasurement, updateProfile } =
    usePediatricGrowthMutations(patientUserId);

  const today = toIsoDate(new Date());
  const birthIso =
    normalizeIsoDate(data?.patient.birthDate) ?? normalizeIsoDate(fallbackBirthDate) ?? today;
  const sex: GrowthSex | null = data ? data.patient.sex : genderToSex(fallbackGender);
  const profile = data?.profile ?? null;
  const gestationalWeeks = profile?.gestationalAgeWeeks ?? null;
  const measurements = useMemo(() => data?.measurements ?? [], [data]);
  const latest = measurements[0] ?? null;
  const targetHeight = data?.targetHeight ?? null;
  const firstName = patientName.split(" ")[0];

  const ageDays = daysBetween(birthIso, today);
  const chartAgeDays =
    isPreterm(gestationalWeeks) && ageDays < TWO_YEARS_DAYS && gestationalWeeks !== null
      ? Math.max(0, daysBetween(correctedBirthDate(birthIso, gestationalWeeks), today))
      : ageDays;
  const range = chosenRange ?? defaultAgeRange(chartAgeDays);
  const lengthMode: HeightMode =
    measurements.find((measurement) => measurement.heightCm !== null)?.heightMode ??
    defaultHeightMode(birthIso, today);

  const domainFor = (target: GrowthIndicator, ageRange: AgeRange): XDomain =>
    target === "WFLH"
      ? { unit: "cm", ...lengthRangeCm(chartAgeDays) }
      : { unit: "days", ...ageRangeDays(ageRange) };

  const queryFor = (target: GrowthIndicator, targetDomain: XDomain, chartSex: GrowthSex): GrowthReferenceQuery => ({
    reference,
    indicator: target,
    sex: chartSex,
    from: targetDomain.from,
    to: targetDomain.to,
    heightMode: target === "WFLH" ? lengthMode : undefined,
  });

  const domain = domainFor(indicator, range);
  const referenceQuery = sex ? queryFor(indicator, domain, sex) : null;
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
  const isAuthor = (measurement: GrowthMeasurement) =>
    String(measurement.authorUserId) === String(sessionUserId);
  const canEdit = (measurement: GrowthMeasurement) => isAdmin || isAuthor(measurement);
  const canDelete = (measurement: GrowthMeasurement) =>
    isAdmin || (isDoctor && isAuthor(measurement));

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const submitMeasurement = async (
    value: ParsedMeasurement,
    addToEvolution: boolean,
    evolutionText?: string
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
          evolutionText,
        });
        showSuccess(
          "Control guardado",
          created.evolutionAdded ? "Se agregó a la evolución." : undefined
        );
        setEvolutionNotice(created.evolutionAdded ? value.date : null);
      }
      setDialogOpen(false);
      setEditing(null);
      return null;
    } catch (error: unknown) {
      return apiErrorMessage(error, "No se pudo guardar el control. Probá de nuevo.");
    }
  };

  const saveSex = async (value: GrowthSex): Promise<string | null> => {
    try {
      await updateSex.mutateAsync(value);
      showSuccess("Sexo guardado en la ficha", sexLabel(value));
      return null;
    } catch (error: unknown) {
      return apiErrorMessage(error, "No se pudo guardar el sexo. Probá de nuevo.");
    }
  };

  const submitProfile = async (
    value: UpdateGrowthProfileDto,
    newSex: GrowthSex | null
  ): Promise<string | null> => {
    try {
      if (newSex) {
        const problem = await saveSex(newSex);
        if (problem) return problem;
      }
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
    profile?.fatherHeightCm && profile?.motherHeightCm
      ? `padres ${formatCm(profile.fatherHeightCm)} y ${formatCm(profile.motherHeightCm)}`
      : profile?.fatherHeightCm
        ? `padre ${formatCm(profile.fatherHeightCm)}`
        : profile?.motherHeightCm
          ? `madre ${formatCm(profile.motherHeightCm)}`
          : null;
  const birthText =
    [
      gestationalWeeks ? `${gestationalWeeks} semanas` : null,
      profile?.birthWeightKg ? `${formatKg(profile.birthWeightKg)} al nacer` : null,
      parentsText,
    ]
      .filter(Boolean)
      .join(" · ") || null;
  const hasBirthData = Boolean(
    profile &&
      (profile.gestationalAgeWeeks || profile.birthWeightKg || profile.fatherHeightCm || profile.motherHeightCm)
  );
  const ageText = formatPediatricAge(birthIso, today);
  const correctedText = formatCorrectedAge(birthIso, today, gestationalWeeks);
  const patientLine = {
    name: patientName,
    sexText: sexLabel(sex),
    ageText,
    correctedText,
    birthIso,
  };

  const pdfChart = (target: GrowthIndicator, targetDomain: XDomain, chartLines: GrowthPdfChart["lines"], source: GrowthReference): GrowthPdfChart => {
    const info = INDICATORS.find((item) => item.value === target) ?? INDICATORS[0];
    return {
      title: info.title,
      unit: info.unit,
      domain: targetDomain,
      lines: chartLines,
      points: patientPoints(measurements, target, birthIso),
      sourceNote: `Percentiles ${chartLines.map((line) => line.percentile).join(", ")} · referencia ${referenceLabel(source)}`,
      showTarget: target === "LHFA" && targetDomain.unit === "days" && targetDomain.to >= 18 * 365,
    };
  };

  const downloadPdf = async (allCharts: boolean) => {
    setIsBuildingPdf(true);
    try {
      const charts: GrowthPdfChart[] = [];
      if (sex && curves) {
        charts.push(pdfChart(indicator, domain, lines, curves.source));
      }
      if (sex && allCharts) {
        for (const item of INDICATORS) {
          if (item.value === indicator) continue;
          const targetDomain = domainFor(item.value, defaultAgeRange(chartAgeDays));
          const query = queryFor(item.value, targetDomain, sex);
          const result = await queryClient.fetchQuery({
            queryKey: ["pediatric-growth", "reference", query],
            queryFn: () => getGrowthReference(query),
            staleTime: Infinity,
          });
          const itemLines = visibleLines(result.lines, targetDomain);
          if (itemLines.some((line) => line.points.length > 1)) {
            charts.push(pdfChart(item.value, targetDomain, itemLines, result.source));
          }
        }
      }
      const { buildGrowthPdf } = await import("./buildGrowthPdf");
      const blob = await buildGrowthPdf({
        patientName,
        sex,
        sexText: sexLabel(sex),
        birthIso,
        ageDays,
        ageText: correctedText ? `${ageText}, corregida ${correctedText}` : ageText,
        referenceText: referenceLabel(reference),
        mode,
        issuedAt: today,
        issuedBy: sessionName,
        measurements,
        targetHeight,
        birthText,
        charts,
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

  if (isLoading) {
    return (
      <Card className="border-slate-200 bg-white">
        <CardContent className="py-16 text-center text-slate-500">
          <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />
          Cargando controles...
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {!sex && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900 sm:flex-row sm:items-center"
        >
          <AlertTriangle className="hidden h-4 w-4 shrink-0 sm:block" />
          <p className="flex-1">
            <span className="font-medium">Falta el sexo del paciente:</span> sin eso no se calculan
            los percentiles.
            {!canEditSex && " Pedile a secretaría que lo cargue en la ficha."}
          </p>
          {canEditSex && (
            <div className="flex items-center gap-2">
              {updateSex.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <SegmentedControl
                label="Sexo del paciente"
                value={null}
                options={SEX_OPTIONS}
                onChange={async (value) => {
                  const problem = await saveSex(value);
                  if (problem) showError("No se pudo guardar", problem);
                }}
                className="bg-white"
              />
            </div>
          )}
        </div>
      )}

      {latest ? (
        <GrowthSummary
          patient={patientLine}
          sex={sex}
          ageDays={chartAgeDays}
          latest={latest}
          mode={mode}
          today={today}
          targetHeight={targetHeight}
          birthText={birthText}
          onNewControl={openNew}
          onEditBirth={() => setBirthDialogOpen(true)}
        />
      ) : (
        <GrowthEmptyState
          patient={patientLine}
          firstName={firstName}
          sex={sex}
          ageDays={chartAgeDays}
          hasBirthData={hasBirthData}
          birthText={birthText}
          onNewControl={openNew}
          onEditBirth={() => setBirthDialogOpen(true)}
        />
      )}

      {evolutionNotice && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-greenPrimary" />
          <p className="flex-1">
            Se agregó a la evolución el control del {formatDate(evolutionNotice)}.{" "}
            {isDoctor && (
              <Link
                to={`/pacientes/${patientSlug}/historia-clinica/evoluciones`}
                className="font-medium text-greenPrimary underline-offset-4 hover:underline"
              >
                Ver evoluciones
              </Link>
            )}
          </p>
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => setEvolutionNotice(null)}
            className="rounded p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {latest && sex && (
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">Referencia</p>
            <SegmentedControl label="Referencia" value={reference} options={REFERENCES} onChange={setReference} />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">Mostrar</p>
            <SegmentedControl label="Mostrar" value={mode} options={MODES} onChange={setMode} />
          </div>
        </div>
      )}

      {latest && sex && (
        <Card className="border-slate-200 bg-white">
          <CardContent className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900">Curvas de crecimiento</h2>
              <div className="flex flex-wrap items-center gap-2">
                {indicator !== "WFLH" && (
                  <Select value={range} onValueChange={(value) => setChosenRange(value as AgeRange)}>
                    <SelectTrigger className="h-9 w-[140px]" aria-label="Rango de edad">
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="outline" className="h-9" disabled={isBuildingPdf}>
                      {isBuildingPdf ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="mr-2 h-4 w-4" />
                      )}
                      PDF
                      <ChevronDown className="ml-1 h-4 w-4 text-slate-400" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => downloadPdf(false)}>
                      Con esta curva
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => downloadPdf(true)}>
                      Con todas las curvas
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <Tabs
              value={indicator}
              onValueChange={(value) => {
                setIndicator(value as GrowthIndicator);
                setChosenRange(null);
              }}
            >
              <TabsList className="flex h-auto w-full justify-start overflow-x-auto rounded-none border-b border-slate-200 bg-transparent p-0">
                {INDICATORS.map((item) => {
                  const Icon = TAB_ICONS[item.value];
                  return (
                    <TabsTrigger key={item.value} value={item.value} className={TAB_TRIGGER}>
                      <Icon className="h-4 w-4" />
                      {item.tab}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-medium text-slate-700">{indicatorInfo.title}</p>
              {indicator === "LHFA" && targetHeight && domain.to < 18 * 365 && (
                <button
                  type="button"
                  className="text-sm font-medium text-greenPrimary underline-offset-4 hover:underline"
                  onClick={() => setChosenRange("0-19")}
                >
                  Ver la talla diana (0 a 19 años)
                </button>
              )}
            </div>

            {lines.length === 0 && !isFetchingCurves ? (
              <p className="py-16 text-center text-sm text-slate-500">
                No hay referencia {referenceLabel(reference)} para este rango.
              </p>
            ) : (
              <GrowthChart
                title={indicatorInfo.title}
                unit={indicatorInfo.unit}
                domain={domain}
                lines={lines}
                points={points}
                mode={mode}
                targetHeight={indicator === "LHFA" ? targetHeight : null}
              />
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-greenPrimary" />
                Controles de {firstName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-orange-600" />
                Fuera de P3–P97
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

      {latest && (
        <Card className="overflow-hidden border-slate-200 bg-white">
          <CardContent className="p-0">
            <div className="px-6 py-5">
              <h2 className="text-lg font-semibold text-slate-900">Controles</h2>
              <p className="text-sm text-slate-500">
                Del más reciente al más antiguo
                {sex ? `, con ${mode === "z" ? "el puntaje Z" : "el percentil"} ${referenceLabel(reference)}` : ""}.
              </p>
            </div>
            <MeasurementsTable
              measurements={measurements}
              birthIso={birthIso}
              mode={mode}
              showIndicators={Boolean(sex)}
              canEdit={canEdit}
              canDelete={canDelete}
              onEdit={(measurement) => {
                setEditing(measurement);
                setDialogOpen(true);
              }}
              onDelete={setToDelete}
            />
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
        canWriteEvolution={isDoctor}
        onSubmit={submitMeasurement}
      />

      <BirthDataDialog
        open={birthDialogOpen}
        onOpenChange={setBirthDialogOpen}
        profile={profile}
        sex={sex}
        canEditSex={canEditSex}
        isSaving={updateProfile.isPending || updateSex.isPending}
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
                    ? `cabeza ${formatCm(toDelete.headCircumferenceCm)}`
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
