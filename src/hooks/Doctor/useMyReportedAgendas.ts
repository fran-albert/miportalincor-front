import { useQuery } from "@tanstack/react-query";
import {
  getMyReportedAgendas,
  type ReportedAgenda,
} from "@/api/Doctor/get-my-reported-agendas.action";

interface UseMyReportedAgendasOptions {
  enabled?: boolean;
}

/**
 * Agendas de equipo (ej. densitometría) que el médico logueado informa y ve
 * junto a la suya. Si la consulta falla, el médico sigue viendo solo su agenda.
 */
export const useMyReportedAgendas = ({
  enabled = true,
}: UseMyReportedAgendasOptions = {}) => {
  const query = useQuery<ReportedAgenda[]>({
    queryKey: ["myReportedAgendas"],
    queryFn: getMyReportedAgendas,
    staleTime: 1000 * 60 * 30,
    retry: 1,
    enabled,
  });

  return { reportedAgendas: query.data ?? [] };
};
