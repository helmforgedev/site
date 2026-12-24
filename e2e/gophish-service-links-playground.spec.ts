// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Gophish emits Kubernetes Service links only when enabled', async ({ page }) => {
  await page.goto('/playground?chart=gophish');
  const output = page.locator('#playground-code');
  await expect(output).toContainText('helmforge/gophish');
  await expect(output).not.toContainText('enableServiceLinks=true');

  const toggle = page.locator('button[data-field-key="enableServiceLinks"]');
  await toggle.click();
  await expect(output).toContainText('enableServiceLinks=true');
  await toggle.click();
  await expect(output).not.toContainText('enableServiceLinks=true');
});
