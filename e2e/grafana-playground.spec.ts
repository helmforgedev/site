// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Grafana exports private provisioning and validates HA and OAuth prerequisites', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="grafana"]').click();
  const output = page.locator('#playground-code');
  await page.getByRole('button', { name: /Private OAuth workspace/ }).click();
  await expect(output).toContainText('oauth.existingSecret=grafana-oauth');
  await expect(output).toContainText('provisioning.datasourcesSecret=grafana-datasources');
  const authUrl = page.locator('input[data-field-key="oauth.authUrl"]');
  await authUrl.fill('https://:443/');
  await expect(output).toContainText('Configuration blocked');
  await authUrl.fill('https://login.example.com?tenant=acme');
  await expect(output).toContainText('tenant=acme');
  await page.locator('input[data-field-key="oauth.existingSecret"]').fill('');
  await expect(output).toContainText('Configuration blocked');
  await page.getByRole('button', { name: /Alerting cluster/ }).click();
  await expect(output).toContainText('alertingHA.enabled=true');
  await expect(output).toContainText('database.type=postgres');
  const peerPort = page.locator('input[data-field-key="alertingHA.port"]');
  await peerPort.fill('03000');
  await expect(output).toContainText('Configuration blocked');
  await peerPort.fill('9094');
  await expect(output).toContainText('alertingHA.enabled=true');
  await page.locator('input[data-field-key="replicaCount"]').fill('1');
  await expect(output).toContainText('Configuration blocked');
});
