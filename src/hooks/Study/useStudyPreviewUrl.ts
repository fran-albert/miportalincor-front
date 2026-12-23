import { useEffect, useState } from "react";
import { getStudyPdf } from "@/api/Study/get-study-pdf.action";
import { hasSeparateImages, StudyFile } from "@/utils/studyPdf";

/**
 * URL para previsualizar el archivo de un estudio. Si tiene imágenes aparte,
 * es el PDF armado con ellas; `undefined` mientras se arma. Si falla, queda el
 * archivo guardado.
 */
export const useStudyPreviewUrl = (study: StudyFile | null) => {
  const studyId = study?.id;
  const fileUrl = study?.fileUrl;
  const needsImages = !!study && hasSeparateImages(study);
  const [built, setBuilt] = useState<{ id: number; url: string } | null>(null);

  useEffect(() => {
    if (!needsImages || studyId === undefined || !fileUrl) return;
    let cancelled = false;
    let objectUrl: string | undefined;

    getStudyPdf(studyId)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setBuilt({ id: studyId, url: objectUrl });
      })
      .catch(() => {
        if (!cancelled) setBuilt({ id: studyId, url: fileUrl });
      });

    return () => {
      cancelled = true;
      setBuilt(null);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [needsImages, studyId, fileUrl]);

  if (!needsImages) return fileUrl;
  return built && built.id === studyId ? built.url : undefined;
};
