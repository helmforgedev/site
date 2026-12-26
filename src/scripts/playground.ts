interface FieldConfig {
  label: string;
  key: string;
  type: 'text' | 'number' | 'select' | 'toggle';
  default: string;
  min?: string;
  max?: string;
  excludedValues?: number[];
  enables?: string;
  options?: string[];
  valueActivationValues?: Record<string, Record<string, string>>;
  toggleActivationValues?: Record<string, Record<string, string>>;
  activationExpandSections?: Record<string, string[]>;
  activationResetSections?: Record<string, string[]>;
  conflictsWith?: string[];
  conflictResetValues?: Record<string, string>;
  visibleWhen?: Record<string, string>;
  requiredWhen?: Record<string, string>;
  emitDefault?: boolean;
  pattern?: string;
  validationMessage?: string;
  description: string;
}

interface GroupConfig {
  name: string;
  collapsible?: boolean;
  gateField?: string;
  activationValues?: Record<string, string>;
  resetSectionsOnExpand?: string[];
  emitDefaultsOnExpand?: boolean;
  fields: FieldConfig[];
}

interface Scenario {
  label: string;
  description: string;
  values: Record<string, string>;
}

const configs: Record<string, GroupConfig[]> = (window as any).__playgroundConfigs ?? {};
const scenarios: Record<string, Scenario[]> = (window as any).__playgroundScenarios ?? {};

const chartBtns = document.querySelectorAll<HTMLButtonElement>('.playground-chart-btn');
const chartItems = document.querySelectorAll<HTMLElement>('.playground-chart-btn');
const searchInput = document.getElementById('playground-search') as HTMLInputElement | null;
const emptyEl = document.getElementById('playground-empty');
const fieldsEl = document.getElementById('playground-fields');
const controlsEl = document.getElementById('playground-controls');
const titleEl = document.getElementById('playground-chart-title');
const docsLink = document.getElementById('playground-docs-link') as HTMLAnchorElement | null;
const valuesLink = document.getElementById('playground-values-link') as HTMLAnchorElement | null;
const codeEl = document.getElementById('playground-code');
const copyBtn = document.getElementById('playground-copy') as HTMLButtonElement | null;
const shareBtn = document.getElementById('playground-share') as HTMLButtonElement | null;
const downloadBtn = document.getElementById('playground-download') as HTMLButtonElement | null;
const scenariosEl = document.getElementById('playground-scenarios');
const scenarioBtnsEl = document.getElementById('playground-scenario-btns');
const outputBtns = document.querySelectorAll<HTMLButtonElement>('.playground-output-btn');
const filenameEl = document.getElementById('playground-filename');
const deployHint = document.getElementById('playground-deploy-hint');
const diffEl = document.getElementById('playground-diff');
const diffCountEl = document.getElementById('playground-diff-count');
const diffListEl = document.getElementById('playground-diff-list');

type OutputMode = 'helm' | 'values' | 'argocd' | 'flux';
let outputMode: OutputMode = 'helm';
let selectedSlug = '';
let selectedName = '';
let currentValues: Record<string, string> = {};
let manuallyDisabledAutoEnables: Set<string> = new Set();
// Track which collapsible sections are expanded
let expandedSections: Set<string> = new Set();
let scenarioOnlyKeys: Set<string> = new Set();

const linkedFieldValues: Record<string, Record<string, string>> = {
  dolibarr: {
    'externalSecrets.data[0].secretKey': 'admin.existingSecretPasswordKey',
    'admin.existingSecretPasswordKey': 'externalSecrets.data[0].secretKey',
  },
};

const coupledRuleKeysBySlug: Record<string, string[][]> = {
  apache: [
    [
      'networkPolicy.egress.extraEgress[0].to[0].ipBlock.cidr',
      'networkPolicy.egress.extraEgress[0].ports[0].protocol',
      'networkPolicy.egress.extraEgress[0].ports[0].port',
    ],
  ],
};

const giteaPostgresqlPassword = 'change-me-gitea-postgresql';
const mongodbArbiterMemberCounts = new Set(['2', '4', '6']);

function getGroups(slug: string): GroupConfig[] {
  return configs[slug] ?? configs['_default'] ?? [];
}

function getScenarios(slug: string): Scenario[] {
  return scenarios[slug] ?? [];
}

function getFieldDefault(key: string): string | undefined {
  for (const group of getGroups(selectedSlug)) {
    for (const field of group.fields) {
      if (field.key === key) return field.default;
    }
  }

  return undefined;
}

function getFieldConfig(key: string): FieldConfig | undefined {
  for (const group of getGroups(selectedSlug)) {
    const field = group.fields.find((candidate) => candidate.key === key);
    if (field) return field;
  }

  return undefined;
}

function matchesFieldConditions(
  conditions: Record<string, string> | undefined,
  values: Record<string, string>,
): boolean {
  return Object.entries(conditions ?? {}).every(([key, value]) => values[key] === value);
}

function isFieldVisible(field: FieldConfig, values: Record<string, string> = currentValues): boolean {
  return matchesFieldConditions(field.visibleWhen, values);
}

function hasVisibilityDependents(key: string): boolean {
  return getGroups(selectedSlug).some((group) => group.fields.some((field) => key in (field.visibleWhen ?? {})));
}

function isValidNumberValue(field: FieldConfig, value: string): boolean {
  if (field.type !== 'number') return true;
  if (value === '') return field.default === '';
  if (!/^-?\d+$/.test(value)) return false;

  const number = Number(value);
  const minimum = field.min === undefined ? undefined : Number(field.min);
  const maximum = field.max === undefined ? undefined : Number(field.max);
  return (
    Number.isSafeInteger(number) &&
    (minimum === undefined || number >= minimum) &&
    (maximum === undefined || number <= maximum) &&
    !field.excludedValues?.includes(number)
  );
}

function hasMoodleListenerConflict(values: Record<string, string>): boolean {
  return (
    selectedSlug === 'moodle' &&
    values['metrics.enabled'] === 'true' &&
    values['containerPorts.http'] === values['metrics.port']
  );
}

function isValidFieldValue(field: FieldConfig, value: string, values: Record<string, string>): boolean {
  if (field.type === 'toggle' && value !== 'true' && value !== 'false') return false;
  if (!isValidNumberValue(field, value)) return false;
  if (field.pattern !== undefined && value !== '' && !new RegExp(field.pattern).test(value)) return false;
  if (hasMoodleListenerConflict(values) && (field.key === 'containerPorts.http' || field.key === 'metrics.port')) {
    return false;
  }

  return true;
}

function getConfiguredKeys(groups: GroupConfig[]): Set<string> {
  const keys = new Set<string>();
  for (const group of groups) {
    if (group.gateField) keys.add(group.gateField);
    for (const field of group.fields) {
      keys.add(field.key);
    }
  }

  return keys;
}

function normalizeIndexedKey(key: string): string {
  return key.replace(/\[\d+\]/g, '[]');
}

function topLevelKey(key: string): string {
  return key.split(/[.[\]]/, 1)[0] ?? key;
}

function groupKeys(group: GroupConfig): string[] {
  const keys = group.fields.map((field) => field.key);
  if (group.gateField) keys.push(group.gateField);
  return keys;
}

function groupOwnsKey(group: GroupConfig, key: string): boolean {
  const normalizedKey = normalizeIndexedKey(key);
  const root = topLevelKey(key);

  return groupKeys(group).some(
    (groupKey) =>
      normalizeIndexedKey(groupKey) === normalizedKey || (group.collapsible === true && topLevelKey(groupKey) === root),
  );
}

