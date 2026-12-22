export interface CheckupType {
  id: number;
  name: string;
  description?: string;
  specialityId?: number;
  specialityName?: string;
  frequencyMonths: number;
  reminderDays: number[];
  isActive: boolean;
}

export interface PatientCheckupSchedule {
  id: number;
  patientId: number;
  checkupTypeId: number;
  doctorId?: number;
  lastCheckupDate?: string;
  nextDueDate: string;
  frequencyMonths: number;
  remindersSent: number[];
  notes?: string;
  isActive: boolean;
  checkupType?: CheckupType;
  /** true si ya hay un turno de la especialidad cerca de la fecha del control */
  hasUpcomingAppointment?: boolean;
}

/** Un control que ya se hizo. Queda aunque se elimine el chequeo programado */
export interface CheckupCompletion {
  id: number;
  checkupTypeId: number;
  checkupTypeName?: string;
  completedDate: string;
  source: "manual" | "appointment" | "migrated";
  notes?: string;
}

export interface CreateCheckupTypeDto {
  name: string;
  description?: string;
  specialityId?: number;
  specialityName?: string;
  frequencyMonths: number;
  reminderDays?: number[];
  isActive?: boolean;
}

export interface UpdateCheckupTypeDto {
  name?: string;
  description?: string;
  specialityId?: number;
  specialityName?: string;
  frequencyMonths?: number;
  reminderDays?: number[];
  isActive?: boolean;
}

export interface CreatePatientScheduleDto {
  patientId: number;
  checkupTypeId: number;
  doctorId?: number;
  lastCheckupDate?: string;
  nextDueDate?: string;
  notes?: string;
}

export interface UpdatePatientScheduleDto {
  doctorId?: number;
  lastCheckupDate?: string;
  nextDueDate?: string;
  notes?: string;
  isActive?: boolean;
}

export interface CompleteCheckupDto {
  completedDate: string;
  /** Fecha del próximo chequeo (elegida manualmente por el médico) */
  nextDueDate: string;
  notes?: string;
}
