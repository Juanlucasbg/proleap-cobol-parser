const { test, expect } = require("@playwright/test");

const GOOGLE_ACCOUNT_EMAIL =
  process.env.SALEADS_GOOGLE_ACCOUNT_EMAIL || "juanlucasbarbiergarzon@gmail.com";
const LOGIN_URL =
  process.env.SALEADS_LOGIN_URL ||
  process.env.SALEADS_BASE_URL ||
  process.env.BASE_URL ||
  "";
const TEST_BUSINESS_NAME =
  process.env.SALEADS_TEST_BUSINESS_NAME || "Negocio Prueba Automatización";

async function waitForUiToSettle(page) {
  await page.waitForLoadState("domcontentloaded", { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
}

async function clickAndWait(page, locator) {
  await expect(locator).toBeVisible();
  await locator.click();
  await waitForUiToSettle(page);
}

async function clickVisibleText(page, textPattern) {
  const target = page.getByText(textPattern).first();
  await clickAndWait(page, target);
}

async function captureCheckpoint(page, testInfo, filename, fullPage = false) {
  await page.screenshot({
    path: testInfo.outputPath(filename),
    fullPage,
  });
}

function summarizeResults(results) {
  return results
    .map((result) => {
      if (result.status === "PASS") {
        return `- ${result.step}: PASS`;
      }

      return `- ${result.step}: FAIL\n  ${result.error}`;
    })
    .join("\n");
}

async function runValidationStep(results, step, action) {
  try {
    await action();
    results.push({ step, status: "PASS" });
  } catch (error) {
    results.push({
      step,
      status: "FAIL",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function openLegalDocument({
  page,
  linkName,
  expectedHeading,
  contentTextPattern,
  screenshotFileName,
  testInfo,
}) {
  const context = page.context();
  const popupPromise = context.waitForEvent("page", { timeout: 8000 }).catch(() => null);
  const legalLink = page.getByText(linkName, { exact: true }).first();

  await expect(legalLink).toBeVisible();
  await legalLink.click();

  const popup = await popupPromise;
  const targetPage = popup || page;
  await waitForUiToSettle(targetPage);

  await expect(targetPage.getByRole("heading", { name: expectedHeading }).first()).toBeVisible({
    timeout: 30000,
  });
  await expect(targetPage.locator("body")).toContainText(contentTextPattern);

  await captureCheckpoint(targetPage, testInfo, screenshotFileName, true);
  const finalUrl = targetPage.url();

  if (popup) {
    await popup.close();
    await page.bringToFront();
    await waitForUiToSettle(page);
  } else {
    await page.goBack().catch(() => {});
    await waitForUiToSettle(page);
  }

  return finalUrl;
}

test("saleads_mi_negocio_full_test", async ({ page }, testInfo) => {
  const results = [];
  let termsUrl = "N/A";
  let privacyUrl = "N/A";

  await runValidationStep(results, "Login", async () => {
    if (LOGIN_URL) {
      await page.goto(LOGIN_URL, { waitUntil: "domcontentloaded" });
      await waitForUiToSettle(page);
    } else if (page.url() === "about:blank") {
      throw new Error(
        "No SALEADS_LOGIN_URL was provided and the browser is on about:blank. " +
          "Set SALEADS_LOGIN_URL to the current environment login page."
      );
    }

    const loginButton = page
      .getByRole("button", {
        name: /sign in with google|iniciar sesión con google|continuar con google|google/i,
      })
      .first();
    const popupPromise = page.context().waitForEvent("page", { timeout: 8000 }).catch(() => null);

    await clickAndWait(page, loginButton);

    const popup = await popupPromise;
    const authPage = popup || page;
    await waitForUiToSettle(authPage);

    const accountOption = authPage.getByText(GOOGLE_ACCOUNT_EMAIL, { exact: true }).first();
    if (await accountOption.isVisible().catch(() => false)) {
      await accountOption.click();
      await waitForUiToSettle(authPage);
    }

    if (popup) {
      await popup.waitForEvent("close", { timeout: 30000 }).catch(() => {});
    }

    await waitForUiToSettle(page);
    await expect(page.locator("aside, nav").first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByText(/Negocio|Mi Negocio/i).first()).toBeVisible({ timeout: 30000 });
    await captureCheckpoint(page, testInfo, "01-dashboard-loaded.png", true);
  });

  await runValidationStep(results, "Mi Negocio menu", async () => {
    const negocioSection = page.getByText(/^Negocio$/i).first();
    if (await negocioSection.isVisible().catch(() => false)) {
      await clickAndWait(page, negocioSection);
    }

    await clickVisibleText(page, /^Mi Negocio$/i);
    await expect(page.getByText(/^Agregar Negocio$/i).first()).toBeVisible();
    await expect(page.getByText(/^Administrar Negocios$/i).first()).toBeVisible();
    await captureCheckpoint(page, testInfo, "02-mi-negocio-menu-expanded.png", false);
  });

  await runValidationStep(results, "Agregar Negocio modal", async () => {
    await clickVisibleText(page, /^Agregar Negocio$/i);

    const modalTitle = page.getByRole("heading", { name: "Crear Nuevo Negocio" }).first();
    await expect(modalTitle).toBeVisible();
    await expect(page.getByLabel("Nombre del Negocio").first()).toBeVisible();
    await expect(page.getByText("Tienes 2 de 3 negocios").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Cancelar" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Crear Negocio" }).first()).toBeVisible();

    await page.getByLabel("Nombre del Negocio").first().fill(TEST_BUSINESS_NAME);
    await captureCheckpoint(page, testInfo, "03-agregar-negocio-modal.png", false);
    await clickAndWait(page, page.getByRole("button", { name: "Cancelar" }).first());
    await expect(modalTitle).toBeHidden();
  });

  await runValidationStep(results, "Administrar Negocios view", async () => {
    const administrarNegocios = page.getByText(/^Administrar Negocios$/i).first();
    if (!(await administrarNegocios.isVisible().catch(() => false))) {
      await clickVisibleText(page, /^Mi Negocio$/i);
    }

    await clickAndWait(page, administrarNegocios);
    await expect(page.getByText("Información General").first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByText("Detalles de la Cuenta").first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByText("Tus Negocios").first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByText("Sección Legal").first()).toBeVisible({ timeout: 30000 });
    await captureCheckpoint(page, testInfo, "04-administrar-negocios-page.png", true);
  });

  await runValidationStep(results, "Información General", async () => {
    const infoGeneral = page.getByText("Información General").first();
    await expect(infoGeneral).toBeVisible();
    await expect(page.getByText(/@/).first()).toBeVisible();
    await expect(page.getByText("BUSINESS PLAN").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Cambiar Plan" }).first()).toBeVisible();
  });

  await runValidationStep(results, "Detalles de la Cuenta", async () => {
    await expect(page.getByText("Cuenta creada").first()).toBeVisible();
    await expect(page.getByText("Estado activo").first()).toBeVisible();
    await expect(page.getByText("Idioma seleccionado").first()).toBeVisible();
  });

  await runValidationStep(results, "Tus Negocios", async () => {
    await expect(page.getByText("Tus Negocios").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Agregar Negocio" }).first()).toBeVisible();
    await expect(page.getByText("Tienes 2 de 3 negocios").first()).toBeVisible();
  });

  await runValidationStep(results, "Términos y Condiciones", async () => {
    termsUrl = await openLegalDocument({
      page,
      linkName: "Términos y Condiciones",
      expectedHeading: /Términos y Condiciones/i,
      contentTextPattern: /términos|condiciones|acuerdo|legal/i,
      screenshotFileName: "05-terminos-y-condiciones.png",
      testInfo,
    });
  });

  await runValidationStep(results, "Política de Privacidad", async () => {
    privacyUrl = await openLegalDocument({
      page,
      linkName: "Política de Privacidad",
      expectedHeading: /Política de Privacidad/i,
      contentTextPattern: /privacidad|datos|información personal|legal/i,
      screenshotFileName: "06-politica-de-privacidad.png",
      testInfo,
    });
  });

  const summary = summarizeResults(results);
  const legalUrlSummary = `Términos y Condiciones URL: ${termsUrl}\nPolítica de Privacidad URL: ${privacyUrl}\n`;

  await testInfo.attach("final-report.txt", {
    body: `${summary}\n\n${legalUrlSummary}`,
    contentType: "text/plain",
  });

  console.log("\n=== Final Report ===");
  console.log(summary);
  console.log(legalUrlSummary);

  const failedSteps = results.filter((result) => result.status === "FAIL");
  expect(failedSteps, `Workflow validation failures:\n${summary}`).toEqual([]);
});
