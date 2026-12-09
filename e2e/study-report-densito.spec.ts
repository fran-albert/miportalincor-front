import { expect, Page, test } from "@playwright/test";
import { HC_ORIGIN, fakeJwt, json, loginAs, mockApis } from "./helpers";

// Datos ficticios: nunca un paciente real.
const DENSITO_ITEM = "item-densito-1";
const ECO_ITEM = "item-eco-1";
const REPORT_ID = "report-densito-1";
const DENSITO_KEY = "generic-densitometry-report";

const TEMPLATES = [
  // La de eco va primera, como en el catálogo real: si el editor no filtrara
  // por modalidad, una densitometría arrancaría con ella.
  {
    key: "abdominal-ultrasound",
    label: "Ecografía de abdomen",
    subtypeAliases: [],
    fields: [
      { key: "title", label: "Título", type: "text", required: false, default: "ECOGRAFÍA DE ABDOMEN" },
      { key: "technique", label: "Técnica", type: "text", required: false, default: "Estudio realizado en tiempo real." },
      { key: "liver", label: "Hígado", type: "text", required: false },
    ],
  },
  {
    key: DENSITO_KEY,
    label: "Informe densito",
    modality: "DENSITOMETRIA",
    subtypeAliases: [],
    fields: [
      { key: "title", label: "Título", type: "text", required: false, default: "DENSITOMETRÍA ÓSEA" },
      { key: "findings", label: "Hallazgos", type: "text", required: false },
      { key: "conclusion", label: "Conclusión", type: "text", required: false },
    ],
  },
  {
    key: "generic-ultrasound-report",
    label: "Informe ecográfico",
    subtypeAliases: [],
    fields: [
      { key: "title", label: "Título", type: "text", required: false, default: "ECOGRAFÍA" },
      { key: "technique", label: "Técnica", type: "text", required: false },
      { key: "findings", label: "Hallazgos", type: "text", required: false },
      { key: "conclusion", label: "Conclusión", type: "text", required: false },
    ],
  },
];

const densitoRow = (index: number, name: string, dni: string) => ({
  sourceInboxItemId: index === 1 ? DENSITO_ITEM : `item-densito-${index}`,
  report: null,
  state: "SIN_EMPEZAR",
  patientName: name,
  patientDni: dni,
  studyDate: "2026-12-10T00:00:00.000Z",
  studyType: "Densitometría",
  modality: "DENSITOMETRIA",
  splitLabel: null,
  claimed: false,
  hasImages: false,
});

interface DraftBody {
  reportId?: string;
  templateKey: string;
  content: Record<string, unknown>;
}

interface State {
  drafts: DraftBody[];
  signed: number;
}

const setup = async (page: Page): Promise<State> => {
  const state: State = { drafts: [], signed: 0 };
  // Andrea Torri: la médica que informa la agenda de densitometría.
  await loginAs(
    page,
    fakeJwt({ id: "176", roles: ["Medico"], firstName: "Ecografista", lastName: "Prueba" })
  );
  let content: Record<string, unknown> = { title: "DENSITOMETRÍA ÓSEA" };
  await mockApis(page, {
    [`GET ${HC_ORIGIN}/study-reports/access`]: (route) => json(route, { enabled: true }),
    [`GET ${HC_ORIGIN}/study-reports/templates`]: (route) => json(route, TEMPLATES),
    [`GET ${HC_ORIGIN}/study-reports/mine`]: (route) =>
      json(
        route,
        state.signed > 0
          ? []
          : [
              densitoRow(1, "PRUEBA ANA", "40100100"),
              densitoRow(2, "PRUEBA BEATRIZ", "40100200"),
              densitoRow(3, "PRUEBA CARMEN", "40100300"),
              densitoRow(4, "PRUEBA DELIA", "40100400"),
              {
                sourceInboxItemId: ECO_ITEM,
                report: null,
                state: "SIN_EMPEZAR",
                patientName: "PRUEBA LUCIA",
                patientDni: "40200200",
                studyDate: "2026-12-10T00:00:00.000Z",
                studyType: "Ecografía Abdominal",
                modality: "ECO",
                splitLabel: null,
                claimed: false,
                hasImages: true,
              },
            ]
      ),
    [`POST ${HC_ORIGIN}/study-reports/drafts/${DENSITO_ITEM}`]: (route) => {
      const body = route.request().postDataJSON() as DraftBody;
      state.drafts.push(body);
      // Como el backend: el alta ignora lo que viene y siembra el formulario
      // del estudio; un guardado persiste lo que escribió la médica.
      if (body.reportId) content = body.content;
      return json(route, { id: REPORT_ID, templateKey: DENSITO_KEY, content, status: "BORRADOR" }, 201);
    },
    [`POST ${HC_ORIGIN}/study-reports/drafts/${ECO_ITEM}`]: (route) =>
      json(
        route,
        {
          id: "report-eco-1",
          templateKey: "abdominal-ultrasound",
          content: { title: "ECOGRAFÍA DE ABDOMEN", technique: "Estudio realizado en tiempo real." },
          status: "BORRADOR",
        },
        201
      ),
    [`GET ${HC_ORIGIN}/study-reports/report-eco-1/images`]: (route) => json(route, []),
    [`GET ${HC_ORIGIN}/study-reports/${REPORT_ID}/images`]: (route) => json(route, []),
    [`POST ${HC_ORIGIN}/study-reports/${REPORT_ID}/sign`]: (route) => {
      state.signed += 1;
      return json(route, { id: REPORT_ID, templateKey: DENSITO_KEY, content, status: "FIRMADO" }, 201);
    },
  });
  return state;
};

