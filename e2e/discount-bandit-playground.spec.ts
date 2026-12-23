// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Discount Bandit exposes the retained MySQL lineage and resource metadata', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="discount-bandit"]').click();
  const mysqlTag = page.locator('input[data-field-key="mysql.image.tag"]');
  await expect(mysqlTag).toHaveValue('26.10.0');
  const toggle = page.locator('button[data-field-key="enableServiceLinks"]');
  const output = page.locator('#playground-code');
  await expect(output).not.toContainText('enableServiceLinks');
  await toggle.click();
  await expect(output).toContainText('enableServiceLinks=true');
  await toggle.click();
  await expect(output).not.toContainText('enableServiceLinks');
  await page.locator('input[data-field-key^="commonAnnotations."]').fill('platform-team');
  await page.locator('.playground-output-btn[data-output="values"]').click();
  await expect(output).toContainText('commonAnnotations:');
  await expect(output).toContainText('example.com/owner: "platform-team"');
});
