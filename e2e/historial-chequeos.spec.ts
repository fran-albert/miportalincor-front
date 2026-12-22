import { expect, Page, test } from "@playwright/test";
import { HC_ORIGIN, TURNOS_ORIGIN, fakeJwt, json, loginAs, mockApis } from "./helpers";

// Datos ficticios: nunca un paciente real.
const PATIENT_ID = 501;
const CARDIO = {
  id: 1,
  name: "Control Cardiovascular",
  specialityName: "Cardiología",
  frequencyMonths: 6,
  reminderDays: [30],
  isActive: true,
};

interface Completion {
  id: number;
  checkupTypeId: number;
  checkupTypeName: string;
  completedDate: string;
  source: string;
  notes?: string;
}

const setup = async (page: Page) => {
  const state = {
    schedule: {
      id: 10,
      patientId: PATIENT_ID,
      checkupTypeId: CARDIO.id,
      lastCheckupDate: "2026-06-10",
      nextDueDate: "2026-12-01",
      frequencyMonths: 6,
      remindersSent: [],
      isActive: true,
      checkupType: CARDIO,
    } as Record<string, unknown> | null,
    completions: [
      { id: 1, checkupTypeId: 1, checkupTypeName: CARDIO.name, completedDate: "2026-06-10", source: "manual" },
    ] as Completion[],
    assigned: 0,
  };
  const base = `${TURNOS_ORIGIN}/periodic-checkup`;

  await loginAs(page, fakeJwt({ id: "77", roles: ["Medico"], firstName: "Ana", lastName: "Prueba" }));
  await mockApis(page, {
    [`GET ${HC_ORIGIN}/patient/by-user-id/${PATIENT_ID}`]: (route) =>
      json(route, { id: "uuid-501", userId: PATIENT_ID, firstName: "Paciente", lastName: "Ficticio" }),
    [`GET ${base}/types/active`]: (route) => json(route, [CARDIO]),
    [`GET ${base}/patient/${PATIENT_ID}`]: (route) =>
      json(route, state.schedule ? [state.schedule] : []),
    [`GET ${base}/patient/${PATIENT_ID}/completions`]: (route) => json(route, state.completions),
    [`POST ${base}/patient/assign`]: (route) => {
      state.assigned += 1;
      return json(route, {}, 201);
    },
    [`PATCH ${base}/schedule/10`]: (route) => {
      state.schedule = { ...state.schedule, ...route.request().postDataJSON() };
      return json(route, state.schedule);
    },
    [`PATCH ${base}/schedule/10/complete`]: (route) => {
      const { completedDate, nextDueDate } = route.request().postDataJSON();
      state.schedule = { ...state.schedule, lastCheckupDate: completedDate, nextDueDate };
      state.completions = [
        { id: 2, checkupTypeId: 1, checkupTypeName: CARDIO.name, completedDate, source: "manual" },
        ...state.completions,
      ];
      return json(route, state.schedule);
    },
    [`DELETE ${base}/schedule/10`]: (route) => {
      state.schedule = null;
      return route.fulfill({ status: 204 });
    },
  });
  await page.goto(`/pacientes/paciente-ficticio-${PATIENT_ID}/chequeos-periodicos`);
  await expect(page.getByText("Controles hechos")).toBeVisible();
  return state;
};

test("completar deja el control de hoy en la lista y julio como próximo", async ({ page }, info) => {
  await setup(page);
  await page.getByRole("button", { name: "Completar", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="date"]').first().fill("2026-12-20");
  await dialog.locator('input[type="date"]').nth(1).fill("2027-07-01");
  await dialog.getByRole("button", { name: "Marcar como Completado" }).click();

  await expect(page.getByRole("listitem").filter({ hasText: "20/12/2026" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "10/06/2026" })).toBeVisible();
  await expect(page.getByText("01/07/2027")).toBeVisible();
  await expect(dialog).toBeHidden();
  await page.screenshot({ path: info.outputPath("historial.png"), fullPage: true });
});

test("agregar un tipo que ya tiene cambia la fecha en vez de trabarse", async ({ page }) => {
  const state = await setup(page);
  await page.getByRole("button", { name: "Agregar Chequeo" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox").nth(0).click();
  await page.getByRole("option", { name: /Control Cardiovascular/ }).click();
  await expect(dialog.getByText(/Ya lo tiene programado para el 01\/12\/2026/)).toBeVisible();
  await dialog.getByRole("combobox").nth(1).click();
  await page.getByRole("option", { name: "Julio" }).click();
  await dialog.getByRole("combobox").nth(2).click();
  await page.getByRole("option").nth(1).click();
  await dialog.getByRole("button", { name: "Cambiar fecha" }).click();

  await expect(dialog).toBeHidden();
  expect(String(state.schedule?.nextDueDate)).toMatch(/-07-01$/);
  expect(state.assigned).toBe(0);
});

test("cambiar fecha y eliminar conservan los controles hechos", async ({ page }) => {
  await setup(page);
  await page.getByRole("button", { name: "Cambiar fecha" }).click();
  await page.getByRole("textbox", { name: "Próximo chequeo" }).fill("2027-08-15");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("15/08/2027")).toBeVisible();

  await page.getByRole("button", { name: "Eliminar chequeo" }).click();
  await page.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(page.getByText("Controles hechos sin próximo programado")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "10/06/2026" })).toBeVisible();
});
