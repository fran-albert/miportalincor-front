import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye, FilePenLine, PenLine, RefreshCw, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  addStudyReportAddendum,
  claimOrphanStudy,
  discardStudyReport,
  getMyStudyReports,
  getOrphanStudies,
  getStudyReportTemplates,
  markStudyNoShow,
  previewStudyReport,
  releaseOrphanStudy,
  saveStudyReportDraft,
  signStudyReport,
  splitStudyReport,
} from "@/api/StudyReport/study-report.actions";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/Table/table";
import { PageHeader } from "@/components/PageHeader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StudyReportImagesGallery } from "@/components/StudyReport/StudyReportImagesGallery";
import { applyStudyReportField } from "@/common/helpers/study-report-content";
import { buildTemplateDefaults } from "./template-defaults.helpers";
import {
  MODALITY_LABEL,
  modalityOf,
  templatesForModality,
} from "./study-modality.helpers";
import type {
  StudyReportField,
  StudyReportListItem,
  StudyReportSplitGroup,
  StudyReportTemplate,
} from "@/types/StudyReport/StudyReport.types";
import { StudyReportSplitPanel } from "@/components/StudyReport/StudyReportSplitPanel";
import { OrphanStudiesList } from "@/components/StudyReport/OrphanStudiesList";
import { ClaimOrphanDialog } from "@/components/StudyReport/ClaimOrphanDialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { PillTabsList, PillTabsTrigger } from "@/components/ui/pill-tabs";
import type {
  OrphanStudy,
  StudyReportModality,
} from "@/types/StudyReport/StudyReport.types";

type ModalityFilter = "ALL" | StudyReportModality;
const MODALITY_FILTERS: StudyReportModality[] = ["ECO", "DENSITOMETRIA"];

const reportsQueryKey = ["study-reports", "mine"] as const;
const orphansQueryKey = ["study-reports", "orphans"] as const;
// Appointments avisa a historia en el momento en que recepción pasa a la
// paciente a espera: con la pantalla abierta, el estudio aparece en 15 s.
// Cada 5 s era demasiado: la médica no llegaba a elegir la paciente.
const REPORTS_REFRESH_INTERVAL_MS = 15_000;

// timeZone UTC: la fecha llega como medianoche UTC; sin esto, en UTC-3 se
// muestra el día anterior.
const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("es-AR", { timeZone: "UTC" })
    : "Sin fecha";

interface StudyReportColumnsProps {
  onOpen: (item: StudyReportListItem) => void;
  onSplit: (item: StudyReportListItem) => void;
  onDiscard: (item: StudyReportListItem) => void;
  onRelease: (item: StudyReportListItem) => void;
  onNoShow: (item: StudyReportListItem) => void;
}

