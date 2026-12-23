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

// Datos ficticios: nunca una empresa ni un colaborador real.
const LABORAL = "http://laboral.e2e.test";

const company = {
  id: 1,
  createdAt: "2026-10-01T10:00:00.000Z",
  updatedAt: "2026-10-01T10:00:00.000Z",
  deletedAt: null,
  name: "EMPRESA DE PRUEBA",
  taxId: "20000000001",
  phone: "345",
  email: "empresa@e2e.test",
  addressId: 1,
  addressData: {
    id: 1,
    street: "",
    number: "",
    description: "",
    phoneNumber: "",
    city: CITIES_SANTA_FE[1],
  },
};

const collaborator = {
  id: 1,
  createdAt: "2026-10-01T10:00:00.000Z",
  firstName: "Prueba",
  lastName: "Colaborador",
  slug: "prueba-colaborador-1",
  userName: "90000099",
  birthDate: "06-05-1990",
  gender: "Masculino",
  phone: "3410000000",
  positionJob: "Administración",
  email: null,
  photoUrl: null,
  company,
  addressData: company.addressData,
};

const setup = async (page: Page, roles: string[]) => {
  const patches: Record<string, unknown>[] = [];
  const posts: Record<string, unknown>[] = [];
  const collaboratorPatches: string[] = [];
  await loginAs(
    page,
    fakeJwt({ id: "2", roles, firstName: "Usuario", lastName: "Prueba" })
  );
  await mockApis(page, {
    [`GET ${HC_ORIGIN}/state`]: (route) => json(route, STATES),
    [`GET ${HC_ORIGIN}/city/by-state/22`]: (route) =>
      json(route, CITIES_SANTA_FE),
    [`GET ${LABORAL}/company`]: (route) => json(route, [company]),
    [`GET ${LABORAL}/company/1`]: (route) => json(route, company),
    [`PATCH ${LABORAL}/company/1`]: (route) => {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      patches.push(body);
      return json(route, { ...company, ...body });
    },
    [`POST ${LABORAL}/company`]: (route) => {
      posts.push(route.request().postDataJSON() as Record<string, unknown>);
      return json(route, company, 201);
    },
    [`GET ${LABORAL}/collaborator/1`]: (route) => json(route, collaborator),
    [`PATCH ${LABORAL}/collaborator/1`]: (route) => {
      collaboratorPatches.push(route.request().postData() ?? "");
      return json(route, collaborator);
    },
  });
  return { patches, posts, collaboratorPatches };
};

test("secretaría corrige el CUIT y la ficha lo muestra", async ({ page }) => {
  const { patches } = await setup(page, ["Secretaria", "Laboral"]);
  await page.goto("/incor-laboral/empresas/1");
  await page.getByRole("button", { name: "Editar", exact: true }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Editar Empresa")).toBeVisible();
  const cuit = dialog.getByPlaceholder("30123456789");
  await expect(cuit).toHaveValue("20000000001");
  await expect(dialog.getByPlaceholder("Nombre de la empresa")).toHaveValue(
    "EMPRESA DE PRUEBA"
  );
  await expect(dialog.getByRole("combobox").nth(0)).toHaveText("Santa Fe");
  await expect(dialog.getByRole("combobox").nth(1)).toHaveText("Firmat");

  await cuit.fill("30000000007");
  await dialog.getByRole("button", { name: "Guardar Cambios" }).click();

  await expect(page.getByText("CUIT: 30-00000000-7")).toBeVisible();
  await expect(dialog).toBeHidden();
  expect(patches).toHaveLength(1);
  expect(patches[0]).toMatchObject({
    name: "EMPRESA DE PRUEBA",
    taxId: "30000000007",
    phone: "345",
    email: "empresa@e2e.test",
    addressData: { city: { id: 2200, name: "Firmat", state: { id: 22 } } },
  });
});

test("un médico no ve el botón de editar", async ({ page }) => {
  await setup(page, ["Medico", "Laboral"]);
  await page.goto("/incor-laboral/empresas/1");
  await expect(page.getByText("CUIT: 20-00000000-1")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Editar", exact: true })
  ).toHaveCount(0);
});

test("al editar un colaborador se ve su fecha y se conserva", async ({
  page,
}) => {
  const { collaboratorPatches } = await setup(page, ["Secretaria", "Laboral"]);
  await page.goto("/incor-laboral/colaboradores/prueba-colaborador-1/editar");
  await expect(page.getByPlaceholder("DD/MM/AAAA")).toHaveValue("06/05/1990");

  await page.locator('button[type="submit"]').click();
  await expect.poll(() => collaboratorPatches.length).toBe(1);
  expect(collaboratorPatches[0]).toMatch(/name="birthDate"\s+1990-05-06/);
});

test("el alta de empresa sigue funcionando y pide la ciudad", async ({
  page,
}) => {
  const { posts } = await setup(page, ["Secretaria", "Laboral"]);
  await page.goto("/incor-laboral/empresas");
  await page.getByRole("button", { name: /agregar|nueva/i }).first().click();

  const dialog = page.getByRole("dialog");
  await dialog.getByPlaceholder("Nombre de la empresa").fill("EMPRESA NUEVA");
  await dialog.getByPlaceholder("30123456789").fill("30000000007");
  await dialog.getByPlaceholder("correo@empresa.com").fill("nueva@e2e.test");
  await dialog.getByPlaceholder("Número de teléfono").fill("3410000000");
  await dialog.getByRole("combobox").nth(0).click();
  await page.getByRole("option", { name: "Santa Fe" }).click();

  const save = dialog.getByRole("button", { name: "Guardar Empresa" });
  await save.click();
  await expect(dialog.getByText("Nombre de ciudad requerido")).toBeVisible();
  expect(posts).toHaveLength(0);

  await dialog.getByRole("combobox").nth(1).click();
  await page.getByRole("option", { name: "Firmat" }).click();
  await save.click();
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0]).toMatchObject({
    name: "EMPRESA NUEVA",
    addressData: { city: { id: 2200, name: "Firmat", state: { id: 22 } } },
  });
});
