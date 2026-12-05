// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Pomerium generates settings for the selected deployment mode', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="pomerium"]').click();
  await page.locator('select[data-field-key="mode"]').selectOption('controller');
  await page.locator('[data-section-toggle="Native Kubernetes Controller"]').click();
  await page.locator('input[data-field-key="controller.configName"]').fill('access-global');
  await page.locator('button[data-field-key="controller.gatewayAPI.enabled"]').click();

  const output = page.locator('#playground-code');
  await expect(output).toContainText('mode=controller');
  await expect(output).toContainText('controller.configName=access-global');
  await expect(output).toContainText('controller.gatewayAPI.enabled=true');
  await expect(output).not.toContainText('storage.type=');
});
