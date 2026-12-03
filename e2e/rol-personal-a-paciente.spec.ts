import { expect, Page, test } from "@playwright/test";
import {
  CITIES_SANTA_FE,
  HC_ORIGIN,
  STATES,
  fakeJwt,
  json,
  loginAs,
  mockApis,
} from "./helpers";

// Datos ficticios: nunca una persona real.
const ROLES = [
  { id: 1, name: "Paciente" },
  { id: 2, name: "Secretaria" },
  { id: 3, name: "Medico" },
  { id: 4, name: "Administrador" },
];

interface FakeUser {
  id: string;
  userId: number;
  userName: string;
  firstName: string;
  lastName: string;
  email: string;
  active: boolean;
  roles: Array<{ id: number; name: string }>;
}

const SECRETARIA: FakeUser = {
  id: "uuid-sec-1",
  userId: 2,
  userName: "30111222",
  firstName: "Jennifer",
  lastName: "Recepcion",
  email: "jennifer@prueba.test",
  active: true,
  roles: [ROLES[1]],
};

const PACIENTE: FakeUser = {
  id: "uuid-pac-1",
  userId: 645,
  userName: "45000001",
  firstName: "Milagros",
  lastName: "Pacientepura",
  email: "milagros@prueba.test",
  active: true,
  roles: [ROLES[0]],
};

interface State {
  staffQueries: Array<Record<string, string>>;
  assignCalls: string[];
  createCalls: Array<Record<string, unknown>>;
  patientRoles: Array<{ id: number; name: string }>;
}

type CreateResponse = { status: number; body: Record<string, unknown> };

const setup = async (
  page: Page,
  createResponse?: CreateResponse
): Promise<State> => {
  const state: State = {
    staffQueries: [],
    assignCalls: [],
    createCalls: [],
    patientRoles: [ROLES[0]],
  };
  await loginAs(
    page,
    fakeJwt({ id: "1", roles: ["Administrador"], firstName: "Incor", lastName: "Admin" })
  );

  const matches = (user: FakeUser, term: string) =>
    `${user.firstName} ${user.lastName} ${user.userName}`
      .toLowerCase()
      .includes(term.toLowerCase());

  await mockApis(page, {
    [`GET ${HC_ORIGIN}/roles`]: (route) => json(route, ROLES),
    [`GET ${HC_ORIGIN}/state`]: (route) => json(route, STATES),
    [`GET ${HC_ORIGIN}/city/by-state/22`]: (route) => json(route, CITIES_SANTA_FE),
    // Imita el contrato de la API: los pacientes solo aparecen con búsqueda
    // e includePatients=true.
    [`GET ${HC_ORIGIN}/users/staff`]: (route) => {
      const query = Object.fromEntries(new URL(route.request().url()).searchParams);
      state.staffQueries.push(query);
      const term = (query.search ?? "").trim();
      const patient = { ...PACIENTE, roles: state.patientRoles };
      const isStaff = state.patientRoles.some((role) => role.id !== 1);
      const pool =
        (term && query.includePatients === "true") || isStaff
          ? [SECRETARIA, patient]
          : [SECRETARIA];
      const data = term ? pool.filter((user) => matches(user, term)) : pool;
      return json(route, { data, total: data.length, page: 1, limit: 20 });
    },
    [`GET ${HC_ORIGIN}/users/${PACIENTE.id}/roles`]: (route) =>
      json(route, state.patientRoles),
    [`GET ${HC_ORIGIN}/users/${SECRETARIA.id}/roles`]: (route) =>
      json(route, SECRETARIA.roles),
    [`POST ${HC_ORIGIN}/users/${PACIENTE.id}/roles/2`]: (route) => {
      state.assignCalls.push(new URL(route.request().url()).pathname);
      state.patientRoles = [ROLES[0], ROLES[1]];
      return json(route, { message: "Rol asignado correctamente" }, 201);
    },
    [`POST ${HC_ORIGIN}/secretaries`]: (route) => {
      state.createCalls.push(route.request().postDataJSON() as Record<string, unknown>);
      const response = createResponse ?? { status: 201, body: { id: "uuid-nueva" } };
      return json(route, response.body, response.status);
    },
  });
  return state;
};

const conflict = (roles: string[]): CreateResponse => ({
  status: 409,
  body: {
    statusCode: 409,
    error: "Conflict",
    message: `Usuario con DNI '${PACIENTE.userName}' ya existe`,
    existingUser: {
      id: PACIENTE.id,
      userName: PACIENTE.userName,
      firstName: PACIENTE.firstName,
      lastName: PACIENTE.lastName,
      roles,
    },
  },
});

