// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Flowise keeps its PostgreSQL pin and Service links default', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="flowise"]').click();
  const output = page.locator('#playground-code');
  await expect(page.locator('input[data-field-key="postgresql.image.tag"]')).toHaveValue('19.0-trixie');
  await expect(output).not.toContainText('postgresql.image.tag=');
  const serviceLinks = page.locator('button[data-field-key="enableServiceLinks"]');
  await expect(serviceLinks).toBeVisible();
  await expect(output).not.toContainText('enableServiceLinks');
  await serviceLinks.click();
  await expect(output).toContainText('enableServiceLinks=true');
  await serviceLinks.click();
  await expect(output).not.toContainText('enableServiceLinks');
});