test.describe("Informe densito: la densitometría se informa desde la bandeja", () => {
  test("las 4 densitometrías aparecen para informar, sin Dividir; la ecografía sigue igual", async ({
    page,
  }) => {
    await setup(page);
    await page.goto("/mis-estudios-por-informar");

    for (const name of ["PRUEBA ANA", "PRUEBA BEATRIZ", "PRUEBA CARMEN", "PRUEBA DELIA"]) {
      const row = page.getByRole("row").filter({ hasText: name });
      await expect(row).toContainText("Densitometría");
      await expect(row).toContainText("Sin empezar");
      await expect(row.getByRole("button", { name: /Informar/ })).toBeVisible();
      await expect(row.getByRole("button", { name: "Dividir" })).toHaveCount(0);
    }
    const eco = page.getByRole("row").filter({ hasText: "PRUEBA LUCIA" });
    await expect(eco).toContainText("Ecografía Abdominal");
    await expect(eco.getByRole("button", { name: "Dividir" })).toBeVisible();
  });

  test("el filtro separa ecografías de densitometrías", async ({ page }) => {
    await setup(page);
    await page.goto("/mis-estudios-por-informar");

    const filtro = page.getByRole("group", { name: "Filtrar por tipo de estudio" });
    await expect(filtro.getByRole("button", { name: "Todos (5)" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    await filtro.getByRole("button", { name: "Densitometría (4)" }).click();
    await expect(page.getByRole("row").filter({ hasText: "PRUEBA ANA" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "PRUEBA DELIA" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "PRUEBA LUCIA" })).toHaveCount(0);

    await filtro.getByRole("button", { name: "Ecografía (1)" }).click();
    await expect(page.getByRole("row").filter({ hasText: "PRUEBA LUCIA" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "PRUEBA ANA" })).toHaveCount(0);

    await filtro.getByRole("button", { name: "Todos (5)" }).click();
    await expect(page.getByRole("row").filter({ hasText: "PRUEBA ANA" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "PRUEBA LUCIA" })).toBeVisible();
  });

  test("abre con 'Informe densito', se escribe libre, se guarda y se firma", async ({ page }) => {
    const state = await setup(page);
    await page.goto("/mis-estudios-por-informar");

    await page
      .getByRole("row")
      .filter({ hasText: "PRUEBA ANA" })
      .getByRole("button", { name: /Informar/ })
      .click();

    // El encabezado del editor nombra el estudio como densitometría.
    await expect(page.getByText(/DNI 40100100 · .* · Densitometría/)).toBeVisible();

    // Una sola plantilla ofrecida, y es la de densitometría.
    const plantilla = page.getByLabel("Plantilla");
    await expect(plantilla.locator("option")).toHaveText(["Informe densito"]);
    await expect(plantilla).toHaveValue(DENSITO_KEY);

    // El informe libre: título precargado, hallazgos y conclusión vacíos, y
    // nada de ecografía (ni Técnica, ni órganos).
    await expect(page.getByLabel("Título")).toHaveValue("DENSITOMETRÍA ÓSEA");
    await expect(page.getByLabel("Hallazgos")).toHaveValue("");
    await expect(page.getByLabel("Conclusión")).toHaveValue("");
    await expect(page.getByLabel("Técnica")).toHaveCount(0);
    await expect(page.getByLabel("Hígado")).toHaveCount(0);

    // El alta del borrador ya pidió el formulario de densitometría.
    expect(state.drafts[0]).toMatchObject({ templateKey: DENSITO_KEY });
    expect(state.drafts[0].reportId).toBeUndefined();

    await page.getByLabel("Hallazgos").fill("Columna lumbar L1-L4: T-score -1,2.");
    await page.getByLabel("Conclusión").fill("Osteopenia.");
    await page.getByRole("button", { name: "Guardar borrador" }).click();

    await expect
      .poll(() => state.drafts.find((draft) => draft.content?.conclusion === "Osteopenia."))
      .toMatchObject({
        reportId: REPORT_ID,
        templateKey: DENSITO_KEY,
        content: {
          title: "DENSITOMETRÍA ÓSEA",
          findings: "Columna lumbar L1-L4: T-score -1,2.",
          conclusion: "Osteopenia.",
        },
      });
    // Ningún guardado salió con una plantilla de ecografía.
    expect(state.drafts.every((draft) => draft.templateKey === DENSITO_KEY)).toBe(true);

    // Firma: mismo circuito que la eco, con el modal de confirmación.
    await page.getByRole("button", { name: "Firmar informe" }).click();
    const confirm = page.getByRole("dialog", { name: "¿Firmar el informe?" });
    await expect(confirm).toContainText("PRUEBA ANA");
    expect(state.signed).toBe(0);
    await confirm.getByRole("button", { name: "Firmar", exact: true }).click();

    await expect.poll(() => state.signed).toBe(1);
    await expect(page.getByText("Informe firmado. El original quedó cerrado.")).toBeVisible();
  });

  test("la ecografía del mismo día no ofrece el informe de densitometría", async ({ page }) => {
    await setup(page);
    await page.goto("/mis-estudios-por-informar");

    await page
      .getByRole("row")
      .filter({ hasText: "PRUEBA LUCIA" })
      .getByRole("button", { name: /Informar/ })
      .click();

    await expect(page.getByLabel("Título")).toHaveValue("ECOGRAFÍA DE ABDOMEN");
    await expect(page.getByLabel("Plantilla").locator("option")).toHaveText([
      "Ecografía de abdomen",
      "Informe ecográfico",
    ]);
  });
});