function pruneScenarioOnlyKeys(groups: GroupConfig[]): void {
  for (const key of Array.from(scenarioOnlyKeys)) {
    const owner = groups.find((group) => groupOwnsKey(group, key));
    if (owner?.collapsible && !expandedSections.has(owner.name)) {
      scenarioOnlyKeys.delete(key);
      delete currentValues[key];
      continue;
    }

    if (key.startsWith('service.ipFamilies[') && currentValues['service.ipFamilyPolicy'] === 'SingleStack') {
      scenarioOnlyKeys.delete(key);
      delete currentValues[key];
      continue;
    }

    const normalizedKey = normalizeIndexedKey(key);
    const duplicatesConfiguredField = owner?.fields.some(
      (field) => normalizeIndexedKey(field.key) === normalizedKey && currentValues[field.key] === currentValues[key],
    );
    if (duplicatesConfiguredField) {
      scenarioOnlyKeys.delete(key);
      delete currentValues[key];
    }
  }
}

function createToggleButton(isOn: boolean): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isOn ? 'bg-primary' : 'bg-border'}`;
  btn.innerHTML = `<span class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isOn ? 'translate-x-6' : 'translate-x-1'}"></span>`;
  return btn;
}

function updateToggleVisual(btn: HTMLButtonElement, isOn: boolean) {
  if (btn.hasAttribute('aria-pressed')) {
    btn.setAttribute('aria-pressed', String(isOn));
  }
  btn.className = `relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isOn ? 'bg-primary' : 'bg-border'}`;
  const dot = btn.querySelector('span');
  if (dot) {
    dot.className = `inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isOn ? 'translate-x-6' : 'translate-x-1'}`;
  }
}

function setFieldValue(key: string, value: string): boolean {
  currentValues[key] = value;
  syncLinkedFieldValue(key, value);
  syncDerivedFieldValues();
  return true;
}

function syncDerivedFieldValues() {
  const usesCloudflaredManagedTunnel =
    selectedSlug === 'cloudflared' &&
    ((currentValues['tunnel.token'] ?? '').trim() !== '' ||
      (currentValues['tunnel.existingSecret'] ?? '').trim() !== '');

  if (usesCloudflaredManagedTunnel) {
    currentValues['tunnel.quickTunnel.enabled'] = 'false';
    const btn = controlsEl?.querySelector<HTMLButtonElement>('button[data-field-key="tunnel.quickTunnel.enabled"]');
    if (btn) updateToggleVisual(btn, false);
  }
}

function syncLinkedFieldValue(key: string, value: string) {
  const linkedKey = linkedFieldValues[selectedSlug]?.[key];
  if (!linkedKey) return;

  currentValues[linkedKey] = value;
  const linkedControl = controlsEl?.querySelector<HTMLInputElement | HTMLSelectElement>(
    `[data-field-key="${linkedKey}"]`,
  );
  if (linkedControl && linkedControl.value !== value) {
    linkedControl.value = value;
  }
}

function updateToggleField(key: string, isOn: boolean, manual = false) {
  currentValues[key] = isOn ? 'true' : 'false';
  if (manual) {
    if (isOn) {
      manuallyDisabledAutoEnables.delete(key);
    } else {
      manuallyDisabledAutoEnables.add(key);
    }
  }

  const btn = controlsEl?.querySelector<HTMLButtonElement>(`button[data-field-key="${key}"]`);
  if (btn) updateToggleVisual(btn, isOn);
}

function autoEnableField(key: string) {
  if (manuallyDisabledAutoEnables.has(key)) return;
  updateToggleField(key, true);
}

function setControlValue(key: string, value: string) {
  currentValues[key] = value;
  const control = controlsEl?.querySelector<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>(
    `input[data-field-key="${key}"], select[data-field-key="${key}"], button[data-field-key="${key}"]`,
  );

  if (!control) return;
  if (control instanceof HTMLButtonElement) {
    updateToggleVisual(control, value === 'true');
  } else if (control.value !== value) {
    control.value = value;
  }
}

function enforceFieldConflicts(field: FieldConfig, value: string) {
  const isActive = field.type === 'toggle' ? value === 'true' : value.trim() !== '';
  if (!isActive) return;

  for (const key of field.conflictsWith ?? []) {
    setControlValue(key, field.conflictResetValues?.[key] ?? getFieldDefault(key) ?? '');
  }
}

function ensureGiteaPostgresqlPassword() {
  if (currentValues['postgresql.auth.password']) return;
  setControlValue('postgresql.auth.password', giteaPostgresqlPassword);
}

function clearGiteaPostgresqlSideEffects() {
  setControlValue('postgresql.enabled', 'false');
  setControlValue('postgresql.auth.password', '');
}

function clearGiteaExternalDatabaseDetectionFields() {
  setControlValue('database.external.host', '');
  setControlValue('database.external.existingSecret', '');
}

function applyFieldSideEffects(key: string, value: string) {
  if (selectedSlug === 'n8n') {
    if (key === 'queue.enabled' && value === 'true') {
      setControlValue('postgresql.enabled', 'true');
      setControlValue('redis.enabled', 'true');
      if (!currentValues['postgresql.auth.password']) {
        setControlValue('postgresql.auth.password', 'change-me-n8n-postgresql');
      }
      if (!currentValues['redis.auth.password']) {
        setControlValue('redis.auth.password', 'change-me-n8n-redis');
      }
    }
    if ((key === 'postgresql.enabled' || key === 'redis.enabled') && value === 'false') {
      setControlValue('queue.enabled', 'false');
    }
    return;
  }
  if (selectedSlug === 'moodle') {
    const engines = ['postgresql', 'mysql', 'mariadb'];
    const selectedToggle = engines.find((engine) => key === `${engine}.enabled`);
    const isBundled = engines.some((engine) => currentValues[`${engine}.enabled`] === 'true');
    if ((key === 'database.type' && isBundled) || (selectedToggle && value === 'true')) {
      const selectedEngine = selectedToggle ?? value;
      setControlValue('database.type', selectedEngine);
      for (const engine of engines) {
        setControlValue(`${engine}.enabled`, String(engine === selectedEngine));
      }
    }
    // An external connection stays external when its engine changes.
    return;
  }

  if (selectedSlug === 'mongodb') {
    if (key === 'arbiter.enabled' && value === 'true') {
      setControlValue('architecture', 'replicaset');
      if (!mongodbArbiterMemberCounts.has(currentValues['replicaSet.members'])) {
        setControlValue('replicaSet.members', '2');
      }
    } else if (
      currentValues['arbiter.enabled'] === 'true' &&
      ((key === 'architecture' && value !== 'replicaset') ||
        (key === 'replicaSet.members' && !mongodbArbiterMemberCounts.has(value)))
    ) {
      updateToggleField('arbiter.enabled', false);
    }
    return;
  }

  if (selectedSlug !== 'gitea') return;

  if (key === 'database.mode' && value === 'postgresql') {
    setControlValue('postgresql.enabled', 'true');
    clearGiteaExternalDatabaseDetectionFields();
    ensureGiteaPostgresqlPassword();
  } else if (key === 'database.mode') {
    clearGiteaPostgresqlSideEffects();
  }

  if (key === 'postgresql.enabled' && value === 'true') {
    if (currentValues['database.mode'] === 'sqlite' || currentValues['database.mode'] === 'external') {
      setControlValue('database.mode', 'auto');
    }
    clearGiteaExternalDatabaseDetectionFields();
    ensureGiteaPostgresqlPassword();
  } else if (key === 'postgresql.enabled') {
    if (currentValues['database.mode'] === 'postgresql') {
      setControlValue('database.mode', 'auto');
    }
    setControlValue('postgresql.auth.password', '');
  }
}

