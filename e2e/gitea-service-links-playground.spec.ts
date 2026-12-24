// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Gitea keeps Service environment links opt-in', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="gitea"]').click();
  const toggle = page.locator('button[data-field-key="enableServiceLinks"]');
  const output = page.locator('#playground-code');
  await expect(toggle).toBeVisible();
  await expect(output).not.toContainText('enableServiceLinks');
  await toggle.click();
  await expect(output).toContainText('enableServiceLinks=true');
  await toggle.click();
  await expect(output).not.toContainText('enableServiceLinks');
});
