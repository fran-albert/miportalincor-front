import { expect, test } from "@playwright/test";
import { fakeJwt, HC_ORIGIN, json, loginAs, mockApis } from "./helpers";

const PDF = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF";
const STORED = "https://archivos.e2e.test/informe.pdf";

const study = {
  id: "eco-1",
  studyTypeId: 2,
  studyType: { id: 2, name: "Ecografia" },
  locationS3: "123/informe.pdf",
  date: "2026-12-23T03:00:00.000Z",
  note: "ECOGRAFÍA DE ABDOMEN",
  signedUrl: STORED,
  ultrasoundImages: [
    { id: "i1", locationS3: "123/1-eco.jpg", signedUrl: "https://archivos.e2e.test/1.jpg" },
  ],
};

test("el paciente abre y descarga la eco con las imágenes", async ({ page, context }) => {
  let status = 200;
  await loginAs(page, fakeJwt({ id: "4", roles: ["Paciente"] }));
  await context.route("https://archivos.e2e.test/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "informe guardado" })
  );
  await mockApis(page, {
    [`GET ${HC_ORIGIN}/study/byUserWithUrls/4`]: (route) => json(route, [study]),
    [`GET ${HC_ORIGIN}/study/eco-1/pdf`]: (route) =>
      route.fulfill({ status, contentType: "application/pdf", body: PDF }),
  });
  await page.goto("/mis-estudios");

  const download = page.waitForEvent("download");
  await page.getByTitle("Descargar estudio").click();
  expect((await download).suggestedFilename()).toMatch(/^ECOGRAFÍA DE ABDOMEN 23-12-2026\.pdf$/);

  const request = page.waitForRequest(`${HC_ORIGIN}/study/eco-1/pdf`);
  const popup = page.waitForEvent("popup");
  await page.getByTitle("Ver estudio").click();
  await request;
  await popup;

  status = 500;
  const fallback = page.waitForEvent("popup");
  await page.getByTitle("Ver estudio").click();
  await expect(await fallback).toHaveURL(STORED);
  await expect(page.getByText("Se abrió el informe sin las imágenes")).toBeVisible();
});
