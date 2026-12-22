import { mkdirSync } from "node:fs";
import { expect, Page, Route, test } from "@playwright/test";
import { HC_ORIGIN, fakeJwt, json, loginAs, mockApis } from "./helpers";

/**
 * Pediatría: crecimiento y percentiles, sin backend.
 *
 * Datos ficticios armados sobre el caso del video de bMD (los 7 controles de
 * «Pietro»). Las líneas de referencia salen de valores LMS aproximados de la
 * OMS (varones): sirven para ver la pantalla, no para validar percentiles.
 */

const SHOTS_DIR =
  process.env.PEDIATRIA_SHOTS_DIR ??
  "/private/tmp/claude-501/s/458296241939/scratchpad/pediatria-capturas";

const DOCTOR_ID = "80";
const PATIENT_UUID = "uuid-pietro";
const PATIENT_USER_ID = 9001;
const SLUG = `pietro-desavado-${PATIENT_USER_ID}`;
const BIRTH = "2025-12-07";
const TODAY = new Date("2026-12-17T12:00:00-03:00");

type Reference = "WHO" | "SAP";
type Indicator = "WFA" | "LHFA" | "HCFA" | "BMIFA" | "WFLH";
/** [x (días o cm), L, M, S] */
type Anchor = [number, number, number, number];

const LMS: Record<Indicator, Anchor[]> = {
  WFA: [
    [0, 0.3487, 3.3464, 0.14602], [30, 0.2297, 4.4709, 0.13395], [61, 0.197, 5.5675, 0.12385],
    [91, 0.1738, 6.3762, 0.11727], [122, 0.1553, 7.0023, 0.11316], [152, 0.1395, 7.5105, 0.1108],
    [183, 0.1257, 7.934, 0.10958], [213, 0.1134, 8.297, 0.10902], [244, 0.1021, 8.6151, 0.10882],
    [274, 0.0917, 8.9014, 0.10881], [304, 0.082, 9.1649, 0.10891], [335, 0.073, 9.4122, 0.10906],
    [365, 0.0644, 9.6479, 0.10925], [456, 0.0409, 10.3108, 0.10985], [548, 0.0215, 10.9385, 0.11063],
    [639, 0.0047, 11.5486, 0.11153], [730, -0.0137, 12.1515, 0.11252], [1096, -0.1, 14.3, 0.118],
    [1461, -0.2, 16.3, 0.125], [1826, -0.3, 18.3, 0.13], [3652, -0.8, 31.2, 0.17],
  ],
  LHFA: [
    [0, 1, 49.8842, 0.03795], [30, 1, 54.7244, 0.03557], [61, 1, 58.4249, 0.03424],
    [91, 1, 61.4292, 0.03328], [122, 1, 63.886, 0.03257], [152, 1, 65.9026, 0.03204],
    [183, 1, 67.6236, 0.03165], [274, 1, 72.0, 0.0315], [365, 1, 75.7488, 0.0318],
    [548, 1, 82.2587, 0.0327], [730, 1, 87.8161, 0.0339], [1096, 1, 96.1, 0.0378],
    [1461, 1, 103.3, 0.0398], [1826, 1, 110.0, 0.0405], [3652, 1, 137.8, 0.043],
    [5479, 1, 169.0, 0.043], [6940, 1, 176.5, 0.04],
  ],
  HCFA: [
    [0, 1, 34.4618, 0.03686], [30, 1, 37.2759, 0.03133], [61, 1, 39.1285, 0.02997],
    [91, 1, 40.5135, 0.02918], [122, 1, 41.6317, 0.02868], [183, 1, 43.3306, 0.02789],
    [274, 1, 44.9998, 0.02737], [365, 1, 46.0661, 0.02711], [548, 1, 47.3711, 0.027],
    [730, 1, 48.2515, 0.027], [1096, 1, 49.5, 0.028], [1826, 1, 50.7, 0.029],
  ],
  BMIFA: [
    [0, -0.3053, 13.4069, 0.0956], [30, 0.2708, 14.9441, 0.09027], [61, 0.1118, 16.3195, 0.08677],
    [91, 0.0068, 16.8987, 0.08495], [183, -0.2, 17.2, 0.083], [365, -0.4, 16.9, 0.082],
    [730, -0.6, 16.0, 0.081], [1096, -0.7, 15.6, 0.08], [1826, -0.9, 15.3, 0.08],
    [3652, -1.5, 16.4, 0.12], [5479, -1.3, 19.4, 0.13], [6940, -1.0, 21.9, 0.13],
  ],
  WFLH: [
    [45, -0.35, 2.44, 0.09], [50, -0.35, 3.35, 0.088], [55, -0.35, 4.6, 0.084],
    [60, -0.35, 5.95, 0.081], [65, -0.35, 7.43, 0.08], [70, -0.35, 8.65, 0.079],
    [75, -0.35, 9.65, 0.078], [80, -0.35, 10.67, 0.078], [85, -0.35, 11.73, 0.079],
    [90, -0.35, 12.88, 0.08], [95, -0.35, 14.07, 0.081], [100, -0.35, 15.35, 0.082],
    [110, -0.35, 18.3, 0.086], [120, -0.35, 21.9, 0.09],
  ],
};

