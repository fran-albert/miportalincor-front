import { expect, Page, test } from "@playwright/test";
import { TURNOS_ORIGIN, fakeJwt, json, loginAs, mockApis } from "./helpers";

// Datos ficticios. El reloj queda fijo para que los días no dependan de hoy.
const NOW = new Date("2027-03-01T10:00:00-03:00");
const PENDING = { id: 321, date: "2027-03-08", hour: "09:00", canReschedule: true };

const secretaryUrl = (request: string) =>
  `https://wa.me/543465650200?text=${encodeURIComponent(
    `Hola, tengo un turno con la Dra. Prueba el lunes 8 de marzo a las 09:00 y ${request}`,
  )}`;

const setup = async (
  page: Page,
  pendingAppointment = PENDING,
  change: { status: number; body: unknown } = { status: 200, body: {} },
) => {
  const changes: unknown[] = [];
  await page.clock.setFixedTime(NOW);
  const token = fakeJwt(
    { id: "501", roles: ["Paciente"], firstName: "Ana", lastName: "Prueba" },
    NOW.getTime(),
  );
  await loginAs(page, token, NOW.getTime());
  await mockApis(page, {
    [`GET ${TURNOS_ORIGIN}/public/specialities`]: (route) =>
      json(route, [{ id: 1, name: "Clínica" }]),
    [`GET ${TURNOS_ORIGIN}/public/doctors/by-speciality/1`]: (route) =>
      json(route, [{ id: 12, name: "Dra. Prueba" }]),
    [`GET ${TURNOS_ORIGIN}/public/available-slots/1`]: (route) =>
      json(route, [{ id: 1, providerId: 12, date: "10-03-2027", time: "10:30" }]),
    [`POST ${TURNOS_ORIGIN}/appointments/patient/request`]: (route) =>
      json(
        route,
        {
          statusCode: 409,
          message: "Ya tenés un turno con este profesional.",
          code: "PENDING_APPOINTMENT_NEARBY",
          details: { pendingAppointment },
        },
        409,
      ),
    [`POST ${TURNOS_ORIGIN}/appointments/patient/321/reschedule`]: (route) => {
      changes.push(route.request().postDataJSON());
      return json(route, change.body, change.status);
    },
  });

  await page.goto("/mis-turnos");
  await page.getByRole("button", { name: "Solicitar Turno" }).first().click();
  await page.locator("#speciality").click();
  await page.getByRole("option", { name: "Clínica" }).click();
  await page.locator("#doctor").click();
  await page.getByRole("option", { name: "Dra. Prueba" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Seleccionar fecha" }).click();
  await page.getByRole("gridcell", { name: "10", exact: true }).click();
  await page.getByRole("button", { name: "10:30" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Confirmar turno" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Ya tenés un turno con la Dra. Prueba");
  return { dialog, changes };
};

test("muestra los dos turnos y cambia el que tenía", async ({ page }, info) => {
  const { dialog, changes } = await setup(page);
  await expect(dialog).toContainText("Lunes 8 de marzo, 09:00 hs");
  await expect(dialog).toContainText("Miércoles 10 de marzo, 10:30 hs");
  await expect(
    dialog.getByRole("link", { name: "comunicate con la secretaría" }),
  ).toHaveAttribute("href", secretaryUrl("necesito sacar otro sin perder ese."));
  await page.screenshot({ path: info.outputPath("aviso.png") });
  await dialog.getByRole("button", { name: "Cambiar mi turno" }).click();
  await expect(page.getByText("Cambiamos tu turno", { exact: true })).toBeVisible();
  await expect(dialog).toHaveCount(0);
  expect(changes).toEqual([{ date: "2027-03-10", hour: "10:30:00" }]);
});

test("si prefiere el que tiene, no cambia nada", async ({ page }) => {
  const { dialog, changes } = await setup(page);
  await dialog.getByRole("button", { name: "Dejar el que tengo" }).click();
  await expect(dialog).toHaveCount(0);
  expect(changes).toEqual([]);
});

test("si el horario se ocupó, avisa y deja elegir otro", async ({ page }) => {
  const { dialog } = await setup(page, PENDING, {
    status: 400,
    body: { message: "Ese horario ya no está disponible." },
  });
  await dialog.getByRole("button", { name: "Cambiar mi turno" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Ese horario ya no está disponible. Seguís con el turno que tenías.",
  );
  await dialog.getByRole("button", { name: "Elegir otro horario" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Elegir fecha y horario")).toBeVisible();
});

test("un turno que no se puede mover deriva a la secretaría", async ({ page }, info) => {
  const { dialog } = await setup(page, { ...PENDING, canReschedule: false });
  await expect(dialog).toContainText("comunicate con la secretaría");
  await expect(dialog.getByRole("button", { name: "Cambiar mi turno" })).toHaveCount(0);
  const link = dialog.getByRole("link", { name: "Escribir a la secretaría" });
  await expect(link).toHaveAttribute("href", secretaryUrl("quiero cambiarlo."));
  await expect(link).toHaveAttribute("target", "_blank");
  await page.screenshot({ path: info.outputPath("secretaria.png") });
  await dialog.getByRole("button", { name: "Entendido" }).click();
  await expect(dialog).toHaveCount(0);
});
