import { describe, expect, it } from "vitest";
import {
  ageTicks,
  buildEvolutionLine,
  percentileWords,
  defaultAgeRange,
  formatAgeTick,
  formatCorrectedAge,
  formatIndicator,
  formatMeasurementAge,
  formatPediatricAge,
  genderToSex,
  isPediatricPatient,
  parseDecimal,
  parseWeightKg,
  showsBloodPressure,
  validateDraft,
  type MeasurementDraft,
} from "./growth.utils";

const draft = (overrides: Partial<MeasurementDraft> = {}): MeasurementDraft => ({
  date: "2026-02-24",
  weight: "",
  height: "",
  heightMode: "LYING",
  headCircumference: "",
  heartRate: "",
  systolic: "",
  diastolic: "",
  note: "",
  ...overrides,
});

describe("formatPediatricAge", () => {
  it("dice días hasta el mes, meses y días hasta los 2 años y años y meses después", () => {
    expect(formatPediatricAge("2025-12-07", "2025-12-17")).toBe("10 días");
    expect(formatPediatricAge("2025-12-07", "2025-12-08")).toBe("1 día");
    expect(formatPediatricAge("2025-12-07", "2026-02-24")).toBe("2 m 17 d");
    expect(formatPediatricAge("2025-12-07", "2026-12-14")).toBe("12 m 7 d");
    expect(formatPediatricAge("2025-12-07", "2027-12-07")).toBe("2 a");
    expect(formatPediatricAge("2019-03-01", "2026-03-20")).toBe("7 a");
    expect(formatPediatricAge("2022-08-10", "2025-12-15")).toBe("3 a 4 m");
  });

  it("cuenta el mes calendario, no días / 30", () => {
    expect(formatPediatricAge("2026-01-31", "2026-03-01")).toBe("1 m 1 d");
  });
});

describe("edad corregida", () => {
  it("con 32 semanas, a los 4 meses muestra la corregida", () => {
    expect(formatCorrectedAge("2026-01-01", "2026-05-01", 32)).toBe("2 m 5 d");
    expect(formatCorrectedAge("2026-01-01", "2026-05-01", 39)).toBeNull();
    expect(formatCorrectedAge("2023-01-01", "2026-05-01", 32)).toBeNull();
  });

  it("la tabla muestra las dos edades cuando la API manda la corregida", () => {
    expect(
      formatMeasurementAge("2026-01-01", {
        date: "2026-05-01",
        ageDays: 120,
        correctedAgeDays: 64,
      })
    ).toBe("4 m (corregida 2 m 5 d)");
  });
});

describe("parseDecimal", () => {
  it("acepta coma o punto", () => {
    expect(parseDecimal("6,15")).toBe(6.15);
    expect(parseDecimal("6.15")).toBe(6.15);
    expect(parseDecimal(" ")).toBeNull();
    expect(parseDecimal("6,1,5")).toBeNaN();
  });
});

describe("validateDraft", () => {
  it("pide al menos peso, talla o PC", () => {
    expect(validateDraft(draft(), "2025-12-07", "2026-12-17")).toEqual({
      ok: false,
      error: "Cargá al menos el peso, la talla o el perímetro cefálico.",
    });
  });

  it("rechaza valores fuera de rango y fechas imposibles", () => {
    expect(validateDraft(draft({ weight: "615" }), "2025-12-07", "2026-12-17").ok).toBe(false);
    expect(validateDraft(draft({ weight: "6", date: "2027-01-01" }), "2025-12-07", "2026-12-17").ok).toBe(false);
    expect(validateDraft(draft({ weight: "6", date: "2025-11-01" }), "2025-12-07", "2026-12-17").ok).toBe(false);
  });

  it("convierte la coma y manda la posición de la talla solo si hay talla", () => {
    const result = validateDraft(
      draft({ weight: "6,15", headCircumference: "40" }),
      "2025-12-07",
      "2026-12-17"
    );
    expect(result).toEqual({
      ok: true,
      value: {
        date: "2026-02-24",
        weightKg: 6.15,
        heightCm: undefined,
        heightMode: undefined,
        headCircumferenceCm: 40,
        heartRate: undefined,
        systolic: undefined,
        diastolic: undefined,
        note: undefined,
      },
    });
  });

  it("la presión va completa y la máxima mayor que la mínima", () => {
    expect(validateDraft(draft({ weight: "6", systolic: "90" }), "2025-12-07", "2026-12-17").ok).toBe(false);
    expect(
      validateDraft(draft({ weight: "6", systolic: "60", diastolic: "70" }), "2025-12-07", "2026-12-17").ok
    ).toBe(false);
  });
});

describe("percentil y z", () => {
  it("redondea el percentil y escribe la z con coma", () => {
    const result = { z: -1.234, percentile: 10.87, source: "WHO" as const };
    expect(formatIndicator(result, "percentile")).toBe("P11");
    expect(formatIndicator(result, "z")).toBe("z −1,2");
    expect(formatIndicator({ ...result, percentile: 0.4 }, "percentile")).toBe("<P1");
  });
});