const getStudyReportColumns = ({
  onOpen,
  onSplit,
  onDiscard,
  onRelease,
  onNoShow,
}: StudyReportColumnsProps): ColumnDef<StudyReportListItem>[] => [
  {
    accessorKey: "patientName",
    header: "Paciente",
    cell: ({ row }) => (
      <div>
        <p className="font-medium">{row.original.patientName ?? "Sin nombre"}</p>
        <p className="text-muted-foreground">DNI {row.original.patientDni ?? "—"}</p>
      </div>
    ),
  },
  {
    accessorKey: "studyDate",
    header: "Fecha",
    cell: ({ row }) => formatDate(row.original.studyDate),
  },
  {
    accessorKey: "studyType",
    header: "Tipo",
    // Para un informe dividido, el "tipo" es el nombre que le puso la médica
    // (splitLabel); si no está dividido, el subtipo del turno.
    cell: ({ row }) =>
      row.original.splitLabel ??
      row.original.studyType ??
      MODALITY_LABEL[modalityOf(row.original)],
  },
  {
    accessorKey: "state",
    header: "Estado",
    cell: ({ row }) => (
      <div className="flex flex-wrap items-center gap-1.5">
        <span>
          {row.original.state === "SIN_EMPEZAR" ? "Sin empezar" : "Borrador"}
        </span>
        {row.original.claimed && (
          <Badge
            variant="outline"
            className="border-amber-300 bg-amber-50 text-amber-900"
          >
            Reclamado
          </Badge>
        )}
        {row.original.hasImages === false && (
          <Badge
            variant="outline"
            className="border-slate-300 bg-slate-50 text-slate-700"
            title="Se informa igual: las imágenes se suman solas cuando lleguen."
          >
            Sin imágenes
          </Badge>
        )}
      </div>
    ),
  },
  {
    id: "actions",
    header: "",
    meta: { headerClassName: "text-right", cellClassName: "text-right" },
    cell: ({ row }) => (
      <div className="flex flex-wrap justify-end gap-2">
        {row.original.claimed && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onRelease(row.original)}
          >
            No es mío
          </Button>
        )}
        {row.original.state === "SIN_EMPEZAR" &&
          row.original.hasImages === false &&
          !row.original.claimed && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onNoShow(row.original)}
              title="La paciente no vino: el estudio sale de la lista sin informarse"
            >
              No vino
            </Button>
          )}
        {/* Dividir es para el turno de eco con más de un estudio: una
            densitometría es un solo informe. */}
        {row.original.state === "SIN_EMPEZAR" &&
          modalityOf(row.original) === "ECO" && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onSplit(row.original)}
          >
            Dividir
          </Button>
        )}
        {row.original.state === "BORRADOR" && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDiscard(row.original)}
            title="Descartar borrador"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
        <Button size="sm" onClick={() => onOpen(row.original)}>
          <FilePenLine className="mr-2 h-4 w-4" />
          {row.original.state === "SIN_EMPEZAR" ? "Informar" : "Continuar"}
        </Button>
      </div>
    ),
  },
];

interface FieldProps {
  field: StudyReportField;
  value: unknown;
  disabled: boolean;
  onChange: (value: string | number) => void;
}