function selectChart(slug: string, name: string) {
  selectedSlug = slug;
  selectedName = name;
  currentValues = {};
  manuallyDisabledAutoEnables = new Set();
  expandedSections = new Set();
  scenarioOnlyKeys = new Set();

  // Update button states
  chartBtns.forEach((btn) => {
    if (btn.dataset.slug === slug) {
      btn.classList.add('border-primary/60', 'bg-primary/5');
    } else {
      btn.classList.remove('border-primary/60', 'bg-primary/5');
    }
  });

  // Show config
  if (emptyEl) emptyEl.classList.add('hidden');
  if (fieldsEl) fieldsEl.classList.remove('hidden');
  if (titleEl) titleEl.textContent = name;
  if (docsLink) docsLink.href = `/docs/charts/${slug}`;
  if (valuesLink) valuesLink.href = `https://github.com/helmforgedev/charts/blob/main/charts/${slug}/values.yaml`;
  if (deployHint) deployHint.classList.remove('hidden');
  if (downloadBtn) downloadBtn.disabled = false;

  // Build scenario buttons
  const chartScenarios = getScenarios(slug);
  if (scenariosEl && scenarioBtnsEl) {
    if (chartScenarios.length > 0) {
      scenariosEl.classList.remove('hidden');
      scenarioBtnsEl.innerHTML = '';
      chartScenarios.forEach((scenario) => {
        const btn = document.createElement('button');
        btn.className =
          'playground-scenario-btn px-3 py-1.5 rounded-lg text-xs font-semibold border border-border bg-bg-surface/60 text-text-muted transition-all hover:border-primary/40 hover:text-text-base';
        btn.textContent = scenario.label;
        btn.title = scenario.description;
        btn.addEventListener('click', () => applyScenario(scenario));
        scenarioBtnsEl.appendChild(btn);
      });
    } else {
      scenariosEl.classList.add('hidden');
    }
  }

  // Initialize all field defaults
  const groups = getGroups(slug);
  for (const group of groups) {
    if (group.gateField) {
      currentValues[group.gateField] = 'false';
    }
    for (const field of group.fields) {
      currentValues[field.key] = field.default;
    }
  }

  buildControls();
  updateOutput();
  updateUrlState();
}

function buildControls() {
  if (!controlsEl) return;
  controlsEl.innerHTML = '';

  const groups = getGroups(selectedSlug);

  for (const group of groups) {
    const isCollapsible = group.collapsible === true;
    const isExpanded = expandedSections.has(group.name);

    // Group container
    const groupContainer = document.createElement('div');
    groupContainer.className = 'playground-group';
    groupContainer.dataset.groupName = group.name;

    // Group header
    const groupHeader = document.createElement('div');

    if (isCollapsible) {
      // Collapsible header with toggle
      groupHeader.className =
        'flex items-center justify-between py-2.5 px-3 rounded-xl cursor-pointer select-none transition-all hover:bg-bg-surface/60 border border-transparent' +
        (isExpanded ? ' border-primary/20 bg-bg-surface/40' : '');

      const headerLeft = document.createElement('div');
      headerLeft.className = 'flex items-center gap-2';

      const chevron = document.createElement('svg');
      chevron.className = `w-3.5 h-3.5 text-text-muted transition-transform ${isExpanded ? 'rotate-90' : ''}`;
      chevron.setAttribute('fill', 'none');
      chevron.setAttribute('stroke', 'currentColor');
      chevron.setAttribute('viewBox', '0 0 24 24');
      chevron.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>';

      const headerLabel = document.createElement('span');
      headerLabel.className = 'text-xs font-bold uppercase tracking-[0.12em] text-text-muted';
      headerLabel.textContent = group.name;

      headerLeft.appendChild(chevron);
      headerLeft.appendChild(headerLabel);

      const toggleBtn = createToggleButton(isExpanded);
      toggleBtn.dataset.sectionToggle = group.name;

      // Click on toggle
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleSection(group);
      });

      // Click on header row
      groupHeader.addEventListener('click', () => {
        toggleSection(group);
      });

      groupHeader.appendChild(headerLeft);
      groupHeader.appendChild(toggleBtn);
    } else {
      // Non-collapsible group header
      groupHeader.className = 'text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-2 px-1';
      if (controlsEl.children.length > 0) {
        groupHeader.classList.add('mt-3', 'pt-3', 'border-t', 'border-border');
      }
      groupHeader.textContent = group.name;
    }

    groupContainer.appendChild(groupHeader);

    // Fields container
    const fieldsContainer = document.createElement('div');
    fieldsContainer.className = 'playground-group-fields overflow-hidden transition-all duration-200';
    fieldsContainer.dataset.groupFields = group.name;

    if (isCollapsible && !isExpanded) {
      fieldsContainer.style.maxHeight = '0';
      fieldsContainer.style.opacity = '0';
    } else {
      fieldsContainer.style.maxHeight = 'none';
      fieldsContainer.style.opacity = '1';
    }

    const fieldsInner = document.createElement('div');
    fieldsInner.className = isCollapsible
      ? 'space-y-2 pt-2 pb-1 pl-3 border-l-2 border-primary/20 ml-2 mt-1'
      : 'space-y-2';

    for (const field of group.fields) {
      if (!isFieldVisible(field)) continue;
      const fieldEl = buildFieldControl(field);
      fieldsInner.appendChild(fieldEl);
    }

    fieldsContainer.appendChild(fieldsInner);
    groupContainer.appendChild(fieldsContainer);
    controlsEl.appendChild(groupContainer);
  }
}

function toggleSection(group: GroupConfig) {
  const isExpanded = expandedSections.has(group.name);

  if (isExpanded) {
    // Collapse: reset child fields to defaults and set gate to false
    expandedSections.delete(group.name);
    if (group.gateField) {
      currentValues[group.gateField] = 'false';
    }
    for (const field of group.fields) {
      currentValues[field.key] = field.default;
    }
    for (const key of Object.keys(group.activationValues ?? {})) {
      currentValues[key] = getFieldDefault(key) ?? '';
    }
    syncDerivedFieldValues();
  } else {
    // Expand: set gate to true
    resetAndCollapseSections(group.resetSectionsOnExpand);
    expandedSections.add(group.name);
    if (group.gateField) {
      currentValues[group.gateField] = 'true';
    }
    for (const [key, value] of Object.entries(group.activationValues ?? {})) {
      currentValues[key] = value;
    }
  }

  const controlsVisibility = group.fields.some((field) => hasVisibilityDependents(field.key));
  if (Object.keys(group.activationValues ?? {}).length > 0 || controlsVisibility) {
    buildControls();
    updateOutput();
    updateUrlState();
    return;
  }

  // Update the group visuals
  const groupEl = controlsEl?.querySelector(`[data-group-name="${group.name}"]`);
  if (!groupEl) return;

  const fieldsContainer = groupEl.querySelector(`[data-group-fields="${group.name}"]`) as HTMLElement;
  const toggleBtn = groupEl.querySelector(`[data-section-toggle="${group.name}"]`) as HTMLButtonElement;
  const chevron = groupEl.querySelector('svg');
  const header = groupEl.querySelector(':scope > div:first-child') as HTMLElement;
  const nowExpanded = expandedSections.has(group.name);

  if (fieldsContainer) {
    if (nowExpanded) {
      fieldsContainer.style.maxHeight = fieldsContainer.scrollHeight + 'px';
      fieldsContainer.style.opacity = '1';
      // After transition, set to none so new content isn't clipped
      setTimeout(() => {
        fieldsContainer.style.maxHeight = 'none';
      }, 200);
    } else {
      // First set a concrete height, then collapse
      fieldsContainer.style.maxHeight = fieldsContainer.scrollHeight + 'px';
      requestAnimationFrame(() => {
        fieldsContainer.style.maxHeight = '0';
        fieldsContainer.style.opacity = '0';
      });
    }
  }

  if (toggleBtn) updateToggleVisual(toggleBtn, nowExpanded);
  if (chevron) {
    chevron.classList.toggle('rotate-90', nowExpanded);
  }
  if (header) {
    if (nowExpanded) {
      header.classList.add('border-primary/20', 'bg-bg-surface/40');
      header.classList.remove('border-transparent');
    } else {
      header.classList.remove('border-primary/20', 'bg-bg-surface/40');
      header.classList.add('border-transparent');
    }
  }

  updateOutput();
}

