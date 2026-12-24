// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

test('Strapi playground renders backup inputs for the selected S3 authentication mode', async ({ page }) => {
  await page.goto('/playground?chart=strapi&backup.enabled=true');
  const code = page.locator('#playground-code');
  const secret = page.locator('input[data-field-key="backup.s3.existingSecret"]');
  await expect(code).toContainText('backup.s3.endpoint');
  await expect(code).toContainText('backup.s3.bucket');
  await expect(code).toContainText('backup.s3.existingSecret');
  await page.locator('input[data-field-key="backup.s3.endpoint"]').fill('https://s3.us-east-1.amazonaws.com');
  await page.locator('input[data-field-key="backup.s3.bucket"]').fill('strapi-test-backups');
  await secret.fill('strapi-s3');
  await expect(code).toContainText('backup.s3.existingSecret=strapi-s3');
  await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
  await expect(code).toContainText('backup.s3.region');
  await expect(secret).toBeHidden();
  await page.locator('input[data-field-key="backup.s3.region"]').fill('us-east-1');
  await expect(code).toContainText('backup.s3.credentialsFromPodIdentity=true');
  await expect(code).toContainText('backup.s3.region=us-east-1');
  await expect(code).not.toContainText('backup.s3.existingSecret=strapi-s3');
});
