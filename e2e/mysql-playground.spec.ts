// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('MySQL exports separate ports and slow query diagnostics', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="mysql"]').click();
  await page.getByRole('button', { name: 'Query diagnostics', exact: true }).click();
  const output = page.locator('#playground-code');
  await expect(output).toContainText('containerPorts.mysql=13306');
  await expect(output).toContainText('service.port=3307');
  await expect(output).toContainText('config.slowQueryLog.enabled=true');
});
