# SaleADS Mi Negocio E2E

Playwright test suite for validating the full **Mi Negocio** workflow in any SaleADS environment.

## What this test covers

- Login with Google.
- Validate left sidebar + `Mi Negocio` menu.
- Validate `Agregar Negocio` modal.
- Open `Administrar Negocios` and validate:
  - `Información General`
  - `Detalles de la Cuenta`
  - `Tus Negocios`
  - `Sección Legal`
- Validate legal links:
  - `Términos y Condiciones`
  - `Política de Privacidad`
- Capture screenshots at critical checkpoints.
- Produce a final PASS/FAIL report attached to the Playwright test output.

## Setup

```bash
cd qa/saleads-mi-negocio
npm install
npx playwright install --with-deps chromium
```

## Required environment variables

No domain is hardcoded. Provide the current environment login URL at runtime:

```bash
export SALEADS_LOGIN_URL="https://<current-saleads-environment>/login"
```

Optional:

```bash
export SALEADS_GOOGLE_ACCOUNT_EMAIL="juanlucasbarbiergarzon@gmail.com"
export SALEADS_TEST_BUSINESS_NAME="Negocio Prueba Automatización"
export HEADLESS="false"
```

## Run

```bash
npm test
```

Headed mode:

```bash
npm run test:headed
```
