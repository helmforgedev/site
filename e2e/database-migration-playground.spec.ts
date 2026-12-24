// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Pimcore playground emits matching MariaDB LTS values', async ({ page }) => {
  await page.goto('/playground?chart=pimcore');
  const imageTag = page.locator('input[data-field-key="mariadb.image.tag"]');
  const serverVersion = page.locator('input[data-field-key="database.serverVersion"]');
  await expect(imageTag).toHaveValue('13.0.2');
  await expect(serverVersion).toHaveValue('mariadb-13.0.2');
  await page.getByText('Database', { exact: true }).click();
  await imageTag.fill('12.3.4');
  await serverVersion.fill('mariadb-12.3.4');
  await expect(page.locator('#playground-code')).toContainText('mariadb.image.tag=12.3.4');
  await expect(page.locator('#playground-code')).toContainText('database.serverVersion=mariadb-12.3.4');
});

test('SonarQube shows the PostgreSQL image tag when the subchart is enabled', async ({ page }) => {
  await page.goto('/playground?chart=sonarqube');
  const imageTag = page.locator('input[data-field-key="postgresql.image.tag"]');
  await expect(imageTag).toBeHidden();
  await page.locator('button[data-field-key="postgresql.enabled"]').click();
  await expect(imageTag).toBeVisible();
  await expect(imageTag).toHaveValue('18.6-trixie');
  await imageTag.fill('18.7-trixie');
  await expect(page.locator('#playground-code')).toContainText('postgresql.image.tag=18.7-trixie');
});