function buildFieldControl(field: FieldConfig): HTMLElement {
  const div = document.createElement('div');
  div.className = 'flex items-center justify-between gap-4';
  div.dataset.fieldKey = field.key;

  const labelDiv = document.createElement('div');
  labelDiv.className = 'min-w-0';
  labelDiv.innerHTML = `
    <div class="text-sm font-semibold text-text-base">${field.label}</div>
    <div class="text-xs text-text-muted">${field.description}</div>
  `;

  const controlDiv = document.createElement('div');
  controlDiv.className = 'shrink-0';

  if (field.type === 'select') {
    const select = document.createElement('select');
    select.className =
      'rounded-lg border border-border bg-bg-surface/80 px-3 py-1.5 text-sm text-text-base focus:outline-none focus:ring-2 focus:ring-primary-light';
    select.dataset.fieldKey = field.key;
    (field.options ?? []).forEach((opt) => {
      const option = document.createElement('option');
      option.value = opt;
      option.textContent = opt;
      if (opt === (currentValues[field.key] ?? field.default)) option.selected = true;
      select.appendChild(option);
    });
    select.addEventListener('change', () => {
      currentValues[field.key] = select.value;
      enforceFieldConflicts(field, select.value);
      const activationValues = field.valueActivationValues?.[select.value];
      const expandSections = field.activationExpandSections?.[select.value];
      const resetSections = field.activationResetSections?.[select.value];
      if (activationValues || expandSections || resetSections) {
        for (const [key, value] of Object.entries(activationValues ?? {})) {
          currentValues[key] = value;
        }
        expandConfiguredSections(expandSections);
        resetAndCollapseSections(resetSections);
        buildControls();
        updateOutput();
        updateUrlState();
        return;
      }
      syncLinkedFieldValue(field.key, select.value);
      if (field.enables) autoEnableField(field.enables);
      applyFieldSideEffects(field.key, select.value);
      if (hasVisibilityDependents(field.key)) buildControls();
      updateOutput();
    });
    controlDiv.appendChild(select);
  } else if (field.type === 'toggle') {
    const isOn = (currentValues[field.key] ?? field.default) === 'true';
    const btn = createToggleButton(isOn);
    btn.dataset.fieldKey = field.key;
    btn.setAttribute('aria-label', field.label);
    btn.setAttribute('aria-pressed', String(isOn));
    btn.addEventListener('click', () => {
      const wasOn = currentValues[field.key] === 'true';
      const nextValue = wasOn ? 'false' : 'true';
      updateToggleField(field.key, nextValue === 'true', true);
      enforceFieldConflicts(field, nextValue);
      const activationValues = field.toggleActivationValues?.[nextValue];
      const expandSections = field.activationExpandSections?.[nextValue];
      const resetSections = field.activationResetSections?.[nextValue];
      if (activationValues || expandSections || resetSections) {
        for (const [key, value] of Object.entries(activationValues ?? {})) {
          currentValues[key] = value;
        }
        expandConfiguredSections(expandSections);
        resetAndCollapseSections(resetSections);
        buildControls();
        updateOutput();
        updateUrlState();
        return;
      }
      applyFieldSideEffects(field.key, currentValues[field.key]);
      if (hasVisibilityDependents(field.key)) buildControls();
      updateOutput();
    });
    controlDiv.appendChild(btn);
  } else if (field.type === 'number') {
    const input = document.createElement('input');
    input.type = 'number';
    input.min = field.min ?? '1';
    input.max = field.max ?? '10';
    input.value = currentValues[field.key] ?? field.default;
    input.dataset.fieldKey = field.key;
    input.className =
      'w-20 rounded-lg border border-border bg-bg-surface/80 px-3 py-1.5 text-sm text-text-base text-center focus:outline-none focus:ring-2 focus:ring-primary-light';
    input.addEventListener('input', () => {
      const candidateValues = { ...currentValues, [field.key]: input.value };
      const valid = !input.validity.badInput && isValidFieldValue(field, input.value, candidateValues);
      const reserved = field.excludedValues?.includes(Number(input.value)) === true;
      input.setCustomValidity(
        valid
          ? ''
          : reserved
            ? `${input.value} is reserved for another listener`
            : 'Enter a valid, non-conflicting value.',
      );
      input.setAttribute('aria-invalid', String(!valid));
      if (!valid) {
        updateOutput();
        return;
      }
      setFieldValue(field.key, input.value);
      enforceFieldConflicts(field, input.value);
      if (field.enables) autoEnableField(field.enables);
      applyFieldSideEffects(field.key, input.value);
      updateOutput();
    });
    controlDiv.appendChild(input);
  } else {
    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentValues[field.key] ?? field.default;
    input.dataset.fieldKey = field.key;
    input.className =
      'w-36 rounded-lg border border-border bg-bg-surface/80 px-3 py-1.5 text-sm text-text-base focus:outline-none focus:ring-2 focus:ring-primary-light';
    input.addEventListener('input', () => {
      const candidateValues = { ...currentValues, [field.key]: input.value };
      const valid = isValidFieldValue(field, input.value, candidateValues);
      input.setCustomValidity(valid ? '' : (field.validationMessage ?? 'Enter a valid value.'));
      input.setAttribute('aria-invalid', String(!valid));
      setFieldValue(field.key, input.value);
      enforceFieldConflicts(field, input.value);
      if (field.enables) autoEnableField(field.enables);
      updateOutput();
    });
    controlDiv.appendChild(input);
  }

  div.appendChild(labelDiv);
  div.appendChild(controlDiv);
  return div;
}

function expandConfiguredSections(sectionNames?: string[]) {
  if (!sectionNames?.length) return;

  const sections = new Set(sectionNames);
  for (const group of getGroups(selectedSlug)) {
    if (!sections.has(group.name)) continue;
    resetAndCollapseSections(group.resetSectionsOnExpand);
    expandedSections.add(group.name);
    for (const [key, value] of Object.entries(group.activationValues ?? {})) {
      currentValues[key] = value;
    }
    if (group.gateField) {
      currentValues[group.gateField] = 'true';
    }
  }
}

function resetAndCollapseSections(sectionNames?: string[]) {
  if (!sectionNames?.length) return;

  const sections = new Set(sectionNames);
  for (const group of getGroups(selectedSlug)) {
    if (!sections.has(group.name)) continue;
    if (group.gateField) {
      currentValues[group.gateField] = 'false';
    }
    for (const field of group.fields) {
      currentValues[field.key] = field.default;
    }
    expandedSections.delete(group.name);
  }
}

