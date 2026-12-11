import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createBloodPressureControl,
  deleteBloodPressureControl,
  getBloodPressureControls,
  updateBloodPressureControl,
} from "@/api/BloodPressure/blood-pressure.action";
import type {
  BloodPressurePeriod,
  BloodPressureReading,
} from "@/types/BloodPressure/BloodPressure";

const QUERY_KEY = "blood-pressure-controls";

export const useBloodPressureControls = (
  patientUserId: string,
  period: BloodPressurePeriod
) =>
  useQuery({
    queryKey: [QUERY_KEY, patientUserId, period.from, period.to],
    queryFn: () => getBloodPressureControls(patientUserId, period),
    enabled: Boolean(patientUserId),
    placeholderData: (previous) => previous,
  });

export const useBloodPressureMutations = (patientUserId: string) => {
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: [QUERY_KEY, patientUserId] });

  const createControl = useMutation({
    mutationFn: (reading: BloodPressureReading) =>
      createBloodPressureControl(patientUserId, reading),
    onSuccess,
  });

  const updateControl = useMutation({
    mutationFn: ({ id, reading }: { id: string; reading: BloodPressureReading }) =>
      updateBloodPressureControl(id, reading),
    onSuccess,
  });

  const deleteControl = useMutation({
    mutationFn: (id: string) => deleteBloodPressureControl(id),
    onSuccess,
  });

  return { createControl, updateControl, deleteControl };
};
