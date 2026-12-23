// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Generic uses the pinned NGINX tag and keeps Service links opt-in', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="generic"]').click();
  await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('1.31.11');
  const toggle = page.locator('button[data-field-key="enableServiceLinks"]');
  const output = page.locator('#playground-code');
  await expect(toggle).toBeVisible();
  await expect(output).not.toContainText('enableServiceLinks');
  await toggle.click();
  await expect(output).toContainText('enableServiceLinks=true');
  await toggle.click();
  await expect(output).not.toContainText('enableServiceLinks');
});
