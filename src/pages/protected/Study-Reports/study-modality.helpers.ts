import type {
  StudyReportModality,
  StudyReportTemplate,
} from "@/types/StudyReport/StudyReport.types";

/** Ausente (API anterior al campo) = ecografía, que es todo lo que había. */
export const modalityOf = (value: {
  modality?: StudyReportModality;
}): StudyReportModality => value.modality ?? "ECO";

/** Cómo se nombra el estudio cuando el turno no trae su tipo. */
export const MODALITY_LABEL: Record<StudyReportModality, string> = {
  ECO: "Ecografía",
  DENSITOMETRIA: "Densitometría",
};

/**
 * Los formularios que se ofrecen para un estudio: solo los de su modalidad.
 * Una densitometría abre con "Informe densito" y ninguna plantilla de
 * ecografía; una ecografía nunca ofrece el informe de densitometría.
 */
export const templatesForModality = (
  templates: StudyReportTemplate[],
  modality: StudyReportModality,
): StudyReportTemplate[] =>
  templates.filter((template) => modalityOf(template) === modality);