const PERCENTILES: Record<Reference, number[]> = {
  WHO: [3, 15, 50, 85, 97],
  SAP: [3, 10, 25, 50, 75, 90, 97],
};

/** La SAP propia solo existe para peso y talla; el resto es la OMS. */
const sourceFor = (reference: Reference, indicator: Indicator): Reference =>
  reference === "SAP" && (indicator === "WFA" || indicator === "LHFA") ? "SAP" : "WHO";

const lmsAt = (indicator: Indicator, x: number, source: Reference): [number, number, number] => {
  const table = LMS[indicator];
  const clamped = Math.min(Math.max(x, table[0][0]), table[table.length - 1][0]);
  let index = table.findIndex((anchor) => anchor[0] >= clamped);
  if (index <= 0) index = 1;
  const [x0, l0, m0, s0] = table[index - 1];
  const [x1, l1, m1, s1] = table[index];
  const t = x1 === x0 ? 0 : (clamped - x0) / (x1 - x0);
  const shift = source === "SAP" ? 1.012 : 1;
  return [l0 + (l1 - l0) * t, (m0 + (m1 - m0) * t) * shift, s0 + (s1 - s0) * t];
};

const valueAt = (l: number, m: number, s: number, z: number) =>
  Math.abs(l) < 1e-6 ? m * Math.exp(s * z) : m * (1 + l * s * z) ** (1 / l);

const zOf = (l: number, m: number, s: number, y: number) =>
  Math.abs(l) < 1e-6 ? Math.log(y / m) / s : ((y / m) ** l - 1) / (l * s);

const normalCdf = (z: number) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
};

const Z_OF_PERCENTILE: Record<number, number> = {
  3: -1.8808, 10: -1.2816, 15: -1.0364, 25: -0.6745, 50: 0,
  75: 0.6745, 85: 1.0364, 90: 1.2816, 97: 1.8808,
};

const result = (indicator: Indicator, x: number, y: number, reference: Reference) => {
  const source = sourceFor(reference, indicator);
  const [l, m, s] = lmsAt(indicator, x, source);
  const z = Math.round(zOf(l, m, s, y) * 100) / 100;
  return { z, percentile: Math.round(normalCdf(z) * 1000) / 10, source };
};

const daysFrom = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

interface RawControl {
  id: string;
  date: string;
  weightKg: number | null;
  heightCm: number | null;
  headCircumferenceCm: number | null;
  heightMode?: "LYING" | "STANDING";
  heartRate?: number | null;
  systolic?: number | null;
  diastolic?: number | null;
  note?: string | null;
}

const indicatorsFor = (control: RawControl, reference: Reference) => {
  const age = daysFrom(BIRTH, control.date);
  const bmi =
    control.weightKg !== null && control.heightCm !== null
      ? control.weightKg / (control.heightCm / 100) ** 2
      : null;
  return {
    ageDays: age,
    correctedAgeDays: null,
    bmi: bmi === null ? null : Math.round(bmi * 10) / 10,
    indicators: {
      ...(control.weightKg !== null && { WFA: result("WFA", age, control.weightKg, reference) }),
      ...(control.heightCm !== null && { LHFA: result("LHFA", age, control.heightCm, reference) }),
      ...(control.headCircumferenceCm !== null && {
        HCFA: result("HCFA", age, control.headCircumferenceCm, reference),
      }),
      ...(bmi !== null && { BMIFA: result("BMIFA", age, bmi, reference) }),
      ...(control.weightKg !== null &&
        control.heightCm !== null && {
          WFLH: result("WFLH", control.heightCm, control.weightKg, reference),
        }),
    },
  };
};

