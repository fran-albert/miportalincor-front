import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { StaffIntegralCheckupForm } from "./StaffIntegralCheckupForm";
import type { IntegralCheckupSlot } from "@/types/Appointment/Appointment";

/**
 * Lo que la secretaria ve antes de confirmar el control.
 *
 * 🔴 La invariante que estos tests protegen: **el front no calcula ni cablea
 * las horas**. Las dos patas salen tal cual del backend, ya resueltas al modo
 * activo del switch, y la pantalla las ordena por hora. Cuando el circuito se
 * invierta del lado del servidor —ya pasó una vez—, esta pantalla tiene que
 * seguirlo sin tocarle una línea. Por eso el mismo test corre con los dos
 * juegos de horas y en ninguno hay una bandera de modo.
 */

const VIEJO: IntegralCheckupSlot = {
  date: "2027-03-10",
  consultationHour: "10:20",
  ultrasoundHour: "10:05",
  consultationDoctorId: 388,
  ultrasoundDoctorId: 176,
  ultrasoundLabel: "Ecografía Ginecológica, Ecografía Mamaria",
};

const NUEVO: IntegralCheckupSlot = {
  date: "2027-03-10",
  consultationHour: "10:20",
  ultrasoundHour: "10:40",
  consultationDoctorId: 388,
  ultrasoundDoctorId: 176,
  ultrasoundPublicLabel: "Ecografía",
  ultrasoundLabel: "Ecografía",
};

const days = vi.fn<() => IntegralCheckupSlot[]>(() => [NUEVO]);

