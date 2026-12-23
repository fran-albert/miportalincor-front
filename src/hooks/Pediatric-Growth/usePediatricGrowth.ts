import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  calculateGrowth,
  createGrowthMeasurement,
  deleteGrowthMeasurement,
  getGrowthReference,
  getPatientGrowth,
  updateGrowthMeasurement,
  updateGrowthProfile,
} from "@/api/Pediatric-Growth/pediatric-growth.action";
import { updatePatient } from "@/api/Patient/update-patient.action";
import type {
  CreateGrowthMeasurementDto,
  GrowthCalculationRequest,
  GrowthMeasurementInput,
  GrowthReference,
  GrowthReferenceQuery,
  GrowthSex,
  UpdateGrowthProfileDto,
} from "@/types/Pediatric-Growth/PediatricGrowth";

const QUERY_KEY = "pediatric-growth";

export const usePatientGrowth = (userId: string, reference: GrowthReference) =>
  useQuery({
    queryKey: [QUERY_KEY, userId, reference],
    queryFn: () => getPatientGrowth(userId, reference),
    enabled: Boolean(userId),
    placeholderData: keepPreviousData,
  });

export const useGrowthReference = (query: GrowthReferenceQuery | null) =>
  useQuery({
    queryKey: [QUERY_KEY, "reference", query],
    queryFn: () => getGrowthReference(query as GrowthReferenceQuery),
    enabled: query !== null,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });

/** El percentil al tipear: espera 300 ms sin cambios antes de preguntar. */
export const useGrowthPreview = (request: GrowthCalculationRequest | null) => {
  const [debounced, setDebounced] = useState<GrowthCalculationRequest | null>(request);
  const serialized = JSON.stringify(request);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(request), 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized]);

  return useQuery({
    queryKey: [QUERY_KEY, "calculate", debounced],
    queryFn: () => calculateGrowth(debounced as GrowthCalculationRequest),
    enabled: debounced !== null,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
};

export const usePediatricGrowthMutations = (userId: string) => {
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: [QUERY_KEY, userId] });

  const createMeasurement = useMutation({
    mutationFn: (body: CreateGrowthMeasurementDto) => createGrowthMeasurement(body),
    onSuccess,
  });

  const updateMeasurement = useMutation({
    mutationFn: ({ id, body }: { id: string; body: GrowthMeasurementInput }) =>
      updateGrowthMeasurement(id, body),
    onSuccess,
  });

  const deleteMeasurement = useMutation({
    mutationFn: (id: string) => deleteGrowthMeasurement(id),
    onSuccess,
  });

  const updateProfile = useMutation({
    mutationFn: (body: UpdateGrowthProfileDto) => updateGrowthProfile(userId, body),
    onSuccess,
  });

  return { createMeasurement, updateMeasurement, deleteMeasurement, updateProfile };
};

const STORAGE_PREFIX = "incor:pediatria:referencia:";

/** Cada médico ve la última referencia que eligió (OMS por defecto). */
export const useReferencePreference = (sessionUserId: string | undefined) => {
  const key = `${STORAGE_PREFIX}${sessionUserId ?? "anon"}`;
  const read = (): GrowthReference => {
    try {
      return window.localStorage.getItem(key) === "SAP" ? "SAP" : "WHO";
    } catch {
      return "WHO";
    }
  };
  const [reference, setReference] = useState<GrowthReference>(read);

  useEffect(() => {
    setReference(read());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const choose = (next: GrowthReference) => {
    setReference(next);
    try {
      window.localStorage.setItem(key, next);
    } catch {
      // sin almacenamiento (modo privado): se elige igual para esta sesión
    }
  };

  return [reference, choose] as const;
};

/**
 * El sexo vive en la ficha del paciente (`users.gender`): se guarda con el
 * mismo PUT /patient/:id que usa el perfil, mandando solo ese campo.
 * La API lo permite a Secretaría y Administración.
 */
export const useUpdatePatientSex = (patientId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sex: GrowthSex) =>
      updatePatient(patientId, { gender: sex === "M" ? "Masculino" : "Femenino" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patient"] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
};