function applyScenario(scenario: Scenario) {
  const groups = getGroups(selectedSlug);
  const configuredKeys = getConfiguredKeys(groups);
  manuallyDisabledAutoEnables = new Set();

  // Reset all to defaults
  for (const group of groups) {
    if (group.gateField) {
      currentValues[group.gateField] = 'false';
    }
    for (const field of group.fields) {
      currentValues[field.key] = field.default;
    }
  }
  expandedSections.clear();
  scenarioOnlyKeys.clear();

  // Apply scenario values
  for (const [key, val] of Object.entries(scenario.values)) {
    currentValues[key] = val;
    if (!configuredKeys.has(key)) {
      scenarioOnlyKeys.add(key);
    }
  }

  // Determine which collapsible sections should be expanded
  for (const group of groups) {
    if (!group.collapsible) continue;
    if (group.gateField && currentValues[group.gateField] === 'true') {
      expandedSections.add(group.name);
    } else if (!group.gateField) {
      // Resources-type: expand if any field changed from default
      const hasChange = group.fields.some((f) => currentValues[f.key] !== f.default);
      if (hasChange) expandedSections.add(group.name);
    }
  }

  // Rebuild controls to reflect new state
  buildControls();

  // Highlight active scenario
  document.querySelectorAll('.playground-scenario-btn').forEach((btn) => {
    if (btn.textContent === scenario.label) {
      btn.classList.add('border-primary/60', 'bg-primary/5', 'text-primary-light');
      btn.classList.remove('text-text-muted');
    } else {
      btn.classList.remove('border-primary/60', 'bg-primary/5', 'text-primary-light');
      btn.classList.add('text-text-muted');
    }
  });

  updateOutput();
}

function getChangedValues(): { key: string; value: string; defaultValue: string }[] {
  const groups = getGroups(selectedSlug);
  const changes: { key: string; value: string; defaultValue: string }[] = [];
  pruneScenarioOnlyKeys(groups);
  const emittedKeys = new Set<string>();

  function addChange(key: string, value: string, defaultValue: string): void {
    if (emittedKeys.has(key)) return;
    emittedKeys.add(key);
    changes.push({ key, value, defaultValue });
  }

  for (const group of groups) {
    // For collapsible sections with a gate field, include the gate if enabled
    if (group.gateField && currentValues[group.gateField] === 'true') {
      addChange(group.gateField, 'true', 'false');
    }

    // Only include child fields if section is expanded (or not collapsible)
    if (group.collapsible && !expandedSections.has(group.name)) continue;

    for (const field of group.fields) {
      if (!isFieldVisible(field)) continue;
      const val = currentValues[field.key];
      if (val !== undefined && !isValidFieldValue(field, val, currentValues)) continue;
      if (group.collapsible && expandedSections.has(group.name) && group.emitDefaultsOnExpand !== false) {
        // Expanded collapsible sections normally emit all fields; opt out for read-only tuning groups.
        if (field.emitDefault === false && val === field.default) continue;
        if (val !== undefined && val !== '') {
          addChange(field.key, val, field.default);
        }
      } else if (val !== undefined && val !== '' && (field.emitDefault === true || val !== field.default)) {
        if (field.enables && currentValues[field.enables] === 'true') {
          addChange(field.enables, 'true', 'false');
        }
        addChange(field.key, val, field.default);
      }
    }
  }

  for (const key of scenarioOnlyKeys) {
    const value = currentValues[key];
    const field = getFieldConfig(key);
    if (value !== undefined && value !== '' && (!field || isValidFieldValue(field, value, currentValues))) {
      changes.push({ key, value, defaultValue: '' });
    }
  }

  const usesCloudflaredManagedTunnel =
    selectedSlug === 'cloudflared' &&
    ((currentValues['tunnel.token'] ?? '').trim() !== '' ||
      (currentValues['tunnel.existingSecret'] ?? '').trim() !== '');
  const hasQuickTunnelOverride = changes.some((change) => change.key === 'tunnel.quickTunnel.enabled');
  if (usesCloudflaredManagedTunnel && !hasQuickTunnelOverride) {
    changes.unshift({ key: 'tunnel.quickTunnel.enabled', value: 'false', defaultValue: 'true' });
  }

  pruneIncompleteCoupledRules(changes);

  return changes;
}

function pruneIncompleteCoupledRules(changes: { key: string; value: string; defaultValue: string }[]): void {
  for (const keys of coupledRuleKeysBySlug[selectedSlug] ?? []) {
    const ruleKeys = new Set(keys);
    const emittedRuleKeys = changes.filter((change) => ruleKeys.has(change.key)).map((change) => change.key);

    if (emittedRuleKeys.length === 0 || emittedRuleKeys.length === ruleKeys.size) continue;

    for (let index = changes.length - 1; index >= 0; index -= 1) {
      if (ruleKeys.has(changes[index].key)) changes.splice(index, 1);
    }
  }
}

function buildSetFlags(): string[] {
  return getChangedValues().map((c) => {
    const setter = shouldPreserveString(c.key) ? '--set-string' : '--set';
    return `${setter} ${quoteSetKey(c.key)}=${quoteSetValue(c.value)}`;
  });
}

function quoteSetKey(key: string): string {
  return key.includes('\\') ? `'${key.replace(/'/g, "'\\''")}'` : key;
}

function quoteSetValue(value: string): string {
  const helmEscaped = value.replace(/\\/g, '\\\\').replace(/,/g, '\\,');
  return /[^a-zA-Z0-9_./:@%+=-]/.test(helmEscaped) ? `'${helmEscaped.replace(/'/g, "'\\''")}'` : helmEscaped;
}

