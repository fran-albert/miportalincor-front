import { describe, expect, it } from "vitest";
import { getPendingAppointmentNearby, withArticle } from "./pendingAppointmentNearby";

const pendingAppointment = {
  id: 321,
  date: "2027-03-08",
  hour: "09:00",
  canReschedule: true,
};
const apiError = (data: unknown) => ({ response: { status: 409, data } });

describe("getPendingAppointmentNearby", () => {
  it("devuelve el turno que frenó la reserva", () => {
    expect(
      getPendingAppointmentNearby(
        apiError({ code: "PENDING_APPOINTMENT_NEARBY", details: { pendingAppointment } }),
      ),
    ).toEqual(pendingAppointment);
  });

  it("es null si falló por otra cosa o falta el turno", () => {
    expect(getPendingAppointmentNearby(new Error("Network Error"))).toBeNull();
    expect(getPendingAppointmentNearby(apiError({ message: "Ocupado" }))).toBeNull();
    expect(
      getPendingAppointmentNearby(apiError({ code: "PENDING_APPOINTMENT_NEARBY" })),
    ).toBeNull();
  });
});

describe("withArticle", () => {
  it.each([
    ["Dra. Prueba", "la Dra. Prueba"],
    ["Dr. Prueba", "el Dr. Prueba"],
    ["Drago Prueba", "Drago Prueba"],
  ])("%s", (name, expected) => expect(withArticle(name)).toBe(expected));
});
