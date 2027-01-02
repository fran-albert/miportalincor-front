/** El turno que el paciente ya tiene, según el 409 de la API de turnos. */
export interface PendingAppointmentNearby {
  id: number;
  date: string; // yyyy-MM-dd
  hour: string; // HH:mm
  canReschedule: boolean;
}

/** El turno pendiente que frenó la reserva, o null si falló por otra cosa. */
export const getPendingAppointmentNearby = (
  error: unknown,
): PendingAppointmentNearby | null => {
  const data = (
    error as {
      response?: {
        data?: {
          code?: string;
          details?: { pendingAppointment?: Partial<PendingAppointmentNearby> };
        };
      };
    }
  )?.response?.data;
  const pending = data?.details?.pendingAppointment;

  if (
    data?.code !== "PENDING_APPOINTMENT_NEARBY" ||
    typeof pending?.id !== "number" ||
    typeof pending.date !== "string" ||
    typeof pending.hour !== "string"
  ) {
    return null;
  }

  return {
    id: pending.id,
    date: pending.date,
    hour: pending.hour,
    canReschedule: pending.canReschedule === true,
  };
};

/** "Dra. Pérez" → "la Dra. Pérez". Sin título, el nombre va solo. */
export const withArticle = (name: string): string => {
  if (/^dra\b/i.test(name)) return `la ${name}`;
  if (/^dr\b/i.test(name)) return `el ${name}`;
  return name;
};

/** El mismo WhatsApp que muestra la web de turnos. */
const SECRETARY_WHATSAPP = "543465650200";

/** Abre el WhatsApp de la secretaría con el mensaje ya escrito. */
export const secretaryWhatsappUrl = (message: string): string =>
  `https://wa.me/${SECRETARY_WHATSAPP}?text=${encodeURIComponent(message)}`;
