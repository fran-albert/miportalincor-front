import { getStudyPdf } from "@/api/Study/get-study-pdf.action";
import { TOAST_EVENT, ToastEventDetail } from "@/hooks/Toast/toast-context";
import { StudiesWithURL } from "@/types/Study/Study";

export interface StudyFile {
  id: number;
  /** URL firmada del archivo guardado. */
  fileUrl?: string;
  ultrasoundImages?: StudiesWithURL["ultrasoundImages"];
}

/** El PDF guardado no trae las imágenes: hay que pedirlo armado a la API. */
export const hasSeparateImages = (study: StudyFile) =>
  !!study.fileUrl &&
  !!study.ultrasoundImages?.some((image) => !!image.signedUrl);

const notifyWithoutImages = () =>
  window.dispatchEvent(
    new CustomEvent<ToastEventDetail>(TOAST_EVENT, {
      detail: {
        type: "error",
        title: "Se abrió el informe sin las imágenes",
        description: "Probá de nuevo o miralas desde el botón Imágenes.",
      },
    })
  );

export const viewStudyFile = async (study: StudyFile) => {
  if (!study.fileUrl) return;
  if (!hasSeparateImages(study)) {
    window.open(study.fileUrl, "_blank");
    return;
  }

  // La pestaña se abre en el click: si se abriera después de esperar a la API,
  // el navegador la bloquearía como ventana emergente.
  const tab = window.open("", "_blank");
  if (tab) {
    tab.document.title = "Abriendo estudio";
    tab.document.body.textContent = "Abriendo el informe con las imágenes…";
  }
  let url = study.fileUrl;
  try {
    // No se revoca: la pestaña la usa para imprimir y guardar.
    url = URL.createObjectURL(await getStudyPdf(study.id));
  } catch {
    notifyWithoutImages();
  }
  if (tab) {
    tab.location.href = url;
  }
};

export const downloadStudyFile = async (study: StudyFile, name: string) => {
  if (!study.fileUrl) return;
  if (!hasSeparateImages(study)) {
    window.open(study.fileUrl, "_blank");
    return;
  }

  try {
    const url = URL.createObjectURL(await getStudyPdf(study.id));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name.replace(/[\\/:*?"<>|]+/g, "-").trim()}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch {
    notifyWithoutImages();
    window.open(study.fileUrl, "_blank");
  }
};
