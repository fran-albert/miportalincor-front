import { describe, expect, it } from "vitest";
import type { BloodPressureControl } from "@/types/BloodPressure/BloodPressure";
import {
  apiErrorMessage,
  chartGeometry,
  chronological,
  defaultPeriod,
  formatAverage,
  formatDate,
  formatPeriod,
  toIsoDate,
  validateReading,
} from "./bloodPressure.utils";

const control = (
  date: string,
  time: string,
  systolic: number,
  diastolic: number
): BloodPressureControl => ({
  id: `${date}-${time}`,
  patientUserId: "p1",
  date,
  time,
  systolic,
  diastolic,
  createdByName: "Enfermería",
});

describe("fechas del control de presión", () => {
  it("usa la fecha local, no la de UTC", () => {
    expect(toIsoDate(new Date(2026, 11, 10, 23, 30))).toBe("2026-12-10");
  });

  it("por defecto toma los últimos tres meses", () => {
    expect(defaultPeriod(new Date(2026, 11, 11))).toEqual({
      from: "2026-09-11",
      to: "2026-12-11",
    });
  });

  it("muestra la fecha como DD/MM/AAAA sin correr el día", () => {
    expect(formatDate("2027-01-05")).toBe("05/01/2027");
  });

  it("describe el período elegido", () => {
    expect(formatPeriod({ from: "2027-01-05", to: "2027-01-28" })).toBe(
      "05/01/2027 al 28/01/2027"
    );
    expect(formatPeriod({ from: "", to: "" })).toBe("todos los controles");
    expect(formatPeriod({ from: "2027-01-05", to: "" })).toBe("desde el 05/01/2027");
  });
});

describe("promedio", () => {
  it("se muestra como sistólica/diastólica", () => {
    expect(formatAverage({ count: 8, avgSystolic: 134, avgDiastolic: 81 })).toBe(
      "134/81 mmHg"
    );
  });

  it("sin controles no inventa un número", () => {
    expect(formatAverage({ count: 0, avgSystolic: null, avgDiastolic: null })).toBe(
      "sin controles"
    );
  });
});

describe("validación antes de guardar", () => {
  const base = { date: "2026-12-10", time: "10:00", systolic: "130", diastolic: "80" };
  const today = "2026-12-11";

  it("acepta una lectura normal", () => {
    expect(validateReading(base, today)).toBeNull();
  });

  it.each([
    [{ ...base, date: "2026-12-12" }, "La fecha no puede ser futura."],
    [{ ...base, date: "" }, "Falta la fecha."],
    [{ ...base, time: "" }, "Falta la hora."],
    [{ ...base, systolic: "" }, "Falta la sistólica."],
    [{ ...base, diastolic: "" }, "Falta la diastólica."],
    [{ ...base, systolic: "400" }, "La sistólica tiene que estar entre 50 y 300 mmHg."],
    [{ ...base, diastolic: "10" }, "La diastólica tiene que estar entre 30 y 200 mmHg."],
    [
      { ...base, systolic: "80", diastolic: "120" },
      "La sistólica tiene que ser mayor que la diastólica.",
    ],
  ])("explica por qué no se puede guardar %#", (draft, message) => {
    expect(validateReading(draft, today)).toBe(message);
  });
});

describe("mensaje de error de la API", () => {
  it("usa el mensaje del servidor, sea texto o lista", () => {
    expect(
      apiErrorMessage({ response: { data: { message: "La fecha no puede ser futura" } } }, "x")
    ).toBe("La fecha no puede ser futura");
    expect(apiErrorMessage({ response: { data: { message: ["a", "b"] } } }, "x")).toBe("a b");
  });

  it("cae al texto por defecto", () => {
    expect(apiErrorMessage(new Error("boom"), "No se pudo guardar.")).toBe(
      "No se pudo guardar."
    );
  });
});

describe("gráfico de evolución", () => {
  const controls = [
    control("2027-01-12", "10:00", 138, 82),
    control("2027-01-05", "10:00", 145, 90),
    control("2027-01-07", "10:15", 140, 85),
  ];

  it("ordena del más viejo al más nuevo", () => {
    expect(chronological(controls).map((c) => c.date)).toEqual([
      "2027-01-05",
      "2027-01-07",
      "2027-01-12",
    ]);
  });

  it("reparte los puntos a lo ancho y pone la sistólica arriba de la diastólica", () => {
    const { points, ticks } = chartGeometry(controls, 400, 200);

    expect(points.map((point) => point.x)).toEqual([0, 200, 400]);
    expect(points.map((point) => point.label)).toEqual(["05/01", "07/01", "12/01"]);
    for (const point of points) {
      expect(point.systolicY).toBeLessThan(point.diastolicY);
      expect(point.systolicY).toBeGreaterThanOrEqual(0);
      expect(point.diastolicY).toBeLessThanOrEqual(200);
    }
    expect(ticks[0].value).toBe(70);
    expect(ticks[ticks.length - 1].value).toBe(150);
  });

  it("con un solo control lo centra y sin controles no dibuja nada", () => {
    expect(chartGeometry([controls[0]], 400, 200).points[0].x).toBe(200);
    expect(chartGeometry([], 400, 200)).toEqual({ points: [], ticks: [] });
  });
});