function Field({ field, value, disabled, onChange }: FieldProps) {
  const stringValue = value === undefined || value === null ? "" : String(value);

  if (field.type === "select") {
    return (
      <label className="grid gap-1.5 text-sm font-medium">
        <span>{field.label}</span>
        <select
          className="h-10 rounded-md border bg-background px-3"
          disabled={disabled}
          value={stringValue}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Seleccionar</option>
          {field.options?.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    );
  }

  if (field.type === "number") {
    return (
      <label className="grid gap-1.5 text-sm font-medium">
        <span>{field.label}</span>
        <Input
          disabled={disabled}
          type="number"
          value={stringValue}
          onChange={(event) => onChange(event.target.valueAsNumber)}
        />
      </label>
    );
  }

  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span>{field.label}</span>
      <Textarea
        className="min-h-28 resize-y"
        disabled={disabled}
        value={stringValue}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

interface EditorProps {
  item: StudyReportListItem;
  templates: StudyReportTemplate[];
  onClose: () => void;
}

function Editor({ item, templates, onClose }: EditorProps) {
  const queryClient = useQueryClient();
  const [report, setReport] = useState(item.report);
  const [templateKey, setTemplateKey] = useState(
    item.report?.templateKey ?? templates[0]?.key ?? "",
  );
  const [content, setContent] = useState<Record<string, unknown>>(
    item.report?.content ?? {},
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [addendum, setAddendum] = useState("");
  const [confirmSignOpen, setConfirmSignOpen] = useState(false);
  const template = useMemo(
    () => templates.find((candidate) => candidate.key === templateKey),
    [templates, templateKey],
  );
  const reportId = report?.id;
  const signed = report?.status === "FIRMADO";

  const discard = useMutation({
    mutationFn: () => {
      if (!reportId) throw new Error("Sin informe para descartar");
      return discardStudyReport(reportId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportsQueryKey });
      toast.success("Borrador descartado");
      onClose();
    },
    onError: () => toast.error("No se pudo descartar el borrador"),
  });

  const handleDiscard = () => {
    if (!reportId) return;
    if (
      window.confirm(
        "¿Descartar este borrador? Se pierde lo escrito y el estudio vuelve a estar sin empezar.",
      )
    ) {
      discard.mutate();
    }
  };

  const save = useMutation({
    mutationFn: () =>
      saveStudyReportDraft(item.sourceInboxItemId, templateKey, content, reportId),
    onSuccess: (next) => {
      setReport(next);
      queryClient.invalidateQueries({ queryKey: reportsQueryKey });
    },
    onError: () => toast.error("No se pudo guardar el borrador"),
  });
  const saveRef = useRef(save);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  useEffect(() => {
    if (!reportId && templateKey && !saveRef.current.isPending) {
      // El backend elige la plantilla por el subtipo del turno y prellena el
      // content con el texto normal: hidratamos el estado local con lo que
      // devuelve para que la médica vea el informe-normal (no campos vacíos).
      void saveRef.current.mutateAsync().then((created) => {
        setTemplateKey(created.templateKey);
        setContent(created.content);
      });
    }
  }, [reportId, templateKey]);

  useEffect(() => {
    if (!reportId || signed || !hasUnsavedChanges) {
      return;
    }

    const timer = window.setTimeout(() => {
      void saveRef.current.mutateAsync();
    }, 900);

    return () => window.clearTimeout(timer);
  }, [content, hasUnsavedChanges, reportId, signed, templateKey]);

  const updateField = (fieldKey: string, value: string | number) => {
    setContent((current) => applyStudyReportField(current, fieldKey, value));
    setHasUnsavedChanges(true);
  };

  // Cambiar de plantilla trae los textos normales de la nueva, no campos
  // vacíos: la médica edita sólo lo patológico (caso multi-tipo, donde elige
  // la plantilla a mano).
  const handleTemplateChange = (nextTemplateKey: string) => {
    const nextTemplate = templates.find(
      (candidate) => candidate.key === nextTemplateKey,
    );
    setTemplateKey(nextTemplateKey);
    setContent(buildTemplateDefaults(nextTemplate));
    setHasUnsavedChanges(true);
  };

  const preview = async () => {
    if (!reportId) {
      return;
    }

    const url = URL.createObjectURL(await previewStudyReport(reportId));
    setPdfUrl(url);
  };

  const sign = async () => {
    if (!reportId) {
      return;
    }

    const next = await signStudyReport(reportId);
    setReport(next);
    queryClient.invalidateQueries({ queryKey: reportsQueryKey });
    toast.success("Informe firmado");
  };

  const addSignedAddendum = async () => {
    if (!reportId) {
      return;
    }

    await addStudyReportAddendum(reportId, addendum);
    setAddendum("");
    toast.success("Adenda firmada");
  };

  return (
    <div className="fixed inset-0 z-50 bg-background">
      <div className="flex h-16 items-center justify-between border-b px-5">
        <div>
          <p className="font-semibold">{item.patientName ?? "Paciente sin nombre"}</p>
          <p className="text-sm text-muted-foreground">
            DNI {item.patientDni ?? "—"} · {formatDate(item.studyDate)} ·{" "}
            {item.studyType ?? MODALITY_LABEL[modalityOf(item)]}
          </p>
        </div>
        <div className="flex gap-2">
          {reportId && !signed && (
            <Button
              variant="ghost"
              className="text-rose-700 hover:text-rose-800"
              disabled={discard.isPending}
              onClick={handleDiscard}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Descartar borrador
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            <X className="mr-2 h-4 w-4" />
            Cerrar
          </Button>
        </div>
      </div>

      <div className="grid h-[calc(100vh-4rem)] lg:grid-cols-2">
        <section className="min-h-0 border-r bg-muted/20">
          {reportId ? (
            <StudyReportImagesGallery reportId={reportId} />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
              Preparando el informe y sus imágenes…
            </div>
          )}
        </section>

        <section className="min-h-0 overflow-y-auto p-5">
          <div className="mx-auto max-w-2xl space-y-5">
            {signed ? (
              <>
                <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  Informe firmado. El original quedó cerrado.
                </p>
                <Label htmlFor="adenda">Agregar adenda firmada</Label>
                <Textarea
                  id="adenda"
                  value={addendum}
                  onChange={(event) => setAddendum(event.target.value)}
                />
                <Button disabled={!addendum.trim()} onClick={() => void addSignedAddendum()}>
                  Firmar adenda
                </Button>
              </>
            ) : (
              <>
                <div className="flex items-end gap-3">
                  <label className="grid flex-1 gap-1.5 text-sm font-medium">
                    <span>Plantilla</span>
                    <select
                      className="h-10 rounded-md border bg-background px-3"
                      value={templateKey}
                      onChange={(event) => handleTemplateChange(event.target.value)}
                    >
                      {templates.map((candidate) => (
                        <option key={candidate.key} value={candidate.key}>
                          {candidate.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button
                    disabled={save.isPending || !templateKey}
                    onClick={() => save.mutate()}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    Guardar borrador
                  </Button>
                </div>

                {template?.fields.map((field) => (
                  <Field
                    key={field.key}
                    disabled={false}
                    field={field}
                    value={content[field.key]}
                    onChange={(value) => updateField(field.key, value)}
                  />
                ))}

                <div className="space-y-2 border-t pt-5">
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" disabled={!reportId} onClick={() => void preview()}>
                      <Eye className="mr-2 h-4 w-4" />
                      Previsualizar PDF
                    </Button>
                    <Button
                      disabled={!reportId}
                      onClick={() => setConfirmSignOpen(true)}
                    >
                      <PenLine className="mr-2 h-4 w-4" />
                      Firmar informe
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      <Dialog open={confirmSignOpen} onOpenChange={setConfirmSignOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>¿Firmar el informe?</DialogTitle>
            <DialogDescription>
              Se publica firmado en la historia clínica de{" "}
              {item.patientName ?? "el paciente"} y no se puede deshacer. Las
              correcciones posteriores se agregan como adenda.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmSignOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                setConfirmSignOpen(false);
                void sign();
              }}
            >
              <PenLine className="mr-2 h-4 w-4" />
              Firmar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pdfUrl)}
        onOpenChange={(open) => {
          if (!open && pdfUrl) {
            URL.revokeObjectURL(pdfUrl);
            setPdfUrl(null);
          }
        }}
      >
        <DialogContent className="h-[95vh] max-w-[95vw] grid-rows-[auto_1fr] gap-3">
          <DialogHeader>
            <DialogTitle>Previsualización del informe final</DialogTitle>
          </DialogHeader>
          {pdfUrl && (
            <iframe
              className="h-full w-full rounded-md border"
              src={pdfUrl}
              title="Previsualización PDF"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function StudyReportsPage() {
  const [active, setActive] = useState<StudyReportListItem | null>(null);
  const [splitItem, setSplitItem] = useState<StudyReportListItem | null>(null);
  const [claimItem, setClaimItem] = useState<OrphanStudy | null>(null);
  const [tab, setTab] = useState<"mine" | "orphans">("mine");
  const [modalityFilter, setModalityFilter] = useState<ModalityFilter>("ALL");
  const queryClient = useQueryClient();
  const reports = useQuery({
    queryKey: reportsQueryKey,
    queryFn: getMyStudyReports,
    refetchInterval: active ? false : REPORTS_REFRESH_INTERVAL_MS,
    // Volver a la pestaña (después de llamar a la paciente en la cola)
    // refresca en el acto, sin esperar el próximo intervalo.
    refetchOnWindowFocus: true,
  });
  // Los estudios que llegaron del ecógrafo sin turno que diga de quién son.
  const orphans = useQuery({
    queryKey: orphansQueryKey,
    queryFn: () => getOrphanStudies(),
  });
  const templates = useQuery({
    queryKey: ["study-reports", "templates"],
    queryFn: getStudyReportTemplates,
    staleTime: Infinity,
  });
  const splitMutation = useMutation({
    mutationFn: (groups: StudyReportSplitGroup[]) => {
      if (!splitItem) throw new Error("No hay un item seleccionado");
      return splitStudyReport(splitItem.sourceInboxItemId, groups);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportsQueryKey });
      setSplitItem(null);
      toast.success("Estudio dividido en informes");
    },
    onError: () => toast.error("No se pudo dividir el estudio"),
  });
  const queue = useMemo(() => reports.data ?? [], [reports.data]);
  const modalityCounts = useMemo(() => {
    const counts: Record<StudyReportModality, number> = {
      ECO: 0,
      DENSITOMETRIA: 0,
    };
    for (const item of queue) counts[modalityOf(item)] += 1;
    return counts;
  }, [queue]);
  // El filtro solo tiene sentido con los dos tipos en la cola; si uno se
  // vacía (se firmó el último), se vuelve a mostrar todo.
  const hasBothModalities =
    modalityCounts.ECO > 0 && modalityCounts.DENSITOMETRIA > 0;
  const activeModality: ModalityFilter = hasBothModalities
    ? modalityFilter
    : "ALL";
  const visibleQueue = useMemo(
    () =>
      activeModality === "ALL"
        ? queue
        : queue.filter((item) => modalityOf(item) === activeModality),
    [queue, activeModality],
  );
  const noShowMutation = useMutation({
    mutationFn: (sourceInboxItemId: string) => markStudyNoShow(sourceInboxItemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportsQueryKey });
      toast.success("El estudio salió de la lista");
    },
    onError: () =>
      toast.error(
        "No se pudo sacar el estudio. Si ya empezaste el informe, descartá el borrador primero.",
      ),
  });
  const discardMutation = useMutation({
    mutationFn: (reportId: string) => discardStudyReport(reportId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportsQueryKey });
      toast.success("Borrador descartado");
    },
    onError: () => toast.error("No se pudo descartar el borrador"),
  });
  // Reclamar y soltar mueven el estudio ENTRE las dos listas, así que las dos
  // se invalidan siempre: si sólo se refrescara una, la otra quedaría
  // mostrando un estudio que ya no le corresponde.
  const invalidateBoth = () => {
    queryClient.invalidateQueries({ queryKey: reportsQueryKey });
    queryClient.invalidateQueries({ queryKey: orphansQueryKey });
  };
  const claimMutation = useMutation({
    mutationFn: (patientUserId: string | undefined) => {
      if (!claimItem) throw new Error("No hay un estudio seleccionado");
      return claimOrphanStudy(claimItem.sourceInboxItemId, patientUserId);
    },
    onSuccess: () => {
      invalidateBoth();
      setClaimItem(null);
      setTab("mine");
      toast.success("El estudio pasó a tus estudios por informar");
    },
    onError: () =>
      toast.error(
        "No se pudo reclamar el estudio. Puede que ya lo haya reclamado otra profesional.",
      ),
  });
  const releaseMutation = useMutation({
    mutationFn: (sourceInboxItemId: string) =>
      releaseOrphanStudy(sourceInboxItemId),
    onSuccess: () => {
      invalidateBoth();
      toast.success("El estudio volvió a la lista de sin asignar");
    },
    onError: () =>
      toast.error(
        "No se pudo soltar el estudio. Si ya tiene un informe firmado, se resuelve por el circuito habitual.",
      ),
  });
  const columns = useMemo(
    () =>
      getStudyReportColumns({
        onOpen: setActive,
        onSplit: setSplitItem,
        onDiscard: (item) => {
          if (!item.report?.id) return;
          if (
            window.confirm(
              "¿Descartar este borrador? Se pierde lo escrito y el estudio vuelve a estar sin empezar.",
            )
          ) {
            discardMutation.mutate(item.report.id);
          }
        },
        onRelease: (item) => {
          if (
            window.confirm(
              "¿Soltar este estudio? Vuelve a la lista de estudios sin asignar y se pierde el borrador que hayas empezado.",
            )
          ) {
            releaseMutation.mutate(item.sourceInboxItemId);
          }
        },
        onNoShow: (item) => {
          if (
            window.confirm(
              `¿${item.patientName ?? "La paciente"} no vino? El estudio sale de tu lista sin informarse.`,
            )
          ) {
            noShowMutation.mutate(item.sourceInboxItemId);
          }
        },
      }),
    [discardMutation, releaseMutation, noShowMutation],
  );

  if (active && templates.data) {
    // Cada estudio ofrece solo los formularios de su modalidad: una
    // densitometría abre con "Informe densito" y nada de ecografía.
    return (
      <Editor
        item={active}
        templates={templatesForModality(templates.data, modalityOf(active))}
        onClose={() => setActive(null)}
      />
    );
  }

  return (
    <>
      <Helmet>
        <title>Mis estudios por informar</title>
      </Helmet>
      <main className="space-y-5 p-4 md:p-6">
        <PageHeader
          breadcrumbItems={[
            { label: "Inicio", href: "/inicio" },
            { label: "Mis estudios por informar" },
          ]}
          title="Mis estudios por informar"
          description="Ecografías y densitometrías listas para informar, con o sin imágenes."
          icon={<FilePenLine className="h-6 w-6" />}
          actions={
            <Button
              variant="outline"
              disabled={reports.isFetching || orphans.isFetching}
              onClick={() => {
                void reports.refetch();
                void orphans.refetch();
              }}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Actualizar
            </Button>
          }
        />

        {reports.isError ? (
          <p className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            El editor no está habilitado para esta médica o no se pudo cargar la cola.
          </p>
        ) : (
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as "mine" | "orphans")}
          >
            <PillTabsList>
              <PillTabsTrigger value="mine">Por informar</PillTabsTrigger>
              <PillTabsTrigger
                value="orphans"
                count={orphans.data?.length ?? 0}
              >
                Sin asignar
              </PillTabsTrigger>
            </PillTabsList>

            <TabsContent value="mine" className="mt-4 space-y-3">
              {hasBothModalities && (
                <div
                  role="group"
                  aria-label="Filtrar por tipo de estudio"
                  className="flex flex-wrap gap-2"
                >
                  <Button
                    size="sm"
                    variant={activeModality === "ALL" ? "default" : "outline"}
                    aria-pressed={activeModality === "ALL"}
                    onClick={() => setModalityFilter("ALL")}
                  >
                    Todos ({queue.length})
                  </Button>
                  {MODALITY_FILTERS.map((modality) => (
                    <Button
                      key={modality}
                      size="sm"
                      variant={activeModality === modality ? "default" : "outline"}
                      aria-pressed={activeModality === modality}
                      onClick={() => setModalityFilter(modality)}
                    >
                      {MODALITY_LABEL[modality]} ({modalityCounts[modality]})
                    </Button>
                  ))}
                </div>
              )}
              <div className="overflow-hidden sm:rounded-lg">
                <DataTable
                  columns={columns}
                  data={visibleQueue}
                  getRowId={(row) =>
                    `${row.sourceInboxItemId}-${row.report?.id ?? "new"}`
                  }
                  canAddUser={false}
                  isLoading={reports.isLoading}
                  // Solo la primera carga muestra filas grises: en el refresco
                  // de fondo la tabla reemplazaba la lista y volvía arriba.
                  isFetching={reports.isFetching && !reports.data}
                  showDataOnEmptySearch={true}
                />
              </div>
            </TabsContent>

            <TabsContent value="orphans" className="mt-4 space-y-3">
              <p className="text-sm text-muted-foreground">
                Estudios que llegaron del ecógrafo sin turno cargado, así que no
                aparecen en la cola de nadie. Si reconocés uno como tuyo,
                reclamalo.
              </p>
              {orphans.isError ? (
                <p className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                  No se pudo cargar la lista de estudios sin asignar.
                </p>
              ) : (
                <OrphanStudiesList
                  studies={orphans.data ?? []}
                  isLoading={orphans.isLoading}
                  onClaim={setClaimItem}
                />
              )}
            </TabsContent>
          </Tabs>
        )}
      </main>
      <Dialog
        open={Boolean(claimItem)}
        onOpenChange={(open) => {
          if (!open && !claimMutation.isPending) setClaimItem(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>¿Este estudio es tuyo?</DialogTitle>
            <DialogDescription>
              Mirá las imágenes antes de confirmar: estos estudios llegaron sin
              datos de quién los hizo.
            </DialogDescription>
          </DialogHeader>
          {claimItem && (
            <ClaimOrphanDialog
              study={claimItem}
              isPending={claimMutation.isPending}
              onConfirm={(patientUserId) => claimMutation.mutate(patientUserId)}
              onCancel={() => setClaimItem(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(splitItem)}
        onOpenChange={(open) => {
          if (!open && !splitMutation.isPending) setSplitItem(null);
        }}
      >
        <DialogContent className="flex max-h-[90vh] max-w-5xl flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>Dividir estudio en informes</DialogTitle>
          </DialogHeader>
          {splitItem && templates.data && (
            <StudyReportSplitPanel
              itemId={splitItem.sourceInboxItemId}
              templates={templatesForModality(templates.data, "ECO")}
              isPending={splitMutation.isPending}
              onConfirm={(groups) => splitMutation.mutate(groups)}
              onCancel={() => setSplitItem(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