function escapeHtml(value: unknown): string {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function generateHelmOutput(): string {
  if (!selectedSlug) return '';
  const flags = buildSetFlags();
  const lines: string[] = [];

  lines.push(`<span class="text-emerald-400">helm</span> install ${selectedSlug} helmforge/${selectedSlug} \\`);
  lines.push(`  --namespace helmforge \\`);

  flags.forEach((flag) => {
    lines.push(`  ${escapeHtml(flag)} \\`);
  });

  lines.push(`  --wait --timeout 5m`);
  return lines.join('\n');
}

function generateValuesYaml(): string {
  if (!selectedSlug) return '';
  const changes = getChangedValues();
  if (changes.length === 0) {
    return '<span class="text-zinc-500"># No values changed from defaults</span>\n<span class="text-zinc-500"># Modify settings above to generate a custom values.yaml</span>';
  }

  const lines: string[] = [];
  lines.push(`<span class="text-zinc-500"># values.yaml for ${escapeHtml(selectedName)}</span>`);
  lines.push(`<span class="text-zinc-500"># Generated at helmforge.dev/playground</span>`);
  lines.push('');

  const tree: Record<string, any> = {};
  changes.forEach(({ key, value }) => {
    setTreeValue(tree, key, coerceValue(key, value));
  });

  function renderYaml(obj: any, indent: number): void {
    if (Array.isArray(obj)) {
      obj.forEach((item) => {
        const pad = '  '.repeat(indent);
        if (typeof item === 'object' && item !== null) {
          lines.push(`${pad}-`);
          renderYaml(item, indent + 1);
        } else {
          lines.push(`${pad}- ${escapeHtml(item)}`);
        }
      });
      return;
    }

    for (const [k, v] of Object.entries(obj)) {
      const pad = '  '.repeat(indent);
      if (typeof v === 'object' && v !== null) {
        lines.push(`${pad}<span class="text-sky-400">${escapeHtml(k)}</span>:`);
        renderYaml(v, indent + 1);
      } else if (typeof v === 'boolean') {
        lines.push(
          `${pad}<span class="text-sky-400">${escapeHtml(k)}</span>: <span class="text-amber-300">${escapeHtml(v)}</span>`,
        );
      } else if (typeof v === 'number') {
        lines.push(
          `${pad}<span class="text-sky-400">${escapeHtml(k)}</span>: <span class="text-amber-300">${escapeHtml(v)}</span>`,
        );
      } else {
        lines.push(`${pad}<span class="text-sky-400">${escapeHtml(k)}</span>: ${escapeHtml(v)}`);
      }
    }
  }

  renderYaml(tree, 0);
  return lines.join('\n');
}

function generateArgoCdOutput(): string {
  if (!selectedSlug) return '';
  const yaml = generateValuesYaml();
  const indentedYaml = yaml
    .split('\n')
    .map((line) => (line ? `        ${line}` : ''))
    .join('\n');

  return `<span class="text-zinc-500">apiVersion:</span> <span class="text-amber-300">argoproj.io/v1alpha1</span>
<span class="text-zinc-500">kind:</span> <span class="text-amber-300">Application</span>
<span class="text-zinc-500">metadata:</span>
  <span class="text-sky-400">name:</span> <span class="text-amber-300">${selectedSlug}</span>
  <span class="text-sky-400">namespace:</span> <span class="text-amber-300">argocd</span>
<span class="text-zinc-500">spec:</span>
  <span class="text-sky-400">project:</span> <span class="text-amber-300">default</span>
  <span class="text-sky-400">source:</span>
    <span class="text-sky-400">repoURL:</span> <span class="text-emerald-400">https://repo.helmforge.dev</span>
    <span class="text-sky-400">chart:</span> <span class="text-amber-300">${selectedSlug}</span>
    <span class="text-sky-400">targetRevision:</span> <span class="text-emerald-400">"*"</span>
    <span class="text-sky-400">helm:</span>
      <span class="text-sky-400">values: |</span>
${indentedYaml}
  <span class="text-sky-400">destination:</span>
    <span class="text-sky-400">server:</span> <span class="text-emerald-400">https://kubernetes.default.svc</span>
    <span class="text-sky-400">namespace:</span> <span class="text-amber-300">${selectedSlug}</span>
  <span class="text-sky-400">syncPolicy:</span>
    <span class="text-sky-400">automated:</span>
      <span class="text-sky-400">prune:</span> <span class="text-amber-300">true</span>
      <span class="text-sky-400">selfHeal:</span> <span class="text-amber-300">true</span>`;
}

function getPlainArgoCd(): string {
  if (!selectedSlug) return '';
  const yaml = getPlainValuesYaml();
  const indentedYaml = yaml
    .split('\n')
    .map((line) => (line ? `        ${line}` : ''))
    .join('\n');

  return `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: ${selectedSlug}
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://repo.helmforge.dev
    chart: ${selectedSlug}
    targetRevision: "*"
    helm:
      values: |
${indentedYaml}
  destination:
    server: https://kubernetes.default.svc
    namespace: ${selectedSlug}
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
`;
}

function generateFluxCdOutput(): string {
  if (!selectedSlug) return '';
  const yaml = generateValuesYaml();
  const indentedYaml = yaml
    .split('\n')
    .map((line) => (line ? `    ${line}` : ''))
    .join('\n');

  return `<span class="text-zinc-500">apiVersion:</span> <span class="text-amber-300">helm.toolkit.fluxcd.io/v2</span>
<span class="text-zinc-500">kind:</span> <span class="text-amber-300">HelmRelease</span>
<span class="text-zinc-500">metadata:</span>
  <span class="text-sky-400">name:</span> <span class="text-amber-300">${selectedSlug}</span>
  <span class="text-sky-400">namespace:</span> <span class="text-amber-300">${selectedSlug}</span>
<span class="text-zinc-500">spec:</span>
  <span class="text-sky-400">interval:</span> <span class="text-amber-300">5m</span>
  <span class="text-sky-400">chart:</span>
    <span class="text-sky-400">spec:</span>
      <span class="text-sky-400">chart:</span> <span class="text-amber-300">${selectedSlug}</span>
      <span class="text-sky-400">sourceRef:</span>
        <span class="text-sky-400">kind:</span> <span class="text-amber-300">HelmRepository</span>
        <span class="text-sky-400">name:</span> <span class="text-amber-300">helmforge</span>
        <span class="text-sky-400">namespace:</span> <span class="text-amber-300">flux-system</span>
  <span class="text-sky-400">values:</span>
${indentedYaml}`;
}

function getPlainFluxCd(): string {
  if (!selectedSlug) return '';
  const yaml = getPlainValuesYaml();
  const indentedYaml = yaml
    .split('\n')
    .map((line) => (line ? `    ${line}` : ''))
    .join('\n');

  return `apiVersion: helm.toolkit.fluxcd.io/v2
kind: HelmRelease
metadata:
  name: ${selectedSlug}
  namespace: ${selectedSlug}
spec:
  interval: 5m
  chart:
    spec:
      chart: ${selectedSlug}
      sourceRef:
        kind: HelmRepository
        name: helmforge
        namespace: flux-system
  values:
${indentedYaml}
`;
}

function getOutputBlockingReason(): string | null {
  if (
    selectedSlug === 'atuin' &&
    controlsEl?.querySelector('input[data-field-key="postgresql.service.port"]:invalid')
  ) {
    return 'Configuration blocked: set a valid value for postgresql.service.port.';
  }
  const invalidField = getGroups(selectedSlug)
    .flatMap((group) => group.fields)
    .find(
      (field) =>
        isFieldVisible(field) &&
        (currentValues[field.key] ?? '') !== '' &&
        !isValidFieldValue(field, currentValues[field.key] ?? '', currentValues),
    );
  if (invalidField) {
    return `Configuration blocked: ${invalidField.validationMessage ?? `set a valid value for ${invalidField.key}`}.`;
  }

  if (selectedSlug === 'ntfy') {
    const databaseMode = currentValues['ntfy.database.mode'];
    const bundled = currentValues['postgresql.enabled'] === 'true';
    const legacy = currentValues['ntfy.database.enabled'] === 'true';
    const external = expandedSections.has('External PostgreSQL');
    if (databaseMode === 'sqlite' && (bundled || legacy || external)) {
      return 'Configuration blocked: select PostgreSQL mode or clear the PostgreSQL settings.';
    }
    if ((bundled && (legacy || external)) || (legacy && external)) {
      return 'Configuration blocked: select only one PostgreSQL connection method.';
    }
    if (bundled && !currentValues['postgresql.auth.existingSecret']?.trim()) {
      return 'Configuration blocked: set an existing Secret for bundled PostgreSQL.';
    }
    if (databaseMode === 'postgresql' && !bundled) {
      if (!currentValues['ntfy.database.external.host']?.trim()) {
        return 'Configuration blocked: set the external PostgreSQL host.';
      }
      const secretKey = legacy ? 'ntfy.database.existingSecret' : 'ntfy.database.external.existingSecret';
      if (!currentValues[secretKey]?.trim()) {
        return 'Configuration blocked: set the external PostgreSQL URL Secret.';
      }
    }
  }

  if (selectedSlug === 'keycloak') {
    if (
      currentValues['https.enabled'] === 'true' &&
      (Number(currentValues['https.port']) === 9000 || currentValues['hostname.hostname']?.startsWith('http://'))
    ) {
      return 'Configuration blocked: use a public HTTPS hostname and a listener port different from the management port (9000).';
    }
    if (currentValues['backup.enabled'] === 'true' && !currentValues['database.external.host']?.trim()) {
      return 'Configuration blocked: set an external database host for backups.';
    }

    if (
      currentValues.mode !== 'production' &&
      (currentValues['https.enabled'] === 'true' || Number(currentValues.replicaCount) > 1)
    ) {
      return 'Configuration blocked: select production mode for native HTTPS or multiple replicas.';
    }
    if (currentValues['proxy.trustedAddresses']?.trim() && !currentValues['proxy.headers']) {
      return 'Configuration blocked: select a proxy header mode for trusted proxy addresses.';
    }
    if (currentValues['https.enabled'] === 'true' && currentValues['ingress.public.enabled'] === 'true') {
      return 'Configuration blocked: use the native TLS preset for direct access or the ingress preset for edge termination.';
    }
  }
  if (selectedSlug === 'grafana') {
    if (currentValues['oauth.enabled'] === 'true') {
      for (const key of ['grafana.rootUrl', 'oauth.authUrl', 'oauth.tokenUrl', 'oauth.apiUrl']) {
        const value = currentValues[key] ?? '';
        try {
          const url = new URL(value);
          if (value.startsWith('https://') && !/\s/.test(value) && url.protocol === 'https:' && url.hostname) continue;
        } catch {
          // Incomplete URLs are expected while the user is typing.
        }
        return `Configuration blocked: set an HTTPS URL for ${key}.`;
      }
    }
    const replicas = Number(currentValues.replicaCount);
    if (
      currentValues['alertingHA.enabled'] === 'true' &&
      (replicas < 2 || Number(currentValues['alertingHA.port']) === Number(currentValues['grafana.port']))
    ) {
      return 'Configuration blocked: alerting peer discovery requires multiple replicas and a separate port.';
    }
    if (
      replicas > 1 &&
      (currentValues['database.type'] === 'sqlite3' || currentValues['persistence.enabled'] === 'true')
    ) {
      return 'Configuration blocked: use an external database and disable the default single-writer volume for multiple replicas.';
    }
    if (
      currentValues['database.type'] !== 'sqlite3' &&
      (!currentValues['database.host']?.trim() || !currentValues['database.existingSecret']?.trim())
    ) {
      return 'Configuration blocked: set the external database host and credential Secret.';
    }
  }
  if (
    selectedSlug === 'omnigraph' &&
    currentValues['storage.type'] === 's3' &&
    currentValues['bootstrap.enabled'] === 'true'
  ) {
    return 'Configuration blocked: disable local bootstrap for a pre-applied S3 root.';
  }
  if (selectedSlug === 'redis') {
    const tlsEnabled = currentValues['tls.enabled'] === 'true';
    if (currentValues.architecture === 'cluster' && !tlsEnabled && currentValues['networkPolicy.enabled'] !== 'true') {
      return 'Configuration blocked: Redis Cluster requires TLS or a NetworkPolicy enforced by the Kubernetes network plugin.';
    }
    if (tlsEnabled && !currentValues['tls.existingSecret']?.trim()) {
      return 'Configuration blocked: set the existing Redis TLS Secret.';
    }
  }
  if (
    ['grafana', 'keycloak', 'kafka', 'omnigraph', 'pomerium'].includes(selectedSlug) ||
    currentValues['backup.enabled'] === 'true'
  ) {
    const missingFields = getGroups(selectedSlug)
      .flatMap((group) => group.fields)
      .filter(
        (field) =>
          field.requiredWhen !== undefined &&
          matchesFieldConditions(field.requiredWhen, currentValues) &&
          (currentValues[field.key] ?? '').trim() === '',
      )
      .map((field) => field.key);
    if (missingFields.length > 0) {
      const purpose =
        currentValues['backup.enabled'] === 'true' && selectedSlug !== 'keycloak'
          ? ' for backup workload identity'
          : '';
      return `Configuration blocked: set ${missingFields.join(' and ')}${purpose}.`;
    }
  }

  if (selectedSlug !== 'bulwark-mail') return null;

  const needsSharedState = Number(currentValues.replicaCount) > 1 || currentValues['autoscaling.enabled'] === 'true';
  if (!needsSharedState) return null;

  const missing: string[] = [];
  if (currentValues['sharedStore.enabled'] !== 'true') missing.push('sharedStore.enabled=true');
  if (currentValues['persistence.enabled'] !== 'false') missing.push('persistence.enabled=false');
  if (missing.length === 0) return null;

  return `Configuration blocked: multiple replicas and autoscaling require ${missing.join(' and ')}.`;
}

function getPlainHelmCommand(): string {
  const flags = buildSetFlags();
  const parts = [`helm install ${selectedSlug} helmforge/${selectedSlug}`, '  --namespace helmforge'];
  flags.forEach((f) => parts.push(`  ${f}`));
  parts.push('  --wait --timeout 5m');
  return parts.join(' \\\n');
}

function getPlainValuesYaml(): string {
  const changes = getChangedValues();
  if (changes.length === 0) return '# No values changed from defaults\n';

  const lines: string[] = [];
  lines.push(`# values.yaml for ${selectedName}`);
  lines.push(`# Generated at helmforge.dev/playground`);
  lines.push('');

  const tree: Record<string, any> = {};
  changes.forEach(({ key, value }) => {
    setTreeValue(tree, key, coerceValue(key, value));
  });

  function renderYaml(obj: any, indent: number): void {
    if (Array.isArray(obj)) {
      obj.forEach((item) => {
        const pad = '  '.repeat(indent);
        if (typeof item === 'object' && item !== null) {
          lines.push(`${pad}-`);
          renderYaml(item, indent + 1);
        } else {
          lines.push(`${pad}- ${item}`);
        }
      });
      return;
    }

    for (const [k, v] of Object.entries(obj)) {
      const pad = '  '.repeat(indent);
      if (typeof v === 'object' && v !== null) {
        lines.push(`${pad}${k}:`);
        renderYaml(v, indent + 1);
      } else {
        lines.push(`${pad}${k}: ${v}`);
      }
    }
  }

  renderYaml(tree, 0);
  return lines.join('\n');
}

function coerceValue(key: string, value: string): boolean | number | string {
  if (shouldPreserveString(key)) return JSON.stringify(value);
  if (value === 'true' || value === 'false') return value === 'true';
  if (/^\d+$/.test(value)) return parseInt(value, 10);
  return value;
}

function shouldPreserveString(key: string): boolean {
  return (
    [
      'backup.s3.existingSecret',
      'backup.serviceAccount.name',
      'backup.s3.bucket',
      'backup.s3.region',
      'backup.s3.endpoint',
    ].includes(key) ||
    (selectedSlug === 'nautilus-trader' &&
      [
        'database.external.host',
        'database.external.existingSecret',
        'messageBus.external.host',
        'messageBus.external.existingSecret',
      ].includes(key)) ||
    (selectedSlug === 'ntfy' &&
      [
        'ntfy.database.external.host',
        'ntfy.database.external.existingSecret',
        'ntfy.database.external.existingSecretUrlKey',
        'ntfy.database.existingSecret',
        'ntfy.database.existingSecretKey',
        'postgresql.auth.existingSecret',
      ].includes(key)) ||
    ((selectedSlug === 'omnigraph' || selectedSlug === 'atuin') && getFieldConfig(key)?.type === 'text') ||
    (selectedSlug === 'redis' && (key === 'tls.existingSecret' || key === 'tls.expectedPeerName')) ||
    /(^|\.)extraEnv\[\d+\]\.value$/.test(key) ||
    /(^|\.)env\[\d+\]\.value$/.test(key) ||
    /(^|\.)image\.tag$/.test(key) ||
    /(^|\.)commonAnnotations\./.test(key) ||
    key.startsWith('backup.serviceAccount.annotations.')
  );
}

function parseKeyPath(key: string): Array<string | number> {
  const segments: Array<string | number> = [];
  let token = '';
  let escaped = false;

  for (let i = 0; i < key.length; i++) {
    const char = key[i];

    if (escaped) {
      token += char;
      escaped = false;
      continue;
    }

    if (char === '\\') {
      escaped = true;
      continue;
    }

    if (char === '.') {
      if (token) segments.push(token);
      token = '';
      continue;
    }

    if (char === '[') {
      if (token) segments.push(token);
      token = '';

      const close = key.indexOf(']', i);
      if (close === -1) break;

      segments.push(Number(key.slice(i + 1, close)));
      i = close;
      continue;
    }

    token += char;
  }

  if (escaped) token += '\\';
  if (token) segments.push(token);
  return segments;
}

function setTreeValue(tree: Record<string, any>, key: string, value: boolean | number | string): void {
  const parts = parseKeyPath(key);
  let node: any = tree;

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    const nextPart = parts[i + 1];

    if (typeof part === 'number') {
      if (!node[part]) node[part] = typeof nextPart === 'number' ? [] : {};
      node = node[part];
      continue;
    }

    if (!node[part]) node[part] = typeof nextPart === 'number' ? [] : {};
    node = node[part];
  }

  node[parts[parts.length - 1]] = value;
}

