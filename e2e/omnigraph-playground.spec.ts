// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Omnigraph requires a pre-applied root and credentials for S3', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="omnigraph"]').click();
  const output = page.locator('#playground-code');
  const storage = page.locator('select[data-field-key="storage.type"]');
  const download = page.locator('#playground-download');

  await storage.selectOption('s3');
  await expect(output).toContainText('Configuration blocked:');
  await expect(download).toBeDisabled();
  await page.locator('input[data-field-key="storage.s3.uri"]').fill('s3://graphs/production');
  await page.locator('input[data-field-key="storage.s3.region"]').fill('us-east-1');
  await page.locator('input[data-field-key="auth.existingSecret"]').fill('graph-operator');
  await expect(output).toContainText('bootstrap.enabled=false');
  await expect(output).toContainText('storage.s3.uri=s3://graphs/production');
  await expect(output).toContainText('auth.existingSecret=graph-operator');
  await expect(download).toBeEnabled();

  await page.locator('button[data-field-key="bootstrap.enabled"]').click();
  await expect(output).toContainText('disable local bootstrap');
  await expect(download).toBeDisabled();

  await storage.selectOption('local');
  await expect(output).not.toContainText('storage.s3.uri=');
  await expect(output).not.toContainText('bootstrap.enabled=false');
});

test('Omnigraph preserves string names and native boolean and numeric values', async ({ page }) => {
  await page.goto('/playground?chart=omnigraph');
  await page.locator('input[data-field-key="auth.existingSecret"]').fill('true');
  await page.locator('input[data-field-key="storage.existingClaim"]').fill('123');
  await page.locator('button[data-field-key="bootstrap.enabled"]').click();
  await page.locator('input[data-field-key="service.port"]').fill('9080');

  const output = page.locator('#playground-code');
  await expect(output).toContainText('--set-string auth.existingSecret=true');
  await expect(output).toContainText('--set-string storage.existingClaim=123');
  await expect(output).toContainText('--set bootstrap.enabled=false');
  await expect(output).toContainText('--set service.port=9080');

  for (const mode of ['values', 'argocd', 'flux']) {
    await page.locator(`button[data-output="${mode}"]`).click();
    await expect(output).toContainText('existingSecret: "true"');
    await expect(output).toContainText('existingClaim: "123"');
    await expect(output).toContainText('enabled: false');
    await expect(output).toContainText('port: 9080');
  }
});