const PIETRO_CONTROLS: RawControl[] = [
  ["2025-12-17", 3.85, 51, 36],
  ["2025-12-31", 4.45, 52, 37],
  ["2026-02-04", 5.6, 56, 39.2],
  ["2026-02-24", 6.15, 59, 40],
  ["2026-06-15", 7.75, 66, 43.5],
  ["2026-08-02", 8.4, 71, 46],
  ["2026-12-10", 8.6, 73, 46.5],
].map(([date, weightKg, heightCm, headCircumferenceCm], index) => ({
  id: `control-${index + 1}`,
  date: date as string,
  weightKg: weightKg as number,
  heightCm: heightCm as number,
  headCircumferenceCm: headCircumferenceCm as number,
}));

const patient = {
  id: PATIENT_UUID,
  userId: PATIENT_USER_ID,
  userName: "60111222",
  dni: "60111222",
  firstName: "Pietro",
  lastName: "Desavado",
  email: "",
  birthDate: `${BIRTH}T00:00:00.000Z`,
  gender: "Masculino",
  phoneNumber: "3410000000",
  phoneNumber2: "",
  photo: "",
  roles: ["Paciente"],
  healthPlans: [],
  address: null,
  registrationSource: "STAFF",
};

interface State {
  controls: RawControl[];
  created: Array<Record<string, unknown>>;
  patientQueries: string[];
}

const setup = async (page: Page): Promise<State> => {
  const state: State = { controls: [...PIETRO_CONTROLS], created: [], patientQueries: [] };
  await page.clock.setFixedTime(TODAY);
  await loginAs(
    page,
    fakeJwt({ id: DOCTOR_ID, roles: ["Medico"], firstName: "Verónica", lastName: "Pediatra" })
  );

  const growth = (reference: Reference) => ({
    patient: { userId: PATIENT_UUID, birthDate: BIRTH, sex: "M" },
    profile: { fatherHeightCm: 178, motherHeightCm: 165, gestationalAgeWeeks: 39, birthWeightKg: 3.6 },
    targetHeight: { cm: 178, minCm: 169.5, maxCm: 186.5 },
    reference,
    measurements: [...state.controls]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((control) => ({
        heightMode: "LYING",
        heartRate: null,
        systolic: null,
        diastolic: null,
        note: null,
        ...control,
        authorUserId: DOCTOR_ID,
        authorName: "Verónica Pediatra",
        ...indicatorsFor(control, reference),
      })),
  });

  const referenceHandler = (route: Route) => {
    const params = new URL(route.request().url()).searchParams;
    const reference = (params.get("reference") ?? "WHO") as Reference;
    const indicator = (params.get("indicator") ?? "WFA") as Indicator;
    const table = LMS[indicator];
    const from = Math.max(Number(params.get("from") ?? 0), table[0][0]);
    const to = Math.min(Number(params.get("to") ?? 730), table[table.length - 1][0]);
    const source = sourceFor(reference, indicator);
    const steps = 90;
    const lines =
      to <= from
        ? []
        : PERCENTILES[reference].map((percentile) => ({
            percentile,
            points: Array.from({ length: steps + 1 }, (_, index) => {
              const x = from + ((to - from) * index) / steps;
              const [l, m, s] = lmsAt(indicator, x, source);
              return {
                x: Math.round(x * 10) / 10,
                y: Math.round(valueAt(l, m, s, Z_OF_PERCENTILE[percentile]) * 100) / 100,
              };
            }),
          }));
    return json(route, {
      reference,
      indicator,
      sex: "M",
      xUnit: indicator === "WFLH" ? "cm" : "days",
      source,
      lines,
    });
  };

  await mockApis(page, {
    [`GET ${HC_ORIGIN}/patient/by-user-id/${PATIENT_USER_ID}`]: (route) => json(route, patient),
    [`GET ${HC_ORIGIN}/patient/${PATIENT_UUID}`]: (route) => json(route, patient),
    [`GET ${HC_ORIGIN}/pediatric-growth/patient/${PATIENT_UUID}`]: (route) => {
      const reference = (new URL(route.request().url()).searchParams.get("reference") ??
        "WHO") as Reference;
      state.patientQueries.push(reference);
      return json(route, growth(reference));
    },
    [`GET ${HC_ORIGIN}/pediatric-growth/reference`]: referenceHandler,
    [`POST ${HC_ORIGIN}/pediatric-growth/calculate`]: (route) => {
      const body = route.request().postDataJSON() as {
        date: string;
        weightKg?: number;
        heightCm?: number;
        headCircumferenceCm?: number;
        reference?: Reference;
      };
      const computed = indicatorsFor(
        {
          id: "preview",
          date: body.date,
          weightKg: body.weightKg ?? null,
          heightCm: body.heightCm ?? null,
          headCircumferenceCm: body.headCircumferenceCm ?? null,
        },
        body.reference ?? "WHO"
      );
      return json(route, computed);
    },
    [`POST ${HC_ORIGIN}/pediatric-growth/measurements`]: (route) => {
      const body = route.request().postDataJSON() as Record<string, unknown> & RawControl;
      state.created.push(body);
      const control: RawControl = {
        id: `control-${state.controls.length + 1}`,
        date: body.date,
        weightKg: body.weightKg ?? null,
        heightCm: body.heightCm ?? null,
        headCircumferenceCm: body.headCircumferenceCm ?? null,
        heightMode: body.heightMode,
      };
      state.controls.push(control);
      return json(
        route,
        {
          ...control,
          authorUserId: DOCTOR_ID,
          authorName: "Verónica Pediatra",
          ...indicatorsFor(control, "WHO"),
          evolutionAdded: body.addToEvolution === true,
        },
        201
      );
    },
  });
  return state;
};