describe("curvas", () => {
  it("elige el rango por la edad", () => {
    expect(defaultAgeRange(300)).toBe("0-2");
    expect(defaultAgeRange(900)).toBe("0-5");
    expect(defaultAgeRange(3000)).toBe("5-19");
  });

  it("el eje va en meses hasta los 2 años y en años después", () => {
    const ticks = ageTicks(0, 730);
    expect(ticks.map(formatAgeTick)).toEqual([
      "0 m", "2 m", "4 m", "6 m", "8 m", "10 m", "12 m", "14 m", "16 m", "18 m", "20 m", "22 m",
    ]);
    expect(formatAgeTick(5 * 365.25)).toBe("5 a");
  });
});

describe("tarjeta del módulo", () => {
  it("aparece hasta los 18 años y se va a los 19", () => {
    expect(isPediatricPatient("2008-01-01", "2026-12-17")).toBe(true);
    expect(isPediatricPatient("2007-12-17", "2026-12-17")).toBe(false);
    expect(isPediatricPatient(undefined, "2026-12-17")).toBe(false);
  });

  it("traduce el sexo de texto libre", () => {
    expect(genderToSex("Masculino")).toBe("M");
    expect(genderToSex("femenino")).toBe("F");
    expect(genderToSex("")).toBeNull();
  });
});

describe("línea de la evolución", () => {
  it("replica el formato de la API", () => {
    expect(
      buildEvolutionLine({
        birthIso: "2025-12-07",
        date: "2026-02-24",
        correctedAgeDays: null,
        weightKg: 6.15,
        heightCm: 59,
        headCircumferenceCm: 40,
        bmi: null,
        heartRate: null,
        systolic: null,
        diastolic: null,
        indicators: {
          WFA: { z: 0.1, percentile: 54.2, source: "WHO" },
          LHFA: { z: -0.6, percentile: 26.1, source: "WHO" },
          HCFA: { z: 0, percentile: 50, source: "WHO" },
        },
      })
    ).toBe("Control (2 m 17 d): Peso 6,15 kg (P54) · Talla 59 cm (P26) · PC 40 cm (P50)");
  });

  it("pone la edad corregida y omite lo que no se midió", () => {
    expect(
      buildEvolutionLine({
        birthIso: "2026-01-01",
        date: "2026-01-11",
        correctedAgeDays: 0,
        weightKg: 2.1,
        heightCm: null,
        headCircumferenceCm: null,
        bmi: null,
        heartRate: null,
        systolic: null,
        diastolic: null,
        indicators: { WFA: { z: -2.5, percentile: 0.6, source: "WHO" } },
      })
    ).toBe("Control (10 d, corregida 0 d): Peso 2,1 kg (P<1)");
  });

  it("desde los 2 años suma el IMC, y la FC y la presión si se tomaron", () => {
    expect(
      buildEvolutionLine({
        birthIso: "2021-09-01",
        date: "2026-09-02",
        correctedAgeDays: null,
        weightKg: 16.9,
        heightCm: 110,
        headCircumferenceCm: null,
        bmi: 13.97,
        heartRate: 90,
        systolic: 90,
        diastolic: 60,
        indicators: { BMIFA: { z: -1.1, percentile: 13.6, source: "WHO" } },
      })
    ).toBe("Control (5 a): Peso 16,9 kg · Talla 110 cm · IMC 14 (P14) · FC 90 · TA 90/60");
  });

  it("dice el percentil en palabras", () => {
    expect(percentileWords({ z: -2, percentile: 2.3, source: "WHO" })).toBe("por debajo de lo esperado");
    expect(percentileWords({ z: 0, percentile: 50, source: "WHO" })).toBe("dentro de lo esperado");
    expect(percentileWords({ z: 2, percentile: 97.7, source: "WHO" })).toBe("por encima de lo esperado");
  });
});

describe("peso en gramos", () => {
  it("4 cifras o más son gramos; con coma o menos cifras son kilos", () => {
    expect(parseWeightKg("8240")).toBe(8.24);
    expect(parseWeightKg("9 200")).toBe(9.2);
    expect(parseWeightKg("8,240")).toBe(8.24);
    expect(parseWeightKg("23,300")).toBe(23.3);
    expect(parseWeightKg("35")).toBe(35);
    expect(parseWeightKg("150")).toBe(150);
    expect(parseWeightKg("")).toBeNull();
  });

  it("se guarda en kilos y lo ambiguo se rechaza", () => {
    const result = validateDraft(draft({ weight: "8240" }), "2025-12-07", "2026-03-01");
    expect(result).toMatchObject({ ok: true, value: { weightKg: 8.24 } });
    expect(validateDraft(draft({ weight: "924" }), "2025-12-07", "2026-03-01").ok).toBe(false);
  });
});

describe("presión a la vista", () => {
  it("desde los 3 años", () => {
    expect(showsBloodPressure("2023-12-07", "2026-12-06")).toBe(false);
    expect(showsBloodPressure("2023-12-07", "2026-12-07")).toBe(true);
    expect(showsBloodPressure("2023-12-07", "")).toBe(false);
  });
});
