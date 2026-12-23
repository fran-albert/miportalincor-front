import { apiIncorHC } from "@/services/axiosConfig";

/** PDF del estudio: el informe firmado y, a continuación, sus imágenes. */
export const getStudyPdf = async (studyId: number | string): Promise<Blob> => {
  const { data } = await apiIncorHC.get<Blob>(`/study/${studyId}/pdf`, {
    responseType: "blob",
  });
  return data;
};
