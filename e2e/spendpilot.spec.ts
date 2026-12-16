import { test, expect } from '@playwright/test';

test.describe('SpendPilot AI - Flujo principal E2E', () => {
  test('crea un movimiento, revierte en fallo simulado y sincroniza filtros con la URL', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'SpendPilot AI' })).toBeVisible();

    const uniqueDesc = `Almuerzo E2E ${Date.now()}`;

    // 1. Registrar un movimiento usando las etiquetas accesibles
    await page.getByLabel('Tipo').selectOption('EXPENSE');
    await page.getByLabel('Monto (COP)').fill('38000');
    await page.getByLabel('Categoría').fill('Comida');
    await page.getByLabel('Descripción').fill(uniqueDesc);
    await page.getByRole('button', { name: 'Guardar' }).click();

    await expect(page.getByTestId('tx-list')).toContainText(uniqueDesc);

    // 2. Probar actualización optimista con reversión ante fallo simulado
    await page.getByTestId('simulate-error-toggle').check();
    const failedDesc = `Gasto Fallido ${Date.now()}`;
    await page.getByLabel('Monto (COP)').fill('15000');
    await page.getByLabel('Categoría').fill('Pruebas');
    await page.getByLabel('Descripción').fill(failedDesc);
    await page.getByRole('button', { name: 'Guardar' }).click();

    await expect(page.getByTestId('error-banner')).toContainText('Se revirtió el cambio');
    await expect(page.getByTestId('tx-list')).not.toContainText(failedDesc);
    await page.getByTestId('simulate-error-toggle').uncheck();

    // 3. Filtrar por URL y verificar navegación con "Atrás"
    await page.getByLabel('Buscar movimiento').fill(uniqueDesc);
    await expect(page).toHaveURL(new RegExp(`search=${encodeURIComponent(uniqueDesc)}`));
    await expect(page.getByTestId('tx-list')).toContainText(uniqueDesc);

    await page.goBack();
    await expect(page).not.toHaveURL(/search=/);
  });
});
