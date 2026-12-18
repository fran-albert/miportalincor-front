import { apiIncorHC } from "@/services/axiosConfig";
import type {
  CreateGrowthMeasurementDto,
  CreatedGrowthMeasurement,
  GrowthCalculation,
  GrowthCalculationRequest,
  GrowthMeasurement,
  GrowthMeasurementInput,
  GrowthProfile,
  GrowthReference,
  GrowthReferenceCurves,
  GrowthReferenceQuery,
  PatientGrowth,
  UpdateGrowthProfileDto,
} from "@/types/Pediatric-Growth/PediatricGrowth";

export const getPatientGrowth = async (
  userId: string,
  reference: GrowthReference
): Promise<PatientGrowth> => {
  const { data } = await apiIncorHC.get<PatientGrowth>(
    `/pediatric-growth/patient/${userId}`,
    { params: { reference } }
  );
  return data;
};

export const calculateGrowth = async (
  body: GrowthCalculationRequest
): Promise<GrowthCalculation> => {
  const { data } = await apiIncorHC.post<GrowthCalculation>(
    "/pediatric-growth/calculate",
    body
  );
  return data;
};

export const createGrowthMeasurement = async (
  body: CreateGrowthMeasurementDto
): Promise<CreatedGrowthMeasurement> => {
  const { data } = await apiIncorHC.post<CreatedGrowthMeasurement>(
    "/pediatric-growth/measurements",
    body
  );
  return data;
};

export const updateGrowthMeasurement = async (
  id: string,
  body: GrowthMeasurementInput
): Promise<GrowthMeasurement> => {
  const { data } = await apiIncorHC.put<GrowthMeasurement>(
    `/pediatric-growth/measurements/${id}`,
    body
  );
  return data;
};

export const deleteGrowthMeasurement = async (id: string): Promise<void> => {
  await apiIncorHC.delete(`/pediatric-growth/measurements/${id}`);
};

export const updateGrowthProfile = async (
  userId: string,
  body: UpdateGrowthProfileDto
): Promise<GrowthProfile> => {
  const { data } = await apiIncorHC.put<GrowthProfile>(
    `/pediatric-growth/profile/${userId}`,
    body
  );
  return data;
};

export const getGrowthReference = async (
  query: GrowthReferenceQuery
): Promise<GrowthReferenceCurves> => {
  const { data } = await apiIncorHC.get<GrowthReferenceCurves>(
    "/pediatric-growth/reference",
    { params: query }
  );
  return data;
};
