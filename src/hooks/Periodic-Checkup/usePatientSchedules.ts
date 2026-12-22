import { useQuery } from "@tanstack/react-query";
import { getPatientCheckupCompletions, getPatientSchedules } from "@/api/Periodic-Checkup";

export const usePatientSchedules = (patientId: number | string | undefined) => {
  const numericPatientId = patientId ? Number(patientId) : undefined;

  const query = useQuery({
    queryKey: ['patient-checkup-schedules', numericPatientId],
    queryFn: () => getPatientSchedules(numericPatientId!),
    enabled: !!numericPatientId && !isNaN(numericPatientId),
    staleTime: 1000 * 60, // 1 minute
  });

  return {
    schedules: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};

// Cuelga de la misma clave que los chequeos: completar o eliminar refresca los dos
export const usePatientCheckupCompletions = (patientId: number | undefined) => {
  const query = useQuery({
    queryKey: ['patient-checkup-schedules', patientId, 'completions'],
    queryFn: () => getPatientCheckupCompletions(patientId!),
    enabled: !!patientId,
    staleTime: 1000 * 60, // 1 minute
  });

  return {
    completions: query.data ?? [],
    isError: query.isError,
  };
};
