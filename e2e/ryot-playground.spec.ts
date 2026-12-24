// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Ryot retains the PostgreSQL 18 pin and exposes resource annotations', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="ryot"]').click();
  await expect(page.locator('input[data-field-key="postgresql.image.tag"]')).toHaveValue('18.7-trixie');
  const toggle = page.locator('button[data-field-key="enableServiceLinks"]');
  const output = page.locator('#playground-code');
  await expect(output).not.toContainText('enableServiceLinks');
  await toggle.click();
  await expect(output).toContainText('enableServiceLinks=true');
  await toggle.click();
  await expect(output).not.toContainText('enableServiceLinks');
  await page.locator('input[data-field-key^="commonAnnotations."]').fill(String.raw`platform\team,ops`);
  await expect(output).toContainText(
    String.raw`--set-string 'commonAnnotations.example\.com/owner'='platform\\team\,ops'`,
  );
  await page.locator('.playground-output-btn[data-output="values"]').click();
  await expect(output).toContainText('commonAnnotations:');
  await expect(output).toContainText(String.raw`example.com/owner: "platform\\team,ops"`);
});