vi.mock("@/hooks/Appointments", () => ({
  useStaffIntegralAvailableDays: () => ({
    days: days(),
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/Doctor/useDoctors", () => ({
  useDoctors: () => ({
    doctors: [
      { userId: 388, firstName: "Victoria", lastName: "Tudela", gender: "Femenino" },
      { userId: 176, firstName: "Andrea", lastName: "Torri", gender: "Femenino" },
    ],
    isLoading: false,
  }),
}));

/**
 * El buscador de padrón es el que ya usa el alta común y tiene sus propios
 * tests: acá se reemplaza por un botón que elige una paciente, para que el
 * test hable de lo que este formulario agrega.
 */
vi.mock("../Select/PatientSelectWithGuestOption", () => ({
  PatientSelectWithGuestOption: ({
    onValueChange,
    onCreateGuestClick,
    allowGuestCreation,
  }: {
    onValueChange: (patientId: number) => void;
    onCreateGuestClick: (documentNumber: string) => void;
    allowGuestCreation?: boolean;
  }) => (
    <>
      <button type="button" onClick={() => onValueChange(501)}>
        Elegir paciente del padrón
      </button>
      {allowGuestCreation && (
        <button type="button" onClick={() => onCreateGuestClick("40999888")}>
          Crear invitado con DNI 40999888
        </button>
      )}
    </>
  ),
}));

describe("StaffIntegralCheckupForm", () => {
  beforeEach(() => {
    days.mockReturnValue([NUEVO]);
  });

  const renderForm = (onSubmit = vi.fn().mockResolvedValue(undefined)) => {
    render(<StaffIntegralCheckupForm onSubmit={onSubmit} />);
    return onSubmit;
  };

  const elegirDiaYPaciente = async () => {
    const user = userEvent.setup();
    await user.click(screen.getByText("Elegir paciente del padrón"));
    await user.click(screen.getByRole("button", { name: /10 de marzo/i }));
    return user;
  };

  /**
   * Lo que pidió Francisco el 19/08: que las fechas **indiquen el horario de
   * la consulta y el horario de la ecografía**, sin tener que elegir una para
   * enterarse. Las dos horas las manda el backend, ya resueltas al modo
   * activo; acá se ordenan por reloj y se muestran.
   */
  it("cada fecha indica el horario de la consulta y el de la ecografía", async () => {
    renderForm();

    const dia = await screen.findByRole("button", { name: /10 de marzo/i });

    expect(dia).toHaveTextContent("Consulta 10:20 hs");
    expect(dia).toHaveTextContent("Ecografía 10:40 hs");
  });

  it("las horas de la fecha también salen del backend: si se invierten, las sigue", async () => {
    days.mockReturnValue([VIEJO]);
    renderForm();

    const dia = await screen.findByRole("button", { name: /10 de marzo/i });

    // El circuito viejo pone la eco antes: la fecha lo dice en ese orden sin
    // que el front sepa en qué modo está.
    expect(dia).toHaveTextContent("Ecografía 10:05 hs · Consulta 10:20 hs");
  });

  it("muestra las dos patas resueltas, con hora y médica de cada una", async () => {
    renderForm();
    await elegirDiaYPaciente();

    const resumen = await screen.findByRole("list", {
      name: /así queda el control/i,
    });
    const momentos = screen.getAllByRole("listitem");

    expect(resumen).toBeInTheDocument();
    expect(momentos).toHaveLength(2);
    expect(momentos[0]).toHaveTextContent("10:20");
    expect(momentos[0]).toHaveTextContent("Tudela");
    expect(momentos[1]).toHaveTextContent("10:40");
    expect(momentos[1]).toHaveTextContent("Torri");
  });

  it("si el backend invierte el orden, la pantalla lo sigue", async () => {
    // Exactamente el mismo componente, el mismo recorrido: lo único que cambia
    // es lo que manda el servidor.
    days.mockReturnValue([VIEJO]);
    renderForm();
    await elegirDiaYPaciente();

    const momentos = await screen.findAllByRole("listitem");

    expect(momentos[0]).toHaveTextContent("10:05");
    expect(momentos[0]).toHaveTextContent("Torri");
    expect(momentos[1]).toHaveTextContent("10:20");
    expect(momentos[1]).toHaveTextContent("Tudela");
  });

  it("le muestra el nombre REAL de la eco, no el público", async () => {
    days.mockReturnValue([VIEJO]);
    renderForm();
    await elegirDiaYPaciente();

    expect(
      await screen.findByText(/Ecografía Ginecológica, Ecografía Mamaria/),
    ).toBeInTheDocument();
  });

  it("al confirmar manda la paciente y el día, nunca las horas", async () => {
    const onSubmit = renderForm();
    const user = await elegirDiaYPaciente();

    await user.click(screen.getByRole("button", { name: /dar el control/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        patientId: 501,
        date: "2027-03-10",
      });
    });
  });

  it("no deja confirmar sin paciente", async () => {
    renderForm();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /10 de marzo/i }));

    expect(
      screen.getByRole("button", { name: /dar el control/i }),
    ).toBeDisabled();
  });

  it("no deja confirmar sin día", async () => {
    renderForm();
    const user = userEvent.setup();
    await user.click(screen.getByText("Elegir paciente del padrón"));

    expect(
      screen.getByRole("button", { name: /dar el control/i }),
    ).toBeDisabled();
  });

  describe("a una invitada", () => {
    it("sin permiso no se ofrece crear invitada", () => {
      renderForm();
      expect(
        screen.queryByText("Crear invitado con DNI 40999888"),
      ).not.toBeInTheDocument();
    });

    it("pide los datos de contacto y manda DNI y contacto, sin paciente", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      render(<StaffIntegralCheckupForm onSubmit={onSubmit} allowGuestCreation />);
      const user = userEvent.setup();

      await user.click(screen.getByText("Crear invitado con DNI 40999888"));
      expect(screen.getByText("DNI: 40999888")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /10 de marzo/i }));

      const dar = screen.getByRole("button", { name: /dar el control/i });
      expect(dar).toBeDisabled();

      await user.type(screen.getByLabelText("Nombre *"), "Lucía");
      await user.type(screen.getByLabelText("Apellido *"), "Invitada");
      expect(dar).toBeDisabled();
      await user.type(screen.getByLabelText("Telefono *"), "3415550000");
      expect(dar).toBeEnabled();

      await user.click(dar);
      expect(onSubmit).toHaveBeenCalledWith({
        date: NUEVO.date,
        documentNumber: "40999888",
        firstName: "Lucía",
        lastName: "Invitada",
        phone: "3415550000",
        email: undefined,
      });
    });

    it("cancelar vuelve al buscador del padrón", async () => {
      render(<StaffIntegralCheckupForm onSubmit={vi.fn()} allowGuestCreation />);
      const user = userEvent.setup();

      await user.click(screen.getByText("Crear invitado con DNI 40999888"));
      await user.click(screen.getByRole("button", { name: /cancelar/i }));

      expect(screen.getByText("Elegir paciente del padrón")).toBeInTheDocument();
    });
  });
});
