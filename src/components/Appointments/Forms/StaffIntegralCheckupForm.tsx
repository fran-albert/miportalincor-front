import { useMemo, useState } from "react";
import { HeartPulse, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useStaffIntegralAvailableDays } from "@/hooks/Appointments";
import { useDoctors } from "@/hooks/Doctor/useDoctors";
import { formatDoctorName } from "@/common/helpers/helpers";
import { integralStaffMomentsInOrder } from "@/common/helpers/integral-checkup-moments";
import type { IntegralCheckupSlot } from "@/types/Appointment/Appointment";
import { IntegralCheckupDayPicker } from "../IntegralCheckupDayPicker";
import type { StaffIntegralAppointmentRequest } from "@/api/Appointments/integral-checkup.action";
import { PatientSelectWithGuestOption } from "../Select/PatientSelectWithGuestOption";
import { GuestPatientFields } from "./GuestPatientFields";
import {
  EMPTY_GUEST_CONTACT,
  isGuestContactComplete,
  type GuestContact,
} from "./guest-contact";

/**
 * El alta del **control ginecológico integral** por secretaría.
 *
 * Es el mismo alta que usa la paciente en su portal —el backend tiene un solo
 * camino para crear el control— con un solo agregado: de qué paciente es. Lo
 * que la secretaria elige es **paciente y día**; las horas no se eligen.
 *
 * 🔴 Las dos horas y las dos profesionales las manda el backend, ya resueltas
 * al circuito activo. Acá no se calcula ninguna: si el front las cableara,
 * mentiría el día que la clínica invierta el orden del control (y ya lo
 * invirtió una vez). Lo único que hace esta pantalla es ordenarlas por hora y
 * mostrarlas antes de confirmar.
 */

export interface StaffIntegralCheckupFormProps {
  onSubmit: (data: StaffIntegralAppointmentRequest) => Promise<void>;
  isLoading?: boolean;
  /** Si se puede dar el control a una paciente sin cuenta, como el turno común. */
  allowGuestCreation?: boolean;
  defaultPatient?: {
    userId: number;
    firstName: string;
    lastName: string;
    userName?: string;
  };
}

export const StaffIntegralCheckupForm = ({
  onSubmit,
  isLoading = false,
  defaultPatient,
  allowGuestCreation = false,
}: StaffIntegralCheckupFormProps) => {
  const [patientId, setPatientId] = useState<number | undefined>(
    defaultPatient?.userId,
  );
  const [guestDni, setGuestDni] = useState<string | null>(null);
  const [guest, setGuest] = useState<GuestContact>(EMPTY_GUEST_CONTACT);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const { days, isLoading: loadingDays, isError } =
    useStaffIntegralAvailableDays();
  const { doctors } = useDoctors({ auth: true, fetchDoctors: true });

  const selectedDay: IntegralCheckupSlot | null = useMemo(
    () => days.find((day) => day.date === selectedDate) ?? null,
    [days, selectedDate],
  );

  /** El nombre de una médica sale del padrón de médicos, por su id. */
  const doctorLabel = (doctorId?: number): string => {
    if (!doctorId) return "";
    const doctor = doctors.find(
      (candidate) => Number(candidate.userId) === doctorId,
    );
    return doctor ? formatDoctorName(doctor) : "";
  };

  const moments = selectedDay
    ? integralStaffMomentsInOrder(selectedDay, {
        consultationDoctorLabel: doctorLabel(selectedDay.consultationDoctorId),
        ultrasoundDoctorLabel: doctorLabel(selectedDay.ultrasoundDoctorId),
      })
    : [];

  const hasOwner = guestDni ? isGuestContactComplete(guest) : Boolean(patientId);
  const canSubmit = hasOwner && Boolean(selectedDay) && !isLoading;

  const handleSubmit = async () => {
    if (!hasOwner || !selectedDay) return;
    // Solo de quién es y el día: las horas las pone el backend con la grilla
    // del modo activo, igual que cuando reserva la paciente.
    if (guestDni) {
      await onSubmit({
        date: selectedDay.date,
        documentNumber: guestDni,
        firstName: guest.firstName.trim(),
        lastName: guest.lastName.trim(),
        phone: guest.phone.trim(),
        email: guest.email.trim() || undefined,
      });
      return;
    }
    if (patientId) {
      await onSubmit({ patientId, date: selectedDay.date });
    }
  };

  return (
    <div className="space-y-4">
      {guestDni ? (
        <GuestPatientFields
          documentNumber={guestDni}
          value={guest}
          onChange={setGuest}
          onCancel={() => {
            setGuestDni(null);
            setGuest(EMPTY_GUEST_CONTACT);
          }}
        />
      ) : (
        <div className="space-y-2">
          <Label>Paciente *</Label>
          <PatientSelectWithGuestOption
            value={patientId}
            onValueChange={setPatientId}
            onCreateGuestClick={(documentNumber) => {
              setPatientId(undefined);
              setGuest(EMPTY_GUEST_CONTACT);
              setGuestDni(documentNumber);
            }}
            placeholder="Buscar paciente por DNI..."
            defaultPatient={defaultPatient}
            disabled={!!defaultPatient}
            allowGuestCreation={allowGuestCreation}
          />
        </div>
      )}

      <div className="space-y-2">
        <Label>Día *</Label>
        <IntegralCheckupDayPicker
          days={days}
          isLoading={loadingDays}
          isError={isError}
          selectedDate={selectedDate}
          onSelect={(day) => setSelectedDate(day.date)}
        />
      </div>

      {/* Las dos patas resueltas, antes de confirmar. */}
      {selectedDay && (
        <div className="space-y-2 rounded-lg border border-pink-200 bg-pink-50 p-4">
          <p className="flex items-center gap-1.5 text-sm font-medium text-pink-900">
            <HeartPulse className="h-4 w-4 text-pink-600" />
            Así queda el control
          </p>
          <ol
            aria-label="Así queda el control"
            className="space-y-1 text-sm text-pink-900"
          >
            {moments.map((moment) => (
              <li key={moment.kind}>
                <span className="font-semibold">{moment.hour}</span>{" "}
                {moment.label}
                {moment.doctorLabel ? ` — ${moment.doctorLabel}` : ""}
              </li>
            ))}
          </ol>
          <p className="text-xs text-pink-800">
            Se crean los dos turnos juntos. Si después se cancela o se
            reprograma uno, se mueven los dos.
          </p>
        </div>
      )}

      {/* Fijo abajo: en pantallas bajas el botón queda a la vista mientras se baja. */}
      <div className="sticky bottom-0 flex justify-end border-t bg-background pb-1 pt-3">
        <Button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={!canSubmit}
          className="bg-pink-600 hover:bg-pink-700"
        >
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Dar el control
        </Button>
      </div>
    </div>
  );
};

export default StaffIntegralCheckupForm;