const shot = async (page: Page, name: string, projectName: string, fullPage = true) => {
  mkdirSync(SHOTS_DIR, { recursive: true });
  await page.screenshot({ path: `${SHOTS_DIR}/${name}-${projectName}.png`, fullPage });
};

const curvesCard = (page: Page) =>
  page.locator("div.rounded-xl, div.rounded-lg").filter({
    has: page.getByRole("heading", { name: "Curvas de crecimiento", exact: true }),
  }).last();

test.describe("Pediatría: crecimiento y percentiles", () => {
  test("de la ficha al módulo: tabla, curvas, nuevo control y SAP", async ({ page }, testInfo) => {
    const project = testInfo.project.name;
    const state = await setup(page);

    await page.goto(`/pacientes/${SLUG}`);
    const card = page.getByText("Pediatría — Crecimiento");
    await expect(card).toBeVisible();
    await card.click();

    await expect(page).toHaveURL(new RegExp(`/pacientes/${SLUG}/pediatria$`));
    await expect(page.getByRole("heading", { name: "Pediatría — Crecimiento" })).toBeVisible();
    await expect(page.getByText("12 m 10 d", { exact: true })).toBeVisible();
    await expect(page.getByText(/Talla diana 178 cm/).first()).toBeVisible();

    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(7);
    await expect(rows.first()).toContainText("10/12/2026");
    await expect(rows.first()).toContainText("12 m 3 d");
    await expect(rows.last()).toContainText("10 días");
    await expect(rows.nth(3)).toContainText("2 m 17 d");
    await expect(rows.first()).toContainText(/8,6\s*P\d+/);

    await expect(page.getByRole("img", { name: /Peso para la edad/ })).toBeVisible();
    await expect(page.getByText("Percentiles 3, 15, 50, 85, 97 · OMS")).toBeVisible();
    await page.waitForTimeout(300);
    await shot(page, "01-principal-tabla-y-peso", project);

    // Tooltip sobre el último control (en el celular no hay mouse)
    const dots = page.locator(".recharts-scatter-symbol");
    await expect(dots).toHaveCount(7);
    if (project === "escritorio") {
      await dots.last().hover();
      await expect(page.locator(".recharts-tooltip-wrapper")).toContainText("10/12/2026");
      await curvesCard(page).screenshot({
        path: `${SHOTS_DIR}/02-tooltip-peso-${project}.png`,
      });
    }

    // Curva de talla con talla diana
    await page.getByRole("tab", { name: "Talla", exact: true }).click();
    await page.getByRole("button", { name: "Ver la talla diana (0 a 19 años)" }).click();
    await expect(page.getByText("Talla diana 178 cm").last()).toBeVisible();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    await curvesCard(page).screenshot({
      path: `${SHOTS_DIR}/03-talla-con-talla-diana-${project}.png`,
    });

    // Nuevo control con percentil al tipear
    await page.getByRole("button", { name: "Nuevo control" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("12 m 10 d")).toBeVisible();
    await expect(dialog.getByRole("radio", { name: "Acostado" })).toHaveAttribute("aria-checked", "true");
    await dialog.getByRole("textbox", { name: "Peso" }).fill("9100");
    await expect(dialog.getByTestId("growth-weight-kg")).toHaveText("Son 9,1 kg");
    await dialog.getByRole("textbox", { name: "Talla" }).fill("70");
    await dialog.getByRole("textbox", { name: "Perímetro cefálico" }).fill("46,2");
    await expect(dialog.getByTestId("growth-bmi")).toContainText("18,6 kg/m²");
    await expect(dialog.locator("span.text-orange-600")).toHaveCount(1);
    await expect(dialog.getByText(/^P\d+$/).first()).toBeVisible();
    await expect(dialog.getByTestId("evolution-preview")).toHaveText(
      /^Control \(12 m 10 d\): Peso 9,1 kg \(P\d+\) · Talla 70 cm \(P<1\) · PC 46,2 cm \(P\d+\)$/
    );
    await dialog.getByRole("button", { name: "Más datos" }).click();
    await expect(dialog.getByLabel("Presión máxima")).toBeVisible();
    await dialog.getByLabel("Resto de la consulta").fill("Dieta variada. Gatea, se para.\nCito en 1 mes");
    await shot(page, "04-nuevo-control", project, false);

    await dialog.getByRole("button", { name: "Guardar control" }).click();
    await expect(dialog).toBeHidden();
    expect(state.created).toHaveLength(1);
    expect(state.created[0]).toMatchObject({
      userId: PATIENT_UUID,
      date: "2026-12-17",
      weightKg: 9.1,
      heightCm: 70,
      heightMode: "LYING",
      headCircumferenceCm: 46.2,
      addToEvolution: true,
      evolutionText: "Dieta variada. Gatea, se para.\nCito en 1 mes",
    });
    await expect(rows).toHaveCount(8);
    await expect(page.getByText(/Se agregó a la evolución el control del 17\/12\/2026/)).toBeVisible();

    // SAP: líneas 3-10-25-50-75-90-97 y se recuerda por médico
    await page.getByRole("tab", { name: "Peso", exact: true }).click();
    await page.getByRole("radio", { name: "SAP" }).click();
    await expect(page.getByText("Percentiles 3, 10, 25, 50, 75, 90, 97 · SAP")).toBeVisible();
    expect(state.patientQueries).toContain("SAP");
    await page.waitForTimeout(300);
    await shot(page, "05-vista-sap", project);

    await page.getByRole("tab", { name: "Cabeza", exact: true }).click();
    await expect(page.getByText("referencia OMS", { exact: true })).toBeVisible();
    await page.waitForTimeout(300);
    await curvesCard(page).screenshot({ path: `${SHOTS_DIR}/06-sap-pc-referencia-oms-${project}.png` });

    const saved = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      `incor:pediatria:referencia:${DOCTOR_ID}`
    );
    expect(saved).toBe("SAP");
    await page.reload();
    await expect(page.getByRole("radio", { name: "SAP" })).toHaveAttribute("aria-checked", "true");

    // Puntaje Z en la tabla
    await page.getByRole("radio", { name: "Puntaje Z" }).click();
    await expect(rows.first()).toContainText(/z [−+]?\d/);

    // Borrar pide confirmación con el diálogo del portal
    await page.getByRole("button", { name: "Acciones del control del 10/12/2026" }).filter({ visible: true }).click();
    await page.getByRole("menuitem", { name: "Eliminar" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("¿Eliminar este control?");
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByRole("alertdialog")).toBeHidden();
  });

  test("la tarjeta no aparece con 19 años o más", async ({ page }) => {
    await setup(page);
    await page.route(`${HC_ORIGIN}/patient/by-user-id/${PATIENT_USER_ID}`, (route) =>
      json(route, { ...patient, birthDate: "2007-12-17T00:00:00.000Z" })
    );
    await page.goto(`/pacientes/${SLUG}`);
    await expect(page.getByText("Control de Presión")).toBeVisible();
    await expect(page.getByText("Pediatría — Crecimiento")).toHaveCount(0);
  });
});