const fillSecretaryForm = async (page: Page) => {
  // Se entra desde el listado, como en el uso real: al terminar el formulario
  // vuelve atrás sin recargar la página.
  await page.goto("/secretarias");
  await page.locator('a[href="/secretarias/agregar"]').first().click();
  await expect(page).toHaveURL(/\/secretarias\/agregar$/);
  await page.getByPlaceholder("Ingresar nombre...").fill(PACIENTE.firstName);
  await page.getByPlaceholder("Ingresar apellido...").fill(PACIENTE.lastName);
  await page.getByPlaceholder("Ingresar D.N.I...").fill(PACIENTE.userName);
  await page.getByPlaceholder("DD/MM/AAAA").first().fill("10052003");
  await page.getByText("Seleccione el género..").click();
  await page.getByRole("option", { name: "Femenino" }).click();
  await page.getByText("Seleccione la provincia...").click();
  await page.getByRole("option", { name: "Santa Fe" }).click();
  await page.getByText("Seleccione la localidad...").click();
  await page.getByRole("option", { name: "Firmat" }).click();
};

test.describe("Asignar Roles: darle un rol a quien es solo paciente", () => {
  test("sin buscar se ve solo el personal y no se piden pacientes", async ({ page }) => {
    const state = await setup(page);
    await page.goto("/asignar-roles");

    await expect(page.getByText("Recepcion, Jennifer")).toBeVisible();
    await expect(page.getByText("Pacientepura, Milagros")).toHaveCount(0);
    await expect(page.getByText("búscalo por nombre, apellido o DNI")).toBeVisible();
    expect(state.staffQueries.length).toBeGreaterThan(0);
    for (const query of state.staffQueries) {
      expect(query.includePatients).toBeUndefined();
      expect(query.search).toBeUndefined();
    }
  });

  test("buscando por DNI aparece la paciente y se le asigna Secretaria", async ({ page }) => {
    const state = await setup(page);
    await page.goto("/asignar-roles");
    await expect(page.getByText("Recepcion, Jennifer")).toBeVisible();

    await page
      .getByPlaceholder("Buscar por nombre, apellido o DNI...")
      .fill(PACIENTE.userName);

    const row = page.getByRole("row").filter({ hasText: "Pacientepura, Milagros" });
    await expect(row).toBeVisible();
    await expect(row.getByText("Paciente", { exact: true })).toBeVisible();
    await expect(page.getByText("Recepcion, Jennifer")).toHaveCount(0);
    expect(state.staffQueries.at(-1)).toMatchObject({
      search: PACIENTE.userName,
      includePatients: "true",
    });

    await row.getByRole("button", { name: "Roles" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Paciente")).toBeChecked();
    await expect(dialog.getByLabel("Secretaria")).not.toBeChecked();
    await dialog.getByLabel("Secretaria").click();

    await expect(dialog.getByLabel("Secretaria")).toBeChecked();
    expect(state.assignCalls).toEqual([`/users/${PACIENTE.id}/roles/2`]);
    await expect(page.getByText("Rol asignado", { exact: true }).first()).toBeVisible();

    await dialog.getByRole("button", { name: "Cerrar" }).first().click();
    await expect(row.getByText("Secretaria", { exact: true })).toBeVisible();
  });

  test("buscando por apellido también aparece", async ({ page }) => {
    const state = await setup(page);
    await page.goto("/asignar-roles");
    await page
      .getByPlaceholder("Buscar por nombre, apellido o DNI...")
      .fill("pacientepura");

    await expect(page.getByText("Pacientepura, Milagros")).toBeVisible();
    expect(state.staffQueries.at(-1)).toMatchObject({
      search: "pacientepura",
      includePatients: "true",
    });
  });

  test("al borrar la búsqueda vuelve a verse solo el personal", async ({ page }) => {
    const state = await setup(page);
    await page.goto("/asignar-roles");
    const search = page.getByPlaceholder("Buscar por nombre, apellido o DNI...");
    await search.fill(PACIENTE.userName);
    await expect(page.getByText("Pacientepura, Milagros")).toBeVisible();

    await search.fill("");

    await expect(page.getByText("Recepcion, Jennifer")).toBeVisible();
    await expect(page.getByText("Pacientepura, Milagros")).toHaveCount(0);
    // includePatients solo viaja acompañado de un texto de búsqueda.
    for (const query of state.staffQueries) {
      if (query.includePatients !== undefined) {
        expect(query.search).toBe(PACIENTE.userName);
      }
    }
  });
});

test.describe("Alta de secretaria con un DNI que ya existe", () => {
  test("ofrece darle el rol de secretaria y lo asigna", async ({ page }) => {
    const state = await setup(page, conflict(["Paciente"]));
    await fillSecretaryForm(page);
    await page.getByRole("button", { name: "Confirmar" }).click();

    const dialog = page.getByTestId("existing-user-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Esta persona ya está cargada en Incor")).toBeVisible();
    // Es una oferta, no un error: no aparece ningún aviso rojo.
    await expect(page.getByText("Secretaria ya existe")).toHaveCount(0);
    await expect(page.getByText("Error al crear secretaria")).toHaveCount(0);
    await expect(page.getByText("Creando secretaria...")).toHaveCount(0);
    await expect(dialog.getByText("Pacientepura, Milagros")).toBeVisible();
    await expect(dialog.getByText("45.000.001")).toBeVisible();
    await expect(dialog.getByText("Paciente", { exact: true })).toBeVisible();
    expect(state.createCalls).toHaveLength(1);
    expect(state.createCalls[0]).toMatchObject({ userName: PACIENTE.userName });
    expect(state.assignCalls).toEqual([]);

    await dialog.getByRole("button", { name: "Darle el rol de secretaria" }).click();

    await expect(page.getByText("Rol de secretaria asignado")).toBeVisible();
    expect(state.assignCalls).toEqual([`/users/${PACIENTE.id}/roles/2`]);
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/secretarias$/);
  });

  test("cancelar no asigna nada y deja el formulario como estaba", async ({ page }) => {
    const state = await setup(page, conflict(["Paciente"]));
    await fillSecretaryForm(page);
    await page.getByRole("button", { name: "Confirmar" }).click();

    const dialog = page.getByTestId("existing-user-dialog");
    await dialog.getByRole("button", { name: "Cancelar" }).click();

    await expect(dialog).toHaveCount(0);
    expect(state.assignCalls).toEqual([]);
    await expect(page).toHaveURL(/\/secretarias\/agregar$/);
    await expect(page.getByPlaceholder("Ingresar D.N.I...")).toHaveValue(PACIENTE.userName);
  });

  test("si ya es secretaria lo dice y no ofrece asignar", async ({ page }) => {
    const state = await setup(page, conflict(["Paciente", "Secretaria"]));
    await fillSecretaryForm(page);
    await page.getByRole("button", { name: "Confirmar" }).click();

    const dialog = page.getByTestId("existing-user-dialog");
    await expect(dialog.getByText("Esta persona ya es secretaria")).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Darle el rol de secretaria" })
    ).toHaveCount(0);
    await dialog.getByRole("button", { name: "Cerrar" }).first().click();
    expect(state.assignCalls).toEqual([]);
  });

  test("un 409 sin datos de la persona (email repetido) sigue como antes", async ({ page }) => {
    const state = await setup(page, {
      status: 409,
      body: { statusCode: 409, message: "Ya existe un usuario con el email indicado" },
    });
    await fillSecretaryForm(page);
    await page.getByRole("button", { name: "Confirmar" }).click();

    await expect(page.getByText("Secretaria ya existe")).toBeVisible();
    await expect(page.getByText("Creando secretaria...")).toHaveCount(0);
    await expect(page.getByTestId("existing-user-dialog")).toHaveCount(0);
    expect(state.assignCalls).toEqual([]);
  });

  test("un DNI nuevo se da de alta como siempre", async ({ page }) => {
    const state = await setup(page);
    await fillSecretaryForm(page);
    await page.getByRole("button", { name: "Confirmar" }).click();

    await expect(page.getByText("¡Secretaria creada!")).toBeVisible();
    await expect(page.getByTestId("existing-user-dialog")).toHaveCount(0);
    expect(state.createCalls).toHaveLength(1);
    expect(state.assignCalls).toEqual([]);
  });
});

test.describe("Menú lateral", () => {
  test("el administrador ve Sistema abierto al entrar", async ({ page }) => {
    await setup(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    // Una pantalla que no es de Sistema: antes el grupo arrancaba colapsado.
    await page.goto("/especialidades");

    await expect(page.getByRole("link", { name: "Asignar Roles" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Secretarias" })).toBeVisible();
  });
});
