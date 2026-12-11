import { apiIncorHC } from "@/services/axiosConfig";
import type {
  BloodPressureControl,
  BloodPressureList,
  BloodPressurePeriod,
  BloodPressureReading,
} from "@/types/BloodPressure/BloodPressure";

export const getBloodPressureControls = async (
  patientUserId: string,
  period: BloodPressurePeriod
): Promise<BloodPressureList> => {
  const { data } = await apiIncorHC.get<BloodPressureList>(
    `/blood-pressure/user/${patientUserId}`,
    { params: { from: period.from || undefined, to: period.to || undefined } }
  );
  return data;
};

export const createBloodPressureControl = async (
  patientUserId: string,
  reading: BloodPressureReading
): Promise<BloodPressureControl> => {
  const { data } = await apiIncorHC.post<BloodPressureControl>(
    "/blood-pressure",
    { patientUserId, ...reading }
  );
  return data;
};

export const updateBloodPressureControl = async (
  id: string,
  reading: BloodPressureReading
): Promise<BloodPressureControl> => {
  const { data } = await apiIncorHC.put<BloodPressureControl>(
    `/blood-pressure/${id}`,
    reading
  );
  return data;
};

export const deleteBloodPressureControl = async (id: string): Promise<void> => {
  await apiIncorHC.delete(`/blood-pressure/${id}`);
};
