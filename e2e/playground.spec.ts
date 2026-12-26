import { test, expect } from '@playwright/test';
import { charts } from '../src/data/charts';

test.describe('Playground', () => {
  test('documenso keeps generated values inside the chart contract', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="documenso"]').click();
    const code = page.locator('#playground-code');

    const serviceLinks = page.locator('button[data-field-key="enableServiceLinks"]');
    await expect(serviceLinks).toBeVisible();
    await expect(code).not.toContainText('enableServiceLinks');
    await serviceLinks.click();
    await expect(code).toContainText('enableServiceLinks=true');
    await serviceLinks.click();
    await expect(code).not.toContainText('enableServiceLinks');

    await expect(page.locator('input[data-field-key="replicaCount"]')).toHaveAttribute('max', '1');

    await page.locator('button[data-field-key="database.external.enabled"]').click();
    await page.locator('input[data-field-key="database.external.host"]').fill('postgres.database.svc');
    await page.locator('input[data-field-key="database.external.existingSecret"]').fill('documenso-database');
    await expect(code).toContainText('postgresql.enabled=false');
    await expect(code).toContainText('database.external.host=postgres.database.svc');
    await expect(code).toContainText('database.external.existingSecret=documenso-database');
    await page.locator('button[data-field-key="ingress.enabled"]').click();
    await expect(code).toContainText('ingress.enabled=true');
    await page.locator('button[data-field-key="gatewayAPI.enabled"]').click();
    await expect(code).toContainText('gatewayAPI.enabled=true');
    await expect(code).not.toContainText('ingress.enabled=true');
    await page.locator('button[data-field-key="ingress.enabled"]').click();
    await expect(code).toContainText('ingress.enabled=true');
    await expect(code).not.toContainText('gatewayAPI.enabled=true');
  });

  test('docuseal keeps state providers and exposure choices mutually exclusive', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="docuseal"]').click();
    const code = page.locator('#playground-code');

    await page.locator('button[data-field-key="database.external.enabled"]').click();
    await page.locator('input[data-field-key="database.external.host"]').fill('postgres.database.svc');
    await expect(code).toContainText('postgresql.enabled=false');
    await expect(code).toContainText('database.external.enabled=true');

    await page.locator('button[data-field-key="ingress.enabled"]').click();
    await expect(code).toContainText('ingress.enabled=true');
    await page.locator('button[data-field-key="gatewayAPI.enabled"]').click();
    await expect(code).toContainText('gatewayAPI.enabled=true');
    await expect(code).not.toContainText('ingress.enabled=true');
  });

  test('opensign keeps database and exposure choices mutually exclusive', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="opensign"]').click();
    const code = page.locator('#playground-code');

    await expect(page.locator('input[data-field-key="frontend.replicaCount"]')).toHaveAttribute('min', '2');

    await page.locator('button[data-field-key="externalMongodb.enabled"]').click();
    await page.locator('input[data-field-key="externalMongodb.existingSecret"]').fill('opensign-mongodb');
    await expect(code).toContainText('mongodb.enabled=false');
    await expect(code).toContainText('externalMongodb.enabled=true');
    await expect(code).toContainText('externalMongodb.existingSecret=opensign-mongodb');
    await expect(code).toContainText('externalMongodb.networkPolicyPeers[0].ipBlock.cidr=192.0.2.10/32');

    await page.locator('button[data-field-key="ingress.enabled"]').click();
    await expect(code).toContainText('ingress.enabled=true');
    await page.locator('button[data-field-key="gateway.enabled"]').click();
    await expect(code).toContainText('gateway.enabled=true');
    await expect(code).not.toContainText('ingress.enabled=true');
    await expect(code).toContainText('gateway.parentRefs[0].name=public');
    await expect(code).toContainText('gateway.frontendHostnames[0]=opensign.example.com');
    await expect(code).toContainText('gateway.apiHostnames[0]=api.opensign.example.com');

    await page.locator('select[data-field-key="storage.type"]').selectOption('s3');
    await expect(code).toContainText('storage.s3.bucket=opensign-documents');
    await expect(code).toContainText('storage.s3.endpoint=https://s3.example.com');
    await expect(code).toContainText('storage.s3.baseUrl=https://documents.example.com');

    await page.locator('button[data-field-key="smtp.enabled"]').click();
    await expect(code).toContainText('smtp.host=smtp.example.com');
    await expect(code).toContainText('smtp.fromAddress=noreply@example.com');

    await page.locator('button[data-field-key="externalSecrets.enabled"]').click();
    await expect(code).toContainText('secrets.existingSecret=opensign-production');
    await expect(code).toContainText('externalSecrets.secretStoreRef.name=production');
    await expect(code).toContainText('externalSecrets.items[0].secretKey=master-key');
    await expect(code).toContainText('externalSecrets.items[0].remoteRef.key=opensign/master-key');
  });

  test('ghostfolio external services disable their bundled dependencies', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="ghostfolio"]').click();
    const code = page.locator('#playground-code');

    await page.locator('button[data-field-key="database.external.enabled"]').click();
    await expect(code).toContainText('database.external.enabled=true');
    await expect(code).toContainText('postgresql.enabled=false');

    await page.locator('button[data-field-key="redis.external.enabled"]').click();
    await expect(code).toContainText('redis.external.enabled=true');
    await expect(code).toContainText('redis.enabled=false');
  });

  test('affine clears conflicting external settings and keeps native monitoring consistent', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="affine"]').click();
    const code = page.locator('#playground-code');
    for (const [dependency, field] of [
      ['postgresql', 'database.host'],
      ['redis', 'cache.host'],
    ]) {
      const toggle = page.locator(`button[data-field-key="${dependency}.enabled"]`);
      const host = page.locator(`input[data-field-key="${field}"]`);
      await toggle.click();
      await host.fill('external.example.test');
      await expect(code).toContainText(`${field}=external.example.test`);
      await toggle.click();
      await expect(host).toHaveValue('');
      await expect(code).not.toContainText(`${field}=external.example.test`);
    }
    await page.locator('button[data-field-key="metrics.serviceMonitor.enabled"]').click();
    await expect(code).toContainText('metrics.enabled=true');
    await expect(code).toContainText('metrics.serviceMonitor.enabled=true');
    await page.locator('button[data-field-key="metrics.enabled"]').click();
    await expect(code).not.toContainText('metrics.serviceMonitor.enabled=true');
  });
  for (const [slug, key] of [
    ['stirling-pdf', 'metrics.enabled'],
    ['bytestash', 'backup.enabled'],
    ['minecraft', 'server.preferIPv6'],
  ]) {
    test(`${slug} renders its boolean option as a working toggle`, async ({ page }) => {
      await page.goto('/playground');
      await page.locator(`.playground-chart-btn[data-slug="${slug}"]`).click();
      const toggle = page.locator(`button[data-field-key="${key}"]`);
      await expect(toggle).toBeVisible();
      await toggle.click();
      await expect(page.locator('#playground-code')).toContainText(`${key}=true`);
      await toggle.click();
      await expect(page.locator('#playground-code')).not.toContainText(`${key}=true`);
    });
  }
  test('pocket-id keeps database and monitoring dependencies consistent', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="pocket-id"]').click();
    const engine = page.locator('select[data-field-key="database.type"]');
    const databaseTag = page.locator('input[data-field-key="postgresql.image.tag"]');
    const code = page.locator('#playground-code');
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('v2.14.0');
    await expect(databaseTag).toHaveCount(0);
    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(engine).toHaveValue('postgresql');
    await expect(databaseTag).toHaveValue('18.7-trixie');
    await expect(code).toContainText('postgresql.enabled=true');
    await expect(code).not.toContainText('postgresql.image.tag=');
    await engine.selectOption('sqlite');
    await expect(databaseTag).toHaveCount(0);
    await expect(code).not.toContainText('postgresql.enabled=true');
    await page.locator('button[data-field-key="metrics.serviceMonitor.enabled"]').click();
    await expect(code).toContainText('metrics.enabled=true');
    await expect(code).toContainText('metrics.serviceMonitor.enabled=true');
    await page.locator('button[data-field-key="metrics.enabled"]').click();
    await expect(code).not.toContainText('metrics.serviceMonitor.enabled=true');
  });
  test('opencloud keeps monitoring dependencies consistent', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="opencloud"]').click();
    const code = page.locator('#playground-code');
    await page.locator('button[data-field-key="metrics.serviceMonitor.enabled"]').click();
    await expect(code).toContainText('metrics.enabled=true');
    await expect(code).toContainText('metrics.serviceMonitor.enabled=true');
    await page.locator('button[data-field-key="metrics.prometheusRule.enabled"]').click();
    await expect(code).toContainText('metrics.prometheusRule.enabled=true');
    await page.locator('button[data-field-key="metrics.enabled"]').click();
    await expect(code).not.toContainText('metrics.serviceMonitor.enabled=true');
    await expect(code).not.toContainText('metrics.prometheusRule.enabled=true');
  });
  test('memos keeps database driver and bundled databases consistent', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="memos"]').click();
    const driver = page.locator('select[data-field-key="database.driver"]');
    const code = page.locator('#playground-code');
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('26.11.3');
    await expect(page.locator('div[data-field-key="memos.instanceUrl"]')).toContainText(
      'External HTTP(S) URL; Memos ACCESS settings independently control anonymous access',
    );
    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(driver).toHaveValue('postgres');
    await expect(code).toContainText('postgresql.enabled=true');
    await page.locator('button[data-field-key="mysql.enabled"]').click();
    await expect(driver).toHaveValue('mysql');
    await expect(code).toContainText('mysql.enabled=true');
    await expect(code).not.toContainText('postgresql.enabled=true');
    await driver.selectOption('sqlite');
    await expect(code).not.toContainText('mysql.enabled=true');
    await expect(code).not.toContainText('postgresql.enabled=true');
  });

  test('hoppscotch uses the current PostgreSQL standalone storage contract', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="hoppscotch"]').click();
    await page.locator('[data-section-toggle="Database"]').click();

    const storage = page.locator('input[data-field-key="postgresql.standalone.persistence.size"]');
    const code = page.locator('#playground-code');
    await expect(storage).toHaveValue('10Gi');
    await storage.fill('20Gi');

    await expect(code).toContainText('postgresql.standalone.persistence.size=20Gi');
    await expect(code).not.toContainText('postgresql.primary.persistence.size');
  });

  test('langflow keeps automatic login opt-in', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="langflow"]').click();
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('1.14.0');
    const code = page.locator('#playground-code');
    await expect(code).not.toContainText('auth.autoLogin=true');
    await page.locator('button[data-field-key="auth.autoLogin"]').click();
    await expect(code).toContainText('auth.autoLogin=true');
    await page.locator('button[data-field-key="auth.autoLogin"]').click();
    await expect(code).not.toContainText('auth.autoLogin=true');
  });
  test('metabase backup workload identity supports EKS Pod Identity and IRSA', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="metabase"]').click();
    await page.locator('[data-section-toggle="S3 Backup"]').click();

    const code = page.locator('#playground-code');
    await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
    await expect(code).toContainText('set backup.s3.region');

    await page.locator('input[data-field-key="backup.s3.region"]').fill('us-east-1');
    await expect(code).toContainText('backup.s3.credentialsFromPodIdentity=true');

    await page
      .getByText('IRSA Role ARN', { exact: true })
      .locator('xpath=../following-sibling::div//input')
      .fill('arn:aws:iam::123456789012:role/metabase-backup');
    await expect(code).toContainText('arn:aws:iam::123456789012:role/metabase-backup');
  });
  test('minecraft uses its verified image tag', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="minecraft"]').click();
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('2026.12.0');
    await expect(page.locator('#playground-code')).not.toContainText('2026.11.0');
  });
  test('minecraft backup workload identity supports EKS Pod Identity and IRSA', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="minecraft"]').click();
    await page.locator('[data-section-toggle="S3 Backup"]').click();

    const code = page.locator('#playground-code');
    await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
    await expect(code).toContainText('set backup.s3.region');

    await page.locator('input[data-field-key="backup.s3.region"]').fill('us-east-1');
    await expect(code).toContainText('backup.s3.credentialsFromPodIdentity=true');

    await page
      .getByText('IRSA Role ARN', { exact: true })
      .locator('xpath=../following-sibling::div//input')
      .fill('arn:aws:iam::123456789012:role/minecraft-backup');
    await expect(code).toContainText('arn:aws:iam::123456789012:role/minecraft-backup');
  });
  test('matterbridge defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="matterbridge"]').click();
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('3.11.7');
    await expect(page.locator('input[data-field-key="frontend.port"]')).toHaveValue('8283');
    await expect(page.locator('input[data-field-key="service.port"]')).toHaveValue('8283');
    await page.locator('input[data-field-key="frontend.port"]').fill('8383');
    await page.locator('input[data-field-key="service.port"]').fill('9080');
    const code = page.locator('#playground-code');
    await expect(code).toContainText('frontend.port=8383');
    await expect(code).toContainText('service.port=9080');
    await expect(code).not.toContainText('ingress.enabled');
  });
  test('matomo exposes the patched image and independent HTTP ports', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="matomo"]').click();
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('6.0.1-apache');
    const listenerPort = page.locator('input[data-field-key="containerPorts.http"]');
    const servicePort = page.locator('input[data-field-key="service.port"]');
    await expect(listenerPort).toHaveValue('80');
    await expect(listenerPort).toHaveAttribute('min', '1');
    await expect(listenerPort).toHaveAttribute('max', '65535');
    await expect(servicePort).toHaveValue('80');
    await expect(servicePort).toHaveAttribute('min', '1');
    await expect(servicePort).toHaveAttribute('max', '65535');

    await listenerPort.fill('8088');
    await servicePort.fill('65536');
    const code = page.locator('#playground-code');
    expect(await servicePort.evaluate((input: HTMLInputElement) => input.checkValidity())).toBe(false);
    await expect(code).not.toContainText('service.port=65536');

    await servicePort.fill('9080');
    await expect(code).toContainText('containerPorts.http=8088');
    await expect(code).toContainText('service.port=9080');
  });
  test('n8n queue config includes supported dependencies and preserves passwords', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="n8n"]').click();
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('3.6.4');
    await page.locator('[data-section-toggle="Queue"]').click();
    const queue = page.locator('button[data-field-key="queue.enabled"]');
    await queue.click();
    const code = page.locator('#playground-code');
    await expect(code).toContainText('queue.enabled=true');
    await expect(code).toContainText('postgresql.enabled=true');
    await expect(code).toContainText('redis.enabled=true');
    await expect(code).toContainText('postgresql.auth.password=change-me-n8n-postgresql');
    await expect(code).not.toContainText('mysql.enabled');
    const password = page.locator('input[data-field-key="postgresql.auth.password"]');
    await password.fill('custom-fixture-password');
    await queue.click();
    await queue.click();
    await expect(password).toHaveValue('custom-fixture-password');
    await page.locator('button[data-field-key="redis.enabled"]').click();
    await expect(code).not.toContainText('queue.enabled=true');
    await expect(code).toContainText('postgresql.enabled=true');
    await page
      .locator('.playground-scenario-btn')
      .filter({ hasText: /^Production$/ })
      .evaluate((button: HTMLButtonElement) => button.click());
    await expect(code).toContainText('ingress.hosts[0].host=n8n.example.com');
    await expect(code).toContainText('ingress.hosts[0].paths[0].pathType=Prefix');
    await expect(code).toContainText('ingress.tls[0].secretName=n8n-tls');
    await expect(code).toContainText('ingress.tls[0].hosts[0]=n8n.example.com');
    await expect(code).not.toContainText('ingress.hostname=');
    await expect(code).not.toContainText('ingress.tls=true');
  });
  test('renders chart list and config panel', async ({ page }) => {
    await page.goto('/playground');
    await expect(page).toHaveTitle(/Playground/i);
    const chartBtns = page.locator('.playground-chart-btn');
    expect(await chartBtns.count()).toBeGreaterThan(10);
    await expect(page.locator('#playground-empty')).toBeVisible();
  });

  test('selecting a chart shows config controls', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    await expect(page.locator('#playground-fields')).toBeVisible();
    await expect(page.locator('#playground-chart-title')).toContainText('PostgreSQL');
    await expect(page.locator('#playground-code')).toContainText('helm install postgresql');
  });

  test('certimate defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="certimate"]').click();

    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('v0.4.40');
    await expect(page.locator('input[data-field-key="persistence.size"]')).toHaveValue('10Gi');
    await expect(page.locator('#playground-code')).toContainText('image.tag=v0.4.40');
  });

  test('netbird defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="netbird"]').click();

    await expect(page.locator('input[data-field-key="server.image.tag"]')).toHaveValue('0.85.1');
    await expect(page.locator('input[data-field-key="dashboard.auth.clientId"]')).toHaveValue('netbird-dashboard');
  });

  test('notediscovery defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="notediscovery"]').click();

    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('0.36.5');
    await expect(page.locator('select[data-field-key="notediscovery.defaultTheme"]')).toHaveValue('light');
  });

  test('shared Playground toggles accept canonical booleans only', async ({ page }) => {
    await page.goto(
      '/playground?chart=countly&enableServiceLinks=TRUE&backup.enabled=true&backup.s3.credentialsFromPodIdentity=TRUE',
    );
    const code = page.locator('#playground-code');
    await expect(page.locator('button[data-field-key="enableServiceLinks"]')).toHaveClass(/bg-border/);
    await expect(code).not.toContainText('enableServiceLinks=TRUE');
    await expect(code).not.toContainText('credentialsFromPodIdentity=TRUE');
  });

  test('countly workload identity requires its region and external ServiceAccount name', async ({ page }) => {
    await page.goto(
      '/playground?chart=countly&backup.enabled=true&backup.s3.credentialsFromPodIdentity=true&backup.serviceAccount.create=false',
    );
    const code = page.locator('#playground-code');
    await expect(code).toContainText('backup.s3.region');
    await expect(code).toContainText('backup.serviceAccount.name');
    await page.locator('input[data-field-key="backup.s3.region"]').fill('us-east-1');
    await expect(code).toContainText('Configuration blocked');
    await page.locator('input[data-field-key="backup.serviceAccount.name"]').fill('123');
    await expect(code).toContainText('--set-string backup.serviceAccount.name=123');
    await page.locator('[data-output="values"]').click();
    await expect(code).toContainText('name: "123"');
  });

  test('countly credential Secret names remain strings in Helm and YAML', async ({ page }) => {
    await page.goto('/playground?chart=countly&backup.enabled=true&backup.s3.existingSecret=true');
    const code = page.locator('#playground-code');
    await expect(code).toContainText('--set-string backup.s3.existingSecret=true');
    await page.locator('[data-output="values"]').click();
    await expect(code).toContainText('existingSecret: "true"');
  });

  test('alfio emits a resource annotation with its dotted key intact', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="alfio"]').click();
    await page.locator('input[data-field-key^="commonAnnotations."]').fill('platform-team');
    const code = page.locator('#playground-code');
    await expect(code).toContainText('platform-team');
    await page.locator('[data-output="values"]').click();
    await expect(code).toContainText('commonAnnotations:');
    await expect(code).toContainText('example.com/owner:');
    await expect(code).toContainText('platform-team');
  });

  test('mongodb accepts a platform-assigned fsGroup', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="mongodb"]').click();
    const field = page.locator('input[data-field-key="podSecurityContext.fsGroup"]');
    await field.fill('null');
    await expect(page.locator('#playground-code')).toContainText('podSecurityContext.fsGroup=null');
    await page.locator('[data-output="values"]').click();
    await expect(page.locator('#playground-code')).toContainText('fsGroup: null');
  });

  test('nautilus-trader couples database and message bus dependency choices', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="nautilus-trader"]').click();
    const code = page.locator('#playground-code');
    const postgresTag = page.locator('input[data-field-key="postgresql.image.tag"]');
    await expect(postgresTag).toHaveCount(0);
    await page.locator('select[data-field-key="database.mode"]').selectOption('postgresql');
    await expect(postgresTag).toHaveValue('18.7-trixie');
    await expect(code).toContainText('database.mode=postgresql');
    await expect(code).toContainText('postgresql.enabled=true');
    await page.locator('select[data-field-key="messageBus.mode"]').selectOption('redis');
    await expect(code).toContainText('messageBus.mode=redis');
    await expect(code).toContainText('redis.enabled=true');
    await page.locator('select[data-field-key="database.mode"]').selectOption('external');
    await expect(postgresTag).toHaveCount(0);
    await page.locator('input[data-field-key="database.external.host"]').fill('postgres.example.com');
    await page.locator('input[data-field-key="database.external.existingSecret"]').fill('postgres-secret');
    await expect(code).not.toContainText('postgresql.enabled=true');
    await expect(code).toContainText('--set-string database.external.host=postgres.example.com');
    await expect(code).toContainText('--set-string database.external.existingSecret=postgres-secret');
    await page.locator('select[data-field-key="messageBus.mode"]').selectOption('external');
    await page.locator('input[data-field-key="messageBus.external.host"]').fill('redis.example.com');
    await page.locator('input[data-field-key="messageBus.external.existingSecret"]').fill('123');
    await expect(code).toContainText('--set-string messageBus.external.host=redis.example.com');
    await expect(code).toContainText('--set-string messageBus.external.existingSecret=123');
    await page.locator('[data-output="values"]').click();
    await expect(code).toContainText('host: "postgres.example.com"');
    await expect(code).toContainText('existingSecret: "postgres-secret"');
    await expect(code).toContainText('host: "redis.example.com"');
    await expect(code).toContainText('existingSecret: "123"');
  });

  test('atuin exposes a custom listener only for bundled PostgreSQL', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="atuin"]').click();
    const port = page.locator('input[data-field-key="postgresql.service.port"]');
    await expect(port).toHaveCount(0);
    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(port).toHaveValue('5432');
    await port.fill('5433');
    await expect(page.locator('#playground-code')).toContainText('postgresql.service.port=5433');
    await port.fill('65536');
    await expect(page.locator('#playground-code')).toContainText('Configuration blocked');
    await expect(page.locator('#playground-copy')).toBeDisabled();
    await port.fill('5433');
    await expect(page.locator('#playground-copy')).toBeEnabled();
  });

  test('atuin preserves text settings as quoted values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="atuin"]').click();
    await page.locator('input[data-field-key="atuin.path"]').fill('/history # archive');
    await page.locator('[data-output="values"]').click();
    await expect(page.locator('#playground-code')).toContainText('path: "/history # archive"');
  });

  test('listmonk keeps PostgreSQL 18 and supports dedicated backup identity', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="listmonk"]').click();
    const postgres = page.locator('input[data-field-key="postgresql.image.tag"]');
    await expect(postgres).toHaveValue('18.7-trixie');
    await page.locator('[data-section-toggle="Backup"]').click();
    await page.locator('input[data-field-key="backup.s3.bucket"]').fill('listmonk-backups');
    await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
    await expect(page.locator('input[data-field-key="backup.s3.existingSecret"]')).toHaveCount(0);
    await page.locator('input[data-field-key="backup.s3.region"]').fill('us-east-2');
    await page.locator('input[data-field-key="backup.serviceAccount.name"]').fill('123');
    const code = page.locator('#playground-code');
    await expect(code).toContainText('backup.s3.credentialsFromPodIdentity=true');
    await expect(code).toContainText('backup.s3.region=us-east-2');
    await expect(code).toContainText('--set-string backup.serviceAccount.name=123');
    await page.locator('[data-output="values"]').click();
    await expect(code).toContainText('name: "123"');
  });

  test('middleware exports Service links with its default storage and database settings', async ({ page }) => {
    await page.goto('/playground?chart=middleware');
    const code = page.locator('#playground-code');
    await expect(code).not.toContainText('Configuration blocked');
    await page.locator('button[data-field-key="enableServiceLinks"]').click();
    await expect(code).toContainText('enableServiceLinks=true');
  });

  test('listmonk emits its selected Deployment strategy', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="listmonk"]').click();
    await page.locator('select[data-field-key="strategy.type"]').selectOption('Recreate');
    await expect(page.locator('#playground-code')).toContainText('strategy.type=Recreate');
  });

  test('ntfy uses its external PostgreSQL URL Secret', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="ntfy"]').click();
    await page.locator('[data-section-toggle="External PostgreSQL"]').click();
    await page.locator('input[data-field-key="ntfy.database.external.host"]').fill('postgres.example.com');
    await page.locator('input[data-field-key="ntfy.database.external.existingSecret"]').fill('ntfy-db');
    await page.locator('input[data-field-key="ntfy.database.external.existingSecretUrlKey"]').fill('db-url');
    const code = page.locator('#playground-code');
    await expect(code).toContainText('ntfy.database.mode=postgresql');
    await expect(code).toContainText('ntfy.database.external.host=postgres.example.com');
    await expect(code).toContainText('ntfy.database.external.existingSecret=ntfy-db');
    await expect(code).toContainText('ntfy.database.external.existingSecretUrlKey=db-url');
  });

  test('runtime IDs reject leading zeros and accept zero or null', async ({ page }) => {
    await page.goto('/playground?chart=mongodb');
    const field = page.locator('input[data-field-key="podSecurityContext.fsGroup"]');
    const code = page.locator('#playground-code');
    await field.fill('00123');
    await expect(code).toContainText('Configuration blocked');
    await field.fill('0');
    await expect(code).toContainText('podSecurityContext.fsGroup=0');
    await field.fill('null');
    await expect(code).toContainText('podSecurityContext.fsGroup=null');
  });

  test('ntfy switches between mutually exclusive database configurations', async ({ page }) => {
    await page.goto('/playground?chart=ntfy&ntfy.database.enabled=true&ntfy.database.existingSecret=legacy-db');
    const code = page.locator('#playground-code');
    await expect(code).toContainText('set the external PostgreSQL host');
    await page.locator('input[data-field-key="ntfy.database.external.host"]').fill('postgres.example.com');
    await expect(code).toContainText('ntfy.database.existingSecret=legacy-db');
    await page.locator('[data-section-toggle="External PostgreSQL"]').click();
    await expect(code).toContainText('set the external PostgreSQL URL Secret');
    await page.locator('input[data-field-key="ntfy.database.external.existingSecret"]').fill('external-db');
    await expect(code).toContainText('ntfy.database.external.existingSecret=external-db');
    await expect(code).not.toContainText('ntfy.database.existingSecret=legacy-db');
    await page.locator('[data-section-toggle="PostgreSQL"]').click();
    await page.locator('select[data-field-key="ntfy.database.mode"]').selectOption('sqlite');
    await expect(code).not.toContainText('ntfy.database.enabled=true');
    await expect(code).not.toContainText('ntfy.database.external.existingSecret');
    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(code).toContainText('set an existing Secret for bundled PostgreSQL');
    await page.locator('input[data-field-key="postgresql.auth.existingSecret"]').fill('bundled-db');
    await expect(code).toContainText('postgresql.enabled=true');
    await expect(code).toContainText('postgresql.auth.existingSecret=bundled-db');
    await expect(code).not.toContainText('ntfy.database.external.existingSecret');
  });

  test('shared PostgreSQL values remain literal text in all output formats', async ({ page }) => {
    const payload = '<img data-hf-inert="yes">';
    const params = new URLSearchParams({
      chart: 'ntfy',
      'ntfy.database.mode': 'postgresql',
      'ntfy.database.external.host': payload,
      'ntfy.database.external.existingSecret': 'ntfy-db',
    });
    await page.goto(`/playground?${params.toString()}`);
    for (const mode of ['helm', 'values', 'argocd', 'flux']) {
      await page.locator(`[data-output="${mode}"]`).click();
      await expect(page.locator('#playground-code')).toContainText('data-hf-inert');
      await expect(page.locator('[data-hf-inert="yes"]')).toHaveCount(0);
    }
  });

  test('mongodb arbiter output stays within supported topology combinations', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="mongodb"]').click();

    const architecture = page.locator('select[data-field-key="architecture"]');
    const members = page.locator('input[data-field-key="replicaSet.members"]');
    const arbiter = page.locator('button[data-field-key="arbiter.enabled"]');
    const code = page.locator('#playground-code');

    await arbiter.click();
    await expect(architecture).toHaveValue('replicaset');
    await expect(members).toHaveValue('2');
    await expect(code).toContainText('architecture=replicaset');
    await expect(code).toContainText('replicaSet.members=2');
    await expect(code).toContainText('arbiter.enabled=true');

    await members.fill('3');
    await expect(code).not.toContainText('arbiter.enabled');

    await arbiter.click();
    await architecture.selectOption('standalone');
    await expect(code).not.toContainText('arbiter.enabled');

    await page.goto('/playground?chart=mongodb&architecture=replicaset&replicaSet.members=3&arbiter.enabled=true');
    await expect(page.locator('#playground-code')).not.toContainText('arbiter.enabled');
  });
  test('mongodb backup workload identity supports EKS Pod Identity and IRSA', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="mongodb"]').click();
    await page.locator('[data-section-toggle="S3 Backup"]').click();

    const code = page.locator('#playground-code');
    await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
    await expect(code).toContainText('backup.s3.credentialsFromPodIdentity=true');
    await expect(page.locator('input[data-field-key="backup.s3.region"]')).toHaveValue('us-east-1');

    await page
      .getByText('IRSA Role ARN', { exact: true })
      .locator('xpath=../following-sibling::div//input')
      .fill('arn:aws:iam::123456789012:role/mongodb-backup');
    await expect(code).toContainText('arn:aws:iam::123456789012:role/mongodb-backup');
  });

  test('ntfy defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="ntfy"]').click();

    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('v2.38.4');
    await page.getByRole('button', { name: 'Rate-limited proxy backend', exact: true }).click();
    await expect(page.locator('#playground-code')).toContainText('ntfy.visitorRequests.burst=20');
    await expect(page.locator('#playground-code')).toContainText('ntfy.proxyTrustedHosts=192.0.2.10/32');
    await page.locator('[data-section-toggle="Abuse Ban-Feed"]').click();
    await expect(page.locator('input[data-field-key="ntfy.banFeed.file"]')).toHaveValue('/var/cache/ntfy/ban.log');
    await expect(page.locator('input[data-field-key="ntfy.banFeed.threshold"]')).toHaveValue('100');
    await expect(page.locator('#playground-code')).toContainText('ntfy.banFeed.enabled=true');
    await expect(page.locator('#playground-code')).toContainText('ntfy.banFeed.file=/var/cache/ntfy/ban.log');
  });

  test('ntfy backup workload identity requires its coupled inputs', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="ntfy"]').click();
    await page.locator('[data-section-toggle="S3 Backup"]').click();

    const code = page.locator('#playground-code');
    await expect(code).not.toContainText('backup.s3.credentialsFromPodIdentity');
    await expect(code).not.toContainText('backup.s3.createBucketIfNotExists');
    await expect(code).toContainText('backup.s3.existingSecret=ntfy-backup-s3');

    await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
    await expect(code).toContainText('set backup.s3.region');
    await expect(code).not.toContainText('backup.s3.existingSecret=ntfy-backup-s3');

    await page.locator('input[data-field-key="backup.s3.region"]').fill('us-east-1');
    await expect(code).toContainText('backup.s3.credentialsFromPodIdentity=true');

    await page.locator('button[data-field-key="backup.serviceAccount.create"]').click();
    await expect(code).toContainText('set backup.serviceAccount.name');

    await page.locator('input[data-field-key="backup.serviceAccount.name"]').fill('ntfy-backup');
    await expect(code).toContainText('backup.serviceAccount.name=ntfy-backup');
  });

  test('poznote defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="poznote"]').click();

    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('6.156.2');
    await expect(page.locator('input[data-field-key="containerPorts.http"]')).toHaveValue('80');
    await expect(page.locator('input[data-field-key="service.port"]')).toHaveValue('80');
    await expect(page.locator('input[data-field-key="persistence.data.size"]')).toHaveValue('5Gi');
    await expect(page.locator('#playground-code')).not.toContainText('poznote.sharing.hideRestrictUsers');
    await page.locator('button[data-field-key="poznote.sharing.hideRestrictUsers"]').click();
    await expect(page.locator('#playground-code')).toContainText('poznote.sharing.hideRestrictUsers=true');
  });

  test('redis defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="redis"]').click();

    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('8.12.2');
    await expect(page.locator('select[data-field-key="architecture"]')).toHaveValue('standalone');
  });

  test('redis production scenario uses role-neutral Sentinel nodes', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="redis"]').click();
    await page.locator('.playground-scenario-btn:has-text("Production")').click();

    const code = page.locator('#playground-code');
    await expect(code).toContainText('architecture=sentinel');
    await expect(page.locator('input[data-field-key="node.replicaCount"]')).toHaveValue('3');
    await expect(code).toContainText('node.persistence.enabled=true');
    await expect(code).toContainText('node.resources.limits.memory=2Gi');
    await expect(code).not.toContainText('replication.primary');
    await expect(code).not.toContainText('replication.replica');
  });

  test('redis cluster requires TLS or NetworkPolicy', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="redis"]').click();
    const architecture = page.locator('select[data-field-key="architecture"]');
    const code = page.locator('#playground-code');
    const copy = page.locator('#playground-copy');

    await architecture.selectOption('cluster');
    await expect(code).toContainText('Redis Cluster requires TLS or a NetworkPolicy');
    await expect(copy).toBeDisabled();

    await page.locator('[data-section-toggle="Network"]').click();
    const networkPolicy = page.locator('button[data-field-key="networkPolicy.enabled"]');
    await networkPolicy.click();
    await expect(code).toContainText('architecture=cluster');
    await expect(code).toContainText('networkPolicy.enabled=true');
    await expect(copy).toBeEnabled();
    await networkPolicy.click();

    await page.locator('[data-section-toggle="Memory and Security"]').click();
    const tls = page.locator('button[data-field-key="tls.enabled"]');
    const secret = page.locator('input[data-field-key="tls.existingSecret"]');
    const peerName = page.locator('input[data-field-key="tls.expectedPeerName"]');
    await expect(peerName).toHaveCount(0);
    await tls.click();
    await expect(code).toContainText('set the existing Redis TLS Secret');
    await expect(copy).toBeDisabled();
    await secret.fill('redis-tls');
    await expect(code).toContainText('architecture=cluster');
    await expect(code).toContainText('tls.enabled=true');
    await expect(code).toContainText('tls.existingSecret=redis-tls');
    await expect(copy).toBeEnabled();

    await page.locator('[data-output="values"]').click();
    await expect(peerName).toHaveValue('');
    await expect(code).not.toContainText('expectedPeerName');

    await secret.fill('00123');
    await peerName.fill('00124');
    await expect(code).toContainText('existingSecret: "00123"');
    await expect(code).toContainText('expectedPeerName: "00124"');
    await page.locator('[data-output="helm"]').click();
    await expect(code).toContainText('--set-string tls.existingSecret=00123');
    await expect(code).toContainText('--set-string tls.expectedPeerName=00124');

    await page.locator('[data-output="values"]').click();
    await secret.fill('redis-tls');
    await expect(code).toContainText('existingSecret: "redis-tls"');
    for (const identity of ['redis.example.test', '192.0.2.10']) {
      await peerName.fill(identity);
      await expect(code).toContainText(`expectedPeerName: "${identity}"`);
      await expect(copy).toBeEnabled();
    }

    await tls.click();
    await expect(peerName).toHaveCount(0);
    for (const topology of ['standalone', 'replication', 'sentinel']) {
      await architecture.selectOption(topology);
      await expect(code).not.toContainText('expectedPeerName');
      await expect(copy).toBeEnabled();
    }
  });

  test('redis exposes topology-specific PVC retention policies', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="redis"]').click();
    const whenDeleted = page.locator('select[data-field-key="standalone.persistence.retentionPolicy.whenDeleted"]');
    await whenDeleted.selectOption('Delete');

    await expect(page.locator('#playground-code')).toContainText(
      'standalone.persistence.retentionPolicy.whenDeleted=Delete',
    );
  });

  test('valkey defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="valkey"]').click();

    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue('9.2.2');
    await expect(page.locator('input[data-field-key="tests.image.tag"]')).toHaveValue('9.2.2');
    await expect(page.locator('select[data-field-key="architecture"]')).toHaveValue('standalone');
  });

  test('vaultwarden security defaults stay aligned with the chart', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="vaultwarden"]').click();

    const appVersion = charts.find((chart) => chart.slug === 'vaultwarden')?.appVersion;
    if (!appVersion) throw new Error('Vaultwarden appVersion is missing from the chart catalog');
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue(appVersion);
    await expect(page.locator('input[data-field-key="vaultwarden.proxy.trustedProxies"]')).toHaveValue('local');
    await expect(page.locator('input[data-field-key="vaultwarden.rateLimit.unauthenticated.seconds"]')).toHaveValue(
      '60',
    );
    await expect(page.locator('input[data-field-key="vaultwarden.rateLimit.unauthenticated.maxBurst"]')).toHaveValue(
      '50',
    );

    const serviceLinks = page.locator('button[data-field-key="enableServiceLinks"]');
    const output = page.locator('#playground-code');
    await expect(serviceLinks).toBeVisible();
    await expect(output).not.toContainText('enableServiceLinks');
    await serviceLinks.click();
    await expect(output).toContainText('enableServiceLinks=true');
    await serviceLinks.click();
    await expect(output).not.toContainText('enableServiceLinks');
  });

  test('ente scenarios emit safe HA and managed-service values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="ente"]').click();

    await expect(page.locator('#playground-chart-title')).toContainText('Ente');
    await expect(page.locator('input[data-field-key="museum.api.replicaCount"]')).toHaveValue('1');
    await expect(page.locator('input[data-field-key="storage.s3.bucket"]')).toHaveValue('ente');
    await expect(page.locator('input[data-field-key="storage.s3.existingSecret"]')).toHaveValue('');
    await expect(page.locator('#playground-code')).not.toContainText('storage.s3.existingSecret');

    const listenerPort = page.locator('input[data-field-key="museum.containerPorts.http"]');
    const code = page.locator('#playground-code');
    await listenerPort.fill('2112');
    await expect(listenerPort).toHaveAttribute('aria-invalid', 'true');
    await expect(code).not.toContainText('museum.containerPorts.http=2112');
    await listenerPort.fill('65536');
    await expect(listenerPort).toHaveAttribute('aria-invalid', 'true');
    await expect(code).not.toContainText('museum.containerPorts.http=65536');
    await listenerPort.fill('18080.5');
    await expect(listenerPort).toHaveAttribute('aria-invalid', 'true');
    await expect(code).not.toContainText('museum.containerPorts.http=18080.5');
    await listenerPort.fill('18080');
    await expect(listenerPort).toHaveAttribute('aria-invalid', 'false');
    await expect(code).toContainText('museum.containerPorts.http=18080');

    await page.locator('.playground-scenario-btn:has-text("Application HA")').click();
    await expect(code).toContainText('museum.api.replicaCount=3');
    await expect(code).toContainText('museum.api.skipBackgroundJobs=true');
    await expect(code).toContainText('museum.worker.enabled=true');
    await expect(code).toContainText('pdb.museum.enabled=true');

    await page.locator('.playground-scenario-btn:has-text("Managed Services")').click();
    await expect(code).toContainText('database.mode=external');
    await expect(code).toContainText('postgresql.enabled=false');
    await expect(code).toContainText('externalSecrets.enabled=true');
    await expect(code).toContainText('externalSecrets.items[1].spec.target.name=ente-s3');
    await expect(code).toContainText('externalSecrets.items[2].spec.target.name=ente-postgresql');
    await expect(code).toContainText('externalSecrets.items[3].spec.target.name=ente-backup-s3');
    await expect(code).toContainText('gateway.enabled=true');
    await expect(code).toContainText('backup.enabled=true');
  });

  test('clickhouse emits only explicit valid listener overrides', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="clickhouse"]').click();
    await page.locator('[data-section-toggle="Listener ports"]').click();

    const listener = page.locator('input[data-field-key="containerPorts.http"]');
    const code = page.locator('#playground-code');
    await expect(listener).toHaveValue('');
    await expect(code).not.toContainText('containerPorts.http');

    await listener.fill('65536');
    await expect(code).not.toContainText('containerPorts.http');
    await listener.fill('18123');
    await expect(code).toContainText('containerPorts.http=18123');
    await expect(code).not.toContainText('service.ports.http=18123');
    await listener.clear();
    await expect(code).not.toContainText('containerPorts.http');
  });

  test('bulwark-mail emits independent listener and Service ports', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="bulwark-mail"]').click();

    const listener = page.locator('input[data-field-key="containerPorts.http"]');
    const service = page.locator('input[data-field-key="service.port"]');
    await expect(listener).toHaveValue('3000');
    await expect(service).toHaveValue('3000');

    await listener.fill('18080');
    await service.fill('18081');

    const code = page.locator('#playground-code');
    await expect(code).toContainText('containerPorts.http=18080');
    await expect(code).toContainText('service.port=18081');
  });

  test('bulwark-mail blocks unsafe multi-replica local state', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="bulwark-mail"]').click();

    await page.locator('input[data-field-key="replicaCount"]').fill('2');

    const code = page.locator('#playground-code');
    const copy = page.locator('#playground-copy');
    await expect(code).toContainText('Configuration blocked');
    await expect(code).toContainText('sharedStore.enabled=true');
    await expect(code).toContainText('persistence.enabled=false');
    await expect(copy).toBeDisabled();

    await page.locator('button[data-field-key="sharedStore.enabled"]').click();
    await page.locator('button[data-field-key="persistence.enabled"]').click();

    await expect(code).toContainText('replicaCount=2');
    await expect(code).toContainText('sharedStore.enabled=true');
    await expect(code).toContainText('persistence.enabled=false');
    await expect(copy).toBeEnabled();
  });

  test('changing values updates command output', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    // Change storage size
    const storageInput = page.locator('input[data-field-key="standalone.persistence.size"]');
    await storageInput.clear();
    await storageInput.fill('20Gi');

    const code = page.locator('#playground-code');
    await expect(code).toContainText('standalone.persistence.size=20Gi');
  });

  test('values.yaml output mode works', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    // Change a value first
    const storageInput = page.locator('input[data-field-key="standalone.persistence.size"]');
    await storageInput.clear();
    await storageInput.fill('20Gi');

    // Switch to values.yaml output
    await page.locator('.playground-output-btn[data-output="values"]').click();
    await expect(page.locator('#playground-filename')).toContainText('values.yaml');
    await expect(page.locator('#playground-code')).toContainText('persistence');
  });

  test('helm output escapes comma-separated set values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="phpmyadmin"]').click();

    await page.locator('[data-section-toggle="Multi-Server"]').click();
    await expect(page.locator('#playground-code')).toContainText(
      String.raw`phpmyadmin.hosts='mysql-primary.svc\,mysql-replica.svc'`,
    );
    await expect(page.locator('#playground-code')).toContainText(String.raw`phpmyadmin.ports='3306\,3306'`);
    await expect(page.locator('#playground-code')).toContainText(String.raw`phpmyadmin.verboses='Primary\,Replica'`);
  });

  test('gitea database mode choices stay renderable', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="gitea"]').click();
    await page.locator('[data-section-toggle="Database"]').click();

    const databaseMode = page.locator('select[data-field-key="database.mode"]');
    await expect(databaseMode.locator('option[value="mysql"]')).toHaveCount(0);
    await expect(databaseMode.locator('option[value="postgresql"]')).toHaveCount(1);

    const postgresqlToggle = page.locator('button[data-field-key="postgresql.enabled"]');

    await databaseMode.selectOption('postgresql');
    await expect(page.locator('#playground-code')).toContainText('database.mode=postgresql');
    await expect(page.locator('#playground-code')).toContainText('postgresql.enabled=true');
    await expect(page.locator('#playground-code')).toContainText('postgresql.auth.password=change-me-gitea-postgresql');

    await databaseMode.selectOption('sqlite');
    await expect(page.locator('#playground-code')).toContainText('database.mode=sqlite');
    await expect(page.locator('#playground-code')).not.toContainText('postgresql.enabled=true');
    await expect(page.locator('#playground-code')).not.toContainText('postgresql.auth.password=');

    await postgresqlToggle.click();
    await expect(page.locator('#playground-code')).not.toContainText('database.mode=sqlite');
    await expect(page.locator('#playground-code')).toContainText('database.mode=auto');
    await expect(page.locator('#playground-code')).toContainText('postgresql.enabled=true');
    await expect(page.locator('#playground-code')).toContainText('postgresql.auth.password=change-me-gitea-postgresql');

    await postgresqlToggle.click();
    await databaseMode.selectOption('external');
    await expect(page.locator('#playground-code')).toContainText('database.mode=external');
    await postgresqlToggle.click();
    await expect(page.locator('#playground-code')).not.toContainText('database.mode=external');
    await expect(page.locator('#playground-code')).toContainText('database.mode=auto');
    await expect(page.locator('#playground-code')).toContainText('postgresql.enabled=true');
    await expect(page.locator('#playground-code')).toContainText('postgresql.auth.password=change-me-gitea-postgresql');

    await postgresqlToggle.click();
    await databaseMode.selectOption('postgresql');
    await postgresqlToggle.click();
    await expect(page.locator('#playground-code')).not.toContainText('database.mode=postgresql');
    await expect(page.locator('#playground-code')).not.toContainText('postgresql.enabled=true');
    await expect(page.locator('#playground-code')).not.toContainText('postgresql.auth.password=');

    await page.locator('.playground-chart-btn[data-slug="gitea"]').click();
    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(page.locator('#playground-code')).toContainText('postgresql.enabled=true');
    await expect(page.locator('#playground-code')).toContainText('postgresql.auth.password=change-me-gitea-postgresql');

    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(page.locator('#playground-code')).not.toContainText('postgresql.enabled=true');
    await expect(page.locator('#playground-code')).not.toContainText('postgresql.auth.password=');
  });

  test('gitea postgresql toggle clears external database detection fields', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="gitea"]').click();
    await page.locator('.playground-scenario-btn:has-text("External Database")').click();

    const code = page.locator('#playground-code');
    await expect(code).toContainText('database.mode=external');
    await expect(code).toContainText('database.external.host=postgres.database.svc.cluster.local');
    await expect(code).toContainText('database.external.existingSecret=gitea-db-credentials');

    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(code).not.toContainText('database.mode=external');
    await expect(code).not.toContainText('database.external.host=');
    await expect(code).not.toContainText('database.external.existingSecret=');
    await expect(code).toContainText('postgresql.enabled=true');
    await expect(code).toContainText('postgresql.auth.password=change-me-gitea-postgresql');
  });

  test('scenario buttons apply values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    // Click Production scenario
    const prodBtn = page.locator('.playground-scenario-btn:has-text("Production")');
    if ((await prodBtn.count()) > 0) {
      await prodBtn.click();
      const code = page.locator('#playground-code');
      await expect(code).toContainText('replication.slots.enabled=true');
    }
  });

  test('activation values refresh already rendered controls', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="listmonk"]').click();

    await page.locator('select[data-field-key="database.mode"]').selectOption('external');
    await expect(page.locator('button[data-field-key="postgresql.enabled"]')).toHaveClass(/bg-border/);
    await expect(page.locator('#playground-code')).toContainText('database.mode=external');
    await expect(page.locator('#playground-code')).toContainText('postgresql.enabled=false');
    await expect(page.locator('#playground-code')).toContainText('database.external.name=listmonk');
    await expect(page.locator('#playground-code')).toContainText('database.external.username=listmonk');

    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(page.locator('select[data-field-key="database.mode"]')).toHaveValue('auto');
    await expect(page.locator('#playground-code')).not.toContainText('database.mode=external');
    await expect(page.locator('#playground-code')).not.toContainText('postgresql.enabled=false');

    await page.locator('button[data-field-key="postgresql.enabled"]').click();
    await expect(page.locator('select[data-field-key="database.mode"]')).toHaveValue('external');
    await expect(page.locator('#playground-code')).toContainText('database.mode=external');
    await expect(page.locator('#playground-code')).toContainText('postgresql.enabled=false');
    await expect(page.locator('#playground-code')).toContainText('database.external.name=listmonk');

    await page.locator('select[data-field-key="database.mode"]').selectOption('auto');
    await expect(page.locator('button[data-field-key="postgresql.enabled"]')).toHaveClass(/bg-primary/);

    await page.locator('[data-section-toggle="External Database"]').click();
    await page.locator('input[data-field-key="database.external.host"]').fill('postgres.example.com');
    await page.locator('input[data-field-key="database.external.existingSecret"]').fill('listmonk-db');

    await expect(page.locator('select[data-field-key="database.mode"]')).toHaveValue('external');
    await expect(page.locator('button[data-field-key="postgresql.enabled"]')).toHaveClass(/bg-border/);
    await expect(page.locator('#playground-code')).toContainText('database.mode=external');
    await expect(page.locator('#playground-code')).toContainText('postgresql.enabled=false');
    await expect(page.locator('#playground-code')).toContainText('database.external.host=postgres.example.com');
    await expect(page.locator('#playground-code')).toContainText('database.external.existingSecret=listmonk-db');

    await page.locator('select[data-field-key="database.mode"]').selectOption('postgresql');
    await expect(page.locator('button[data-field-key="postgresql.enabled"]')).toHaveClass(/bg-primary/);
    await expect(page.locator('#playground-code')).not.toContainText('database.mode=external');
    await expect(page.locator('#playground-code')).not.toContainText('database.external.');
  });

  test('apache basic auth scenario emits external secrets values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="apache"]').click();

    await page.locator('.playground-scenario-btn:has-text("Basic Auth")').click();
    const code = page.locator('#playground-code');

    await expect(code).toContainText('basicAuth.enabled=true');
    await expect(code).toContainText('basicAuth.existingSecret=apache-basicauth');
    await expect(code).toContainText('externalSecrets.enabled=true');
    await expect(code).toContainText('externalSecrets.secretStoreRef.kind=ClusterSecretStore');
    await expect(code).toContainText('externalSecrets.data[0].remoteRef.key=apache/basicauth');
  });

  test('apache production scenario emits resources and disruption budget values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="apache"]').click();

    await page.locator('.playground-scenario-btn:has-text("Production")').click();
    const code = page.locator('#playground-code');

    await expect(code).toContainText('replicaCount=3');
    await expect(code).toContainText('resources.requests.cpu=100m');
    await expect(code).toContainText('resources.requests.memory=128Mi');
    await expect(code).toContainText('resources.limits.cpu=1');
    await expect(code).toContainText('resources.limits.memory=512Mi');
    await expect(code).toContainText('pdb.enabled=true');
    await expect(code).toContainText('networkPolicy.ingress.enabled=false');
  });

  test('apache optional networking fields remain opt-in', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="apache"]').click();

    await page.locator('[data-section-toggle="Ingress"]').click();
    const code = page.locator('#playground-code');
    await expect(code).not.toContainText('ingress.tls[0].secretName');
    await expect(code).not.toContainText('ingress.ingressClassName');

    await page.locator('[data-section-toggle="Service IP Family"]').click();
    await expect(code).not.toContainText('service.ipFamilyPolicy');
    await expect(code).not.toContainText('service.ipFamilies[0]');

    await page.locator('select[data-field-key="service.ipFamilyPolicy"]').selectOption('SingleStack');
    await page.locator('select[data-field-key="service.ipFamilies[0]"]').selectOption('IPv4');
    await expect(code).toContainText('service.ipFamilyPolicy=SingleStack');
    await expect(code).toContainText('service.ipFamilies[0]=IPv4');
  });

  test('apache expanded sections preserve secure chart defaults', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="apache"]').click();

    await page.locator('[data-section-toggle="Metrics"]').click();
    const code = page.locator('#playground-code');
    await expect(code).toContainText('serverStatus.enabled=true');
    await expect(code).toContainText('serverStatus.require=local');
    await expect(code).not.toContainText('serverStatus.require=all granted');

    await page.locator('[data-section-toggle="Network Policy"]').click();
    await expect(code).toContainText('networkPolicy.ingress.enabled=false');
    await expect(code).toContainText('networkPolicy.egress.allowInternet=true');
    await expect(code).not.toContainText('networkPolicy.egress.allowInternet=false');
  });

  test('ddns-updater ingress emits chart values contract fields', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="ddns-updater"]').click();

    await page.locator('[data-section-toggle="Ingress"]').click();
    const code = page.locator('#playground-code');

    await expect(code).toContainText('ingress.enabled=true');
    await expect(code).toContainText('ingress.hosts[0].host=ddns.example.com');
    await expect(code).toContainText('ingress.hosts[0].paths[0].path=/');
    await expect(code).toContainText('ingress.hosts[0].paths[0].pathType=Prefix');
    await expect(code).not.toContainText('ingress.hostname');
  });

  test('changedetection production scenario emits browser ingress and external secrets values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="changedetection"]').click();

    await page.locator('.playground-scenario-btn:has-text("Production")').click();
    const code = page.locator('#playground-code');

    await expect(code).toContainText('changedetection.baseUrl=https://changes.example.com');
    await expect(code).toContainText('browser.enabled=true');
    await expect(code).toContainText('browser.resources.limits.memory=2Gi');
    await expect(code).toContainText('ingress.enabled=true');
    await expect(code).toContainText('ingress.tls[0].secretName=changedetection-tls');
    await expect(code).toContainText('externalSecrets.enabled=true');
    await expect(code).toContainText('externalSecrets.secretStoreRef.kind=ClusterSecretStore');
    await expect(code).toContainText('externalSecrets.data[0].remoteRef.key=changedetection/app');
  });

  test('cloudflared production scenario emits secret availability and monitoring values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="cloudflared"]').click();

    await page.locator('.playground-scenario-btn:has-text("Production")').click();
    const code = page.locator('#playground-code');

    await expect(code).toContainText('tunnel.quickTunnel.enabled=false');
    await expect(code).toContainText('tunnel.existingSecret=cloudflare-tunnel');
    await expect(code).toContainText('replicaCount=2');
    await expect(code).toContainText('pdb.enabled=true');
    await expect(code).toContainText('metrics.enabled=true');
    await expect(code).toContainText('serviceMonitor.enabled=true');
    await expect(code).toContainText('serviceMonitor.interval=30s');
  });

  test('wordpress playground emits the security update and complete custom egress rule', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="wordpress"]').click();

    const wordpress = charts.find((chart) => chart.slug === 'wordpress');
    expect(wordpress?.appVersion).toBeTruthy();
    await expect(page.locator('input[data-field-key="image.tag"]')).toHaveValue(`${wordpress?.appVersion}-apache`);
    await page.locator('input[data-field-key="containerPorts.http"]').fill('8080');
    await page.locator('[data-section-toggle="Production Controls"]').click();
    await page.locator('button[data-field-key="networkPolicy.enabled"]').click();
    await page.locator('button[data-field-key="networkPolicy.egress.enabled"]').click();
    await page
      .locator('input[data-field-key="networkPolicy.egress.extraEgress[0].to[0].ipBlock.cidr"]')
      .fill('10.30.0.0/16');
    await page
      .locator('select[data-field-key="networkPolicy.egress.extraEgress[0].ports[0].protocol"]')
      .selectOption('UDP');
    await page.locator('input[data-field-key="networkPolicy.egress.extraEgress[0].ports[0].port"]').fill('5353');

    const code = page.locator('#playground-code');
    await expect(code).toContainText('containerPorts.http=8080');
    await expect(code).toContainText('networkPolicy.enabled=true');
    await expect(code).toContainText('networkPolicy.egress.enabled=true');
    await expect(code).toContainText('networkPolicy.egress.extraEgress[0].to[0].ipBlock.cidr=10.30.0.0/16');
    await expect(code).toContainText('networkPolicy.egress.extraEgress[0].ports[0].protocol=UDP');
    await expect(code).toContainText('networkPolicy.egress.extraEgress[0].ports[0].port=5353');

    await page.locator('.playground-output-btn[data-output="values"]').click();
    await expect(code).toContainText('cidr: 10.30.0.0/16');
    await expect(code).toContainText('protocol: UDP');
    await expect(code).toContainText('port: 5353');
  });

  test('discount-bandit playground emits chart contract fields', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="discount-bandit"]').click();

    await page.locator('[data-section-toggle="Database"]').click();
    await expect(page.locator('#playground-code')).not.toContainText('database.external.host');
    await expect(page.locator('#playground-code')).not.toContainText('database.external.existingSecret');

    await page.locator('.playground-scenario-btn:has-text("SQLite Dev")').click();
    await expect(page.locator('#playground-code')).toContainText('database.mode=sqlite');
    await expect(page.locator('#playground-code')).toContainText('database.sqlite.enabled=true');
    await expect(page.locator('#playground-code')).not.toContainText('database.external.host');
    await expect(page.locator('#playground-code')).not.toContainText('database.external.existingSecret');

    await page.locator('[data-section-toggle="Resources"]').click();
    await expect(page.locator('#playground-code')).toContainText('resources.requests.cpu=250m');
    await expect(page.locator('#playground-code')).toContainText('resources.limits.cpu=1000m');
    await expect(page.locator('#playground-code')).toContainText(
      'podSecurityContext.seccompProfile.type=RuntimeDefault',
    );
    await expect(page.locator('#playground-code')).toContainText('securityContext.allowPrivilegeEscalation=false');

    await page.locator('.playground-scenario-btn:has-text("External MySQL + ESO")').click();
    await expect(page.locator('#playground-code')).toContainText('database.mode=external');
    await expect(page.locator('#playground-code')).toContainText('database.external.host=mysql.example.internal');
    await expect(page.locator('#playground-code')).toContainText('externalSecrets.database.enabled=true');
    await expect(page.locator('#playground-code')).toContainText(
      'externalSecrets.database.passwordRemoteRef.key=databases/discount-bandit',
    );
    await expect(page.locator('#playground-code')).not.toContainText('database.external.existingSecret');
    await expect(page.locator('#playground-code')).not.toContainText('database.external.password');

    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="discount-bandit"]').click();
    await page.locator('.playground-scenario-btn:has-text("Production")').click();
    await expect(page.locator('#playground-code')).toContainText('gatewayAPI.enabled=true');
    await expect(page.locator('#playground-code')).toContainText(
      String.raw`--set 'networkPolicy.ingress.extraFrom[0].namespaceSelector.matchLabels.kubernetes\.io/metadata\.name'=gateway-system`,
    );
    await page.locator('.playground-output-btn[data-output="values"]').click();
    await expect(page.locator('#playground-code')).toContainText('kubernetes.io/metadata.name: gateway-system');
    await page.locator('.playground-output-btn[data-output="helm"]').click();
    await expect(page.locator('#playground-code')).toContainText(
      'externalSecrets.app.appKeyRemoteRef.key=apps/discount-bandit',
    );
    await expect(page.locator('#playground-code')).not.toContainText(
      'externalSecrets.app.exchangeRateApiKeyRemoteRef.key',
    );
    await expect(page.locator('#playground-code')).not.toContainText('externalSecrets.database.enabled');
  });

  test('dolibarr playground emits chart contract fields', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="dolibarr"]').click();

    await page.locator('[data-section-toggle="External Secrets"]').click();
    let code = page.locator('#playground-code');
    await expect(code).toContainText('externalSecrets.enabled=true');
    await expect(code).toContainText('admin.existingSecret=dolibarr-admin-credentials');
    await expect(code).toContainText('externalSecrets.data[0].secretKey=admin-password');
    await expect(code).toContainText('admin.existingSecretPasswordKey=admin-password');
    await expect(code).toContainText('externalSecrets.data[0].remoteRef.key=apps/dolibarr');
    await expect(code).toContainText('externalSecrets.data[0].remoteRef.property=admin-password');

    const adminSecretKey = page.locator('input[data-field-key="externalSecrets.data[0].secretKey"]');
    await adminSecretKey.clear();
    await adminSecretKey.fill('custom-admin-password');
    await expect(code).toContainText('externalSecrets.data[0].secretKey=custom-admin-password');
    await expect(code).toContainText('admin.existingSecretPasswordKey=custom-admin-password');

    await page.locator('.playground-scenario-btn:has-text("Production")').click();
    code = page.locator('#playground-code');

    await expect(code).toContainText('dolibarr.siteUrl=https://erp.example.com');
    await expect(code).toContainText('externalSecrets.enabled=true');
    await expect(code).toContainText('admin.existingSecret=dolibarr-admin-secret');
    await expect(code).toContainText('externalSecrets.data[0].secretKey=admin-password');
    await expect(code).toContainText('mysql.standalone.persistence.size=20Gi');
    await expect(code).toContainText('persistence.documents.size=20Gi');
    await expect(code).toContainText('ingress.hosts[0].host=erp.example.com');
    await expect(code).toContainText('backup.enabled=true');
    await expect(code).toContainText('backup.s3.existingSecret=dolibarr-s3-credentials');
    await expect(code).not.toContainText('--set persistence.size=');
    await expect(code).not.toContainText('--set ingress.hostname=');
  });
  test('copy button is enabled after selection', async ({ page }) => {
    await page.goto('/playground');
    const copyBtn = page.locator('#playground-copy');
    await expect(copyBtn).toBeDisabled();
    await page.locator('.playground-chart-btn').first().click();
    await expect(copyBtn).toBeEnabled();
  });

  test('share button is enabled after selection', async ({ page }) => {
    await page.goto('/playground');
    const shareBtn = page.locator('#playground-share');
    await expect(shareBtn).toBeDisabled();
    await page.locator('.playground-chart-btn[data-slug="redis"]').click();
    await expect(shareBtn).toBeEnabled();
  });

  test('URL state updates with chart selection', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="redis"]').click();
    await page.waitForTimeout(300);
    expect(page.url()).toContain('chart=redis');
  });

  test('loads state from URL params', async ({ page }) => {
    await page.goto('/playground?chart=postgresql&standalone.persistence.size=50Gi');
    await expect(page.locator('#playground-chart-title')).toContainText('PostgreSQL');
    await expect(page.locator('#playground-code')).toContainText('standalone.persistence.size=50Gi');
  });

  test('search filter works', async ({ page }) => {
    await page.goto('/playground');
    const searchInput = page.locator('#playground-search');
    await searchInput.fill('redis');

    const visibleBtns = page.locator('.playground-chart-btn:visible');
    expect(await visibleBtns.count()).toBeGreaterThanOrEqual(1);
    expect(await visibleBtns.count()).toBeLessThan(10);
  });

  test('diff view shows changed values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    // Initially no changes
    await expect(page.locator('#playground-diff')).toBeHidden();

    // Change a value
    const storageInput = page.locator('input[data-field-key="standalone.persistence.size"]');
    await storageInput.clear();
    await storageInput.fill('20Gi');

    await expect(page.locator('#playground-diff')).toBeVisible();
    await expect(page.locator('#playground-diff-count')).toContainText('1');
  });

  test('collapsible sections expand on toggle click', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    // Backup section should be collapsed — child fields hidden
    const backupFields = page.locator('[data-group-fields="S3 Backup"]');
    await expect(backupFields).toHaveCSS('max-height', '0px');

    // Click the section toggle to expand
    await page.locator('[data-section-toggle="S3 Backup"]').click();
    await page.waitForTimeout(300);

    // Child fields should now be visible
    await expect(page.locator('input[data-field-key="backup.schedule"]')).toBeVisible();
    await expect(page.locator('input[data-field-key="backup.s3.bucket"]')).toBeVisible();

    // Output should include backup.enabled=true
    await expect(page.locator('#playground-code')).toContainText('backup.enabled=true');
  });

  test('collapsible sections collapse and reset values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    // Expand production security
    await page.locator('[data-section-toggle="Production Security"]').click();
    await page.waitForTimeout(300);

    // Enable replication slots
    const slotsToggle = page.locator('button[data-field-key="replication.slots.enabled"]');
    await slotsToggle.click();
    await expect(page.locator('#playground-code')).toContainText('replication.slots.enabled=true');

    // Collapse production security - values should reset
    await page.locator('[data-section-toggle="Production Security"]').click();
    await page.waitForTimeout(300);

    // Output should no longer contain replication slots
    await expect(page.locator('#playground-code')).not.toContainText('replication.slots.enabled');
  });

  test('scenario auto-expands collapsible sections', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    // Click Production scenario
    await page.locator('.playground-scenario-btn:has-text("Production")').click();
    await page.waitForTimeout(300);

    // Backup and production security sections should auto-expand
    await expect(page.locator('input[data-field-key="backup.schedule"]')).toBeVisible();
    await expect(page.locator('button[data-field-key="replication.slots.enabled"]')).toBeVisible();

    // Output should contain backup and resources values
    await expect(page.locator('#playground-code')).toContainText('backup.enabled=true');
  });

  test('scenario-only values are removed when their section is collapsed', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="liwan"]').click();

    await page.locator('.playground-scenario-btn:has-text("Dual Stack")').click();
    await expect(page.locator('#playground-code')).toContainText('service.ipFamilies[0]=IPv4');
    await expect(page.locator('#playground-code')).toContainText('service.ipFamilies[1]=IPv6');

    await page.locator('[data-section-toggle="Service IP Family"]').click();
    await expect(page.locator('#playground-code')).not.toContainText('service.ipFamilies[1]');
  });

  test('scenario-only array values do not duplicate edited primary values', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="liwan"]').click();

    await page.locator('.playground-scenario-btn:has-text("Dual Stack")').click();
    await page.locator('select[data-field-key="service.ipFamilies[0]"]').selectOption('IPv6');

    await expect(page.locator('#playground-code')).toContainText('service.ipFamilies[0]=IPv6');
    await expect(page.locator('#playground-code')).not.toContainText('service.ipFamilies[1]=IPv6');
  });

  test('scenario-only secondary family is removed for SingleStack policy', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="liwan"]').click();

    await page.locator('.playground-scenario-btn:has-text("Dual Stack")').click();
    await page.locator('select[data-field-key="service.ipFamilyPolicy"]').selectOption('SingleStack');

    await expect(page.locator('#playground-code')).toContainText('service.ipFamilyPolicy=SingleStack');
    await expect(page.locator('#playground-code')).not.toContainText('service.ipFamilies[1]');
  });

  test('scenario-only values follow their collapsible section ownership', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    await page.locator('.playground-scenario-btn:has-text("Production")').click();
    await expect(page.locator('#playground-code')).toContainText('replication.wal.maxSlotWalKeepSize=8GB');

    await page.locator('[data-section-toggle="Production Security"]').click();
    await expect(page.locator('#playground-code')).not.toContainText('replication.wal.maxSlotWalKeepSize');
  });

  test('PostgreSQL keeps legacy Service links opt-in', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();

    const output = page.locator('#playground-code');
    const serviceLinks = page.locator('button[data-field-key="enableServiceLinks"]');
    await expect(output).not.toContainText('enableServiceLinks');
    await serviceLinks.click();
    await expect(output).toContainText('enableServiceLinks=true');
    await serviceLinks.click();
    await expect(output).not.toContainText('enableServiceLinks');
  });

  test('PostgreSQL retention controls follow the selected architecture', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();
    await page.locator('[data-section-toggle="PVC Retention"]').click();

    const standalonePolicy = page.locator(
      'select[data-field-key="standalone.persistence.retentionPolicy.whenDeleted"]',
    );
    const primaryPolicy = page.locator(
      'select[data-field-key="replication.primary.persistence.retentionPolicy.whenDeleted"]',
    );
    await expect(standalonePolicy).toBeVisible();
    await expect(primaryPolicy).toHaveCount(0);
    await standalonePolicy.selectOption('Delete');
    await expect(page.locator('#playground-code')).toContainText(
      'standalone.persistence.retentionPolicy.whenDeleted=Delete',
    );

    await page.locator('select[data-field-key="architecture"]').selectOption('replication');
    await expect(standalonePolicy).toHaveCount(0);
    await expect(primaryPolicy).toBeVisible();
    await expect(page.locator('#playground-code')).not.toContainText('standalone.persistence.retentionPolicy');
  });

  test('PostgreSQL workload identity requires its coupled inputs', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();
    await page.locator('[data-section-toggle="S3 Backup"]').click();

    await expect(page.locator('#playground-code')).not.toContainText('backup.s3.credentialsFromPodIdentity');
    await expect(page.locator('#playground-code')).not.toContainText('backup.serviceAccount.create');

    await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
    await expect(page.locator('#playground-code')).toContainText('set backup.s3.region');

    await page.locator('input[data-field-key="backup.s3.region"]').fill('us-east-2');
    await expect(page.locator('#playground-code')).toContainText('backup.s3.credentialsFromPodIdentity=true');

    await page.locator('button[data-field-key="backup.serviceAccount.create"]').click();
    await expect(page.locator('#playground-code')).toContainText('set backup.serviceAccount.name');

    await page.locator('input[data-field-key="backup.serviceAccount.name"]').fill('postgresql-backup');
    await expect(page.locator('#playground-code')).toContainText('backup.serviceAccount.name=postgresql-backup');
  });

  test('PostgreSQL validates replication slot WAL retention units', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();
    await page.locator('[data-section-toggle="Production Security"]').click();

    const walRetention = page.locator('input[data-field-key="replication.wal.maxSlotWalKeepSize"]');
    await walRetention.fill('8Gi');
    await expect(walRetention).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#playground-code')).toContainText(
      'use -1 or a PostgreSQL memory unit: B, kB, MB, GB, or TB',
    );
    await expect(page.locator('#playground-copy')).toBeDisabled();

    await walRetention.fill('8GB');
    await expect(walRetention).toHaveAttribute('aria-invalid', 'false');
    await expect(page.locator('#playground-code')).toContainText('replication.wal.maxSlotWalKeepSize=8GB');
  });

  test('PostgreSQL section reset rebuilds conditional workload identity controls', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();
    await page.locator('[data-section-toggle="S3 Backup"]').click();
    await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
    await expect(page.locator('input[data-field-key="backup.s3.region"]')).toBeVisible();

    await page.locator('[data-section-toggle="S3 Backup"]').click();
    await page.locator('[data-section-toggle="S3 Backup"]').click();

    await expect(page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]')).toHaveClass(
      /bg-border/,
    );
    await expect(page.locator('input[data-field-key="backup.s3.region"]')).toHaveCount(0);
    await expect(page.locator('#playground-code')).not.toContainText('backup.s3.credentialsFromPodIdentity');
  });

  test('PostgreSQL blocked workload identity state remains synchronized with the URL', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="postgresql"]').click();
    await page.locator('[data-section-toggle="S3 Backup"]').click();
    await page.locator('button[data-field-key="backup.s3.credentialsFromPodIdentity"]').click();
    const region = page.locator('input[data-field-key="backup.s3.region"]');
    await region.fill('us-east-2');
    await expect(page).toHaveURL(/backup.s3.region=us-east-2/);

    await region.fill('');
    await expect(page.locator('#playground-code')).toContainText('set backup.s3.region');
    await expect(page).not.toHaveURL(/backup.s3.region=/);

    await page.reload();
    await expect(page.locator('#playground-code')).toContainText('set backup.s3.region');
    await expect(page.locator('input[data-field-key="backup.s3.region"]')).toHaveValue('');
  });

  test('RabbitMQ exposes the Management UI Referrer-Policy', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="rabbitmq"]').click();
    await page.locator('select[data-field-key="management.referrerPolicy"]').selectOption('same-origin');

    await expect(page.locator('#playground-code')).toContainText('management.referrerPolicy=same-origin');
  });

  test('RabbitMQ exposes resource requests and limits for its init container', async ({ page }) => {
    await page.goto('/playground');
    await page.locator('.playground-chart-btn[data-slug="rabbitmq"]').click();
    await page.locator('[data-section-toggle="Cookie Permissions Init Container"]').click();
    await page.locator('input[data-field-key="initContainerResources.requests.cpu"]').fill('10m');
    await page.locator('input[data-field-key="initContainerResources.limits.memory"]').fill('32Mi');

    const output = page.locator('#playground-code');
    await expect(output).toContainText('initContainerResources.requests.cpu=10m');
    await expect(output).toContainText('initContainerResources.limits.memory=32Mi');
  });
});
