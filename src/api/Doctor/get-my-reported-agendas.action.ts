import { apiTurnos } from "@/services/axiosConfig";

/** Agenda de equipo (sin médico propio) que el médico logueado informa. */
export interface ReportedAgenda {
  doctorId: number;
  name: string;
}

export const getMyReportedAgendas = async (): Promise<ReportedAgenda[]> => {
  const { data } = await apiTurnos.get<ReportedAgenda[]>(
    "/doctors/me/reported-agendas",
  );
  return data;
};
