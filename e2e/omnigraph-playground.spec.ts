// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Omnigraph requires a pre-applied root and credentials for S3', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="omnigraph"]').click();
  const output = page.locator('#playground-code');
  const storage = page.locator('select[data-field-key="storage.type"]');

  await storage.selectOption('s3');
  await expect(output).toContainText('Configuration blocked:');
  await page.locator('input[data-field-key="storage.s3.uri"]').fill('s3://graphs/production');
  await page.locator('input[data-field-key="storage.s3.region"]').fill('us-east-1');
  await page.locator('input[data-field-key="auth.existingSecret"]').fill('graph-operator');
  await expect(output).toContainText('bootstrap.enabled=false');
  await expect(output).toContainText('storage.s3.uri=s3://graphs/production');
  await expect(output).toContainText('auth.existingSecret=graph-operator');

  await page.locator('button[data-field-key="bootstrap.enabled"]').click();
  await expect(output).toContainText('disable local bootstrap');

  await storage.selectOption('local');
  await expect(output).not.toContainText('storage.s3.uri=');
  await expect(output).not.toContainText('bootstrap.enabled=false');
});