function updateOutput() {
  if (!codeEl || !selectedSlug) return;
  if (
    selectedSlug === 'mongodb' &&
    currentValues['arbiter.enabled'] === 'true' &&
    (currentValues['architecture'] !== 'replicaset' ||
      !mongodbArbiterMemberCounts.has(currentValues['replicaSet.members']))
  ) {
    updateToggleField('arbiter.enabled', false);
  }
  const blockingReason = getOutputBlockingReason();
  if (copyBtn) copyBtn.disabled = blockingReason !== null;
  if (downloadBtn) downloadBtn.disabled = blockingReason !== null;
  if (shareBtn) shareBtn.disabled = blockingReason !== null;

  if (blockingReason) {
    codeEl.textContent = `# ${blockingReason}`;
    if (filenameEl) {
      if (outputMode === 'helm') filenameEl.textContent = 'terminal';
      else if (outputMode === 'values') filenameEl.textContent = 'values.yaml';
      else if (outputMode === 'argocd') filenameEl.textContent = 'application.yaml';
      else if (outputMode === 'flux') filenameEl.textContent = 'helmrelease.yaml';
    }
    if (diffEl) diffEl.classList.add('hidden');
    updateUrlState();
    return;
  }

  if (outputMode === 'helm') {
    codeEl.innerHTML = generateHelmOutput();
    if (filenameEl) filenameEl.textContent = 'terminal';
  } else if (outputMode === 'values') {
    codeEl.innerHTML = generateValuesYaml();
    if (filenameEl) filenameEl.textContent = 'values.yaml';
  } else if (outputMode === 'argocd') {
    codeEl.innerHTML = generateArgoCdOutput();
    if (filenameEl) filenameEl.textContent = 'application.yaml';
  } else if (outputMode === 'flux') {
    codeEl.innerHTML = generateFluxCdOutput();
    if (filenameEl) filenameEl.textContent = 'helmrelease.yaml';
  }

  // Update diff view
  const changes = getChangedValues();
  if (diffEl && diffCountEl && diffListEl) {
    if (changes.length > 0) {
      diffEl.classList.remove('hidden');
      diffCountEl.textContent = String(changes.length);
      diffListEl.innerHTML = '';
      changes.forEach((c) => {
        const tag = document.createElement('span');
        tag.className =
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-primary/5 border border-primary/20 text-primary-light';
        tag.innerHTML = `<span class="font-mono text-[10px]">${escapeHtml(c.key)}</span><span class="text-text-muted">=</span><span class="font-mono">${escapeHtml(c.value)}</span>`;
        diffListEl.appendChild(tag);
      });
    } else {
      diffEl.classList.add('hidden');
    }
  }

  updateUrlState();
}

