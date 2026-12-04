// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Keycloak uses chart mode, real ingress fields and private TLS Secret references', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="keycloak"]').click();
  const output = page.locator('#playground-code');
  await page.getByRole('button', { name: /Production behind ingress/i }).click();
  await expect(output).toContainText('mode=production');
  await expect(output).toContainText('ingress.public.enabled=true');
  await expect(output).toContainText('proxy.headers=xforwarded');
  await page.locator('input[data-field-key="proxy.trustedAddresses"]').fill('192.0.2.10,192.0.2.11');
  await expect(output).toContainText("proxy.trustedAddresses='192.0.2.10\\,192.0.2.11'");
  await page.getByRole('button', { name: /Native TLS and private realm/i }).click();
  await expect(output).toContainText('https.existingSecret=keycloak-serving');
  await expect(output).toContainText('realmImport.existingSecret=keycloak-realms');
  await expect(output).not.toContainText('ingress.public.enabled=true');
  await page.locator('input[data-field-key="https.existingSecret"]').fill('');
  await expect(output).toContainText('Configuration blocked');
});
