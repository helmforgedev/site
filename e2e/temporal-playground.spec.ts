// SPDX-License-Identifier: Apache-2.0
import { test, expect } from '@playwright/test';

test('Temporal Service links are reachable and opt-in', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="temporal"]').click();
  const toggle = page.locator('button[data-field-key="enableServiceLinks"]');
  const output = page.locator('#playground-code');
  await expect(toggle).toBeVisible();
  await expect(output).not.toContainText('enableServiceLinks');
  await toggle.click();
  await expect(output).toContainText('enableServiceLinks=true');
  await toggle.click();
  await expect(output).not.toContainText('enableServiceLinks');
});

test('Temporal external database and ingress controls generate compatible values', async ({ page }) => {
  await page.goto('/playground');
  await page.locator('.playground-chart-btn[data-slug="temporal"]').click();
  const output = page.locator('#playground-code');
  const databaseMode = page.locator('select[data-field-key="database.mode"]');
  await databaseMode.selectOption('external');
  await page.locator('input[data-field-key="database.host"]').fill('postgres.example.com');
  await page.locator('input[data-field-key="credentials.existingSecret"]').fill('temporal-database');
  await expect(output).toContainText('database.mode=external');
  await expect(output).toContainText('postgresql.enabled=false');
  await expect(output).toContainText('database.host=postgres.example.com');
  await databaseMode.selectOption('postgresql');
  await expect(output).not.toContainText('database.mode=external');
  await expect(output).not.toContainText('postgresql.enabled=false');
  await expect(output).not.toContainText('database.host=postgres.example.com');
  await expect(output).not.toContainText('credentials.existingSecret=temporal-database');
  await page.locator('button[data-field-key="ingress.enabled"]').click();
  await expect(output).toContainText('ingress.hosts[0].host=temporal.example.com');
  await expect(output).toContainText('ingress.hosts[0].paths[0].path=/');
  await expect(output).toContainText('ingress.hosts[0].paths[0].pathType=Prefix');
  await page.locator('button[data-field-key="web.enabled"]').click();
  await expect(output).not.toContainText('ingress.enabled=true');
});
