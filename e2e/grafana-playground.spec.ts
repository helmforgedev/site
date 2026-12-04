// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Grafana exports private provisioning and validates HA and OAuth prerequisites', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="grafana"]').click();
  const output = page.locator('#playground-code');
  await page.getByRole('button', { name: /Private OAuth workspace/ }).click();
  await expect(output).toContainText('oauth.existingSecret=grafana-oauth');
  await expect(output).toContainText('provisioning.datasourcesSecret=grafana-datasources');
  await page.locator('input[data-field-key="oauth.existingSecret"]').fill('');
  await expect(output).toContainText('Configuration blocked');
  await page.getByRole('button', { name: /Alerting cluster/ }).click();
  await expect(output).toContainText('alertingHA.enabled=true');
  await expect(output).toContainText('database.type=postgres');
  await page.locator('input[data-field-key="replicaCount"]').fill('1');
  await expect(output).toContainText('Configuration blocked');
});
