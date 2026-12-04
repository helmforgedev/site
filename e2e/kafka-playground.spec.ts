// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Kafka presets export the TLS Secret and external broker endpoint', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="kafka"]').click();
  const output = page.locator('#playground-code');
  await page.getByRole('button', { name: /Secure internal cluster/i }).click();
  await expect(output).toContainText('architecture=cluster');
  await expect(output).toContainText('security.mode=scram');
  await expect(output).toContainText('security.tlsSecret=kafka-node-tls');
  await page.getByRole('button', { name: /External broker/i }).click();
  await expect(output).toContainText('externalAccess.enabled=true');
  await expect(output).toContainText('kafka.example.com');
  await expect(output).toContainText('192.0.2.0/24');
  const secret = page.locator('input[data-field-key="security.tlsSecret"]');
  await secret.fill('');
  await expect(output).toContainText('Configuration blocked');
  await expect(output).toContainText('security.tlsSecret');
  await secret.fill('restored-node-tls');
  await expect(output).toContainText('security.tlsSecret=restored-node-tls');
  await page.locator('select[data-field-key="security.mode"]').selectOption('plaintext');
  await expect(output).not.toContainText('externalAccess.enabled=true');
  await expect(output).not.toContainText('kafka.example.com');
  await expect(output).not.toContainText('192.0.2.0/24');
  await expect(output).not.toContainText('Configuration blocked');
});
