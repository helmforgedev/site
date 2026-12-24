// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';

const databasePins = [
  {
    slug: 'affine',
    tag: '0.8.6-pg16-bookworm@sha256:ccc6e83d6e35e931dc7c5def2022729d5a6c370318d099181995567ff1fb4d6b',
  },
  { slug: 'immich', tag: '14-vectorchord0.4.3-pgvectors0.2.0' },
  { slug: 'flowise', tag: '19.0-trixie' },
];

for (const { slug, tag } of databasePins) {
  test(`${slug} retains its database image pin`, async ({ page }) => {
    await page.goto('/playground');
    await page.locator(`.playground-chart-btn[data-slug="${slug}"]`).click();
    await expect(page.locator('input[data-field-key="postgresql.image.tag"]')).toHaveValue(tag);
    await expect(page.locator('#playground-code')).not.toContainText('postgresql.image.tag=');
  });
}

for (const slug of ['immich', 'flowise']) {
  test(`${slug} keeps Service environment links opt-in`, async ({ page }) => {
    await page.goto('/playground');
    await page.locator(`.playground-chart-btn[data-slug="${slug}"]`).click();
    const toggle = page.locator('button[data-field-key="enableServiceLinks"]');
    const output = page.locator('#playground-code');
    await expect(toggle).toBeVisible();
    await expect(output).not.toContainText('enableServiceLinks');
    await toggle.click();
    await expect(output).toContainText('enableServiceLinks=true');
    await toggle.click();
    await expect(output).not.toContainText('enableServiceLinks');
  });
}