function updateUrlState() {
  if (!selectedSlug) return;
  const params = new URLSearchParams();
  params.set('chart', selectedSlug);
  const changes = getChangedValues();
  changes.forEach((c) => {
    params.set(c.key, c.value);
  });
  const url = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState({}, '', url);
}

function loadFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const chart = params.get('chart');
  if (!chart) return;

  const btn = Array.from(chartBtns).find((b) => b.dataset.slug === chart);
  if (!btn) return;

  selectChart(chart, btn.dataset.name ?? chart);

  // Apply URL params to values
  const groups = getGroups(chart);
  const configuredKeys = getConfiguredKeys(groups);
  const knownScenarioOnlyKeys = new Set<string>();
  for (const scenario of getScenarios(chart)) {
    for (const key of Object.keys(scenario.values)) {
      if (!configuredKeys.has(key)) {
        knownScenarioOnlyKeys.add(key);
      }
    }
  }
  let hasChanges = false;

  for (const group of groups) {
    // Check gate field
    if (group.gateField) {
      const gateVal = params.get(group.gateField);
      if (gateVal === 'true') {
        currentValues[group.gateField] = 'true';
        expandedSections.add(group.name);
        hasChanges = true;
      }
    }

    for (const field of group.fields) {
      const val = params.get(field.key);
      if (val !== null) {
        if (field.type === 'toggle' && !isValidFieldValue(field, val, currentValues)) continue;
        setFieldValue(field.key, val);
        enforceFieldConflicts(field, val);
        hasChanges = true;
        // Auto-expand collapsible section if a child value is set
        if (group.collapsible) {
          expandedSections.add(group.name);
          if (group.gateField) currentValues[group.gateField] = 'true';
        }
      }
    }
  }

  for (const key of knownScenarioOnlyKeys) {
    const val = params.get(key);
    if (val !== null) {
      currentValues[key] = val;
      scenarioOnlyKeys.add(key);
      hasChanges = true;
    }
  }

  if (
    selectedSlug === 'ntfy' &&
    !params.has('ntfy.database.mode') &&
    (currentValues['ntfy.database.enabled'] === 'true' ||
      currentValues['postgresql.enabled'] === 'true' ||
      expandedSections.has('External PostgreSQL'))
  ) {
    currentValues['ntfy.database.mode'] = 'postgresql';
  }

  if (hasChanges) {
    buildControls();
    updateOutput();
  }
}

// Output format toggle
outputBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    outputMode = (btn.dataset.output as OutputMode) ?? 'helm';
    outputBtns.forEach((b) => {
      if (b === btn) {
        b.classList.add('bg-primary', 'text-white');
        b.classList.remove('text-text-muted');
      } else {
        b.classList.remove('bg-primary', 'text-white');
        b.classList.add('text-text-muted');
      }
    });
    updateOutput();
  });
});

// Chart selection
chartBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectChart(btn.dataset.slug ?? '', btn.dataset.name ?? '');
  });
});

// Search filter
if (searchInput) {
  searchInput.addEventListener('input', () => {
    const term = searchInput.value.toLowerCase().trim();
    chartItems.forEach((item) => {
      const slug = item.dataset.slug ?? '';
      const name = (item.dataset.name ?? '').toLowerCase();
      item.style.display = slug.includes(term) || name.includes(term) ? '' : 'none';
    });
  });
}

// Copy
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    if (!selectedSlug) return;
    let text = '';
    if (outputMode === 'helm') text = getPlainHelmCommand();
    else if (outputMode === 'values') text = getPlainValuesYaml();
    else if (outputMode === 'argocd') text = getPlainArgoCd();
    else if (outputMode === 'flux') text = getPlainFluxCd();
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = 'Copied!';
      setTimeout(() => (copyBtn.textContent = 'Copy to clipboard'), 2000);
    } catch {
      // Fallback
    }
  });
}

// Download
if (downloadBtn) {
  downloadBtn.addEventListener('click', () => {
    if (!selectedSlug || getOutputBlockingReason()) return;
    let content = '';
    let ext = 'yaml';
    if (outputMode === 'helm') {
      content = getPlainHelmCommand();
      ext = 'sh';
    } else if (outputMode === 'values') {
      content = getPlainValuesYaml();
      ext = 'values.yaml';
    } else if (outputMode === 'argocd') {
      content = getPlainArgoCd();
      ext = 'argocd.yaml';
    } else if (outputMode === 'flux') {
      content = getPlainFluxCd();
      ext = 'flux.yaml';
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedSlug}-${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}

// Share
if (shareBtn) {
  shareBtn.addEventListener('click', async () => {
    if (!selectedSlug) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      shareBtn.textContent = 'Link copied!';
      setTimeout(() => (shareBtn.textContent = 'Share'), 2000);
    } catch {
      // Fallback
    }
  });
}

// Load state from URL on page load
loadFromUrl();
