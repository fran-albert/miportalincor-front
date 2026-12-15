/**
 * DTO para actualizar configuración de reservas de médico
 */
export interface UpdateDoctorBookingSettingsDto {
  allowOnlineBooking?: boolean;
  canSelfManageSchedule?: boolean;
  /** Vacío o null quita el aviso. */
  bookingNotice?: string | null;
}

/**
 * DTO de respuesta de configuración de reservas de médico
 */
export interface DoctorBookingSettingsResponseDto {
  id: number;
  doctorId: number;
  allowOnlineBooking: boolean;
  canSelfManageSchedule: boolean;
  bookingNotice?: string | null;
  createdAt: string;
  updatedAt: string;
}
