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
  await page.locator('input[data-field-key="backup.s3.bucket"]').fill('123');
  await expect(page.locator('input[data-field-key="backup.schedule"]')).toHaveValue('0 3 * * *');
  for (const secretName of ['123', 'true']) {
    await secret.fill(secretName);
    await expect(code).toContainText(`--set-string backup.s3.existingSecret=${secretName}`);
    await expect(code).toContainText('--set-string backup.s3.bucket=123');
    for (const output of ['values', 'argocd', 'flux']) {
      await page.locator(`.playground-output-btn[data-output="${output}"]`).click();
      await expect(code).toContainText(`existingSecret: "${secretName}"`);
      await expect(code).toContainText('bucket: "123"');
    }
    await page.locator('.playground-output-btn[data-output="helm"]').click();
  }
  await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
  await expect(code).toContainText('backup.s3.region');
  await expect(secret).toBeHidden();
  await page.locator('input[data-field-key="backup.s3.region"]').fill('us-east-1');
  await expect(code).toContainText('backup.s3.credentialsFromPodIdentity=true');
  await expect(code).toContainText('backup.s3.region=us-east-1');
  await expect(code).not.toContainText('backup.s3.existingSecret=true');

  const roleArn = page.locator('input[data-field-key$="/role-arn"]');
  await roleArn.fill('arn:aws:iam::123456789012:role/strapi-backup');
  await expect(code).toContainText(String.raw`'backup.serviceAccount.annotations.eks\.amazonaws\.com/role-arn'=`);
  await expect(code).toContainText('arn:aws:iam::123456789012:role/strapi-backup');

  await page.locator('button[data-field-key="backup.serviceAccount.create"]').click();
  await expect(roleArn).toBeHidden();
  await page.locator('input[data-field-key="backup.serviceAccount.name"]').fill('123');
  await expect(code).toContainText('backup.serviceAccount.create=false');
  await expect(code).toContainText('--set-string backup.serviceAccount.name=123');
  await expect(code).not.toContainText('arn:aws:iam::123456789012:role/strapi-backup');
});
