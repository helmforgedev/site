export interface NavItem {
  label: string;
  href: string;
}

export interface ChartNavItem extends NavItem {
  maturity: 'stable' | 'beta' | 'alpha';
}

export const sidebarNav: NavItem[] = [
  { label: 'Getting Started', href: '/docs/getting-started' },
  { label: 'Charts Overview', href: '/docs/charts' },
  { label: 'Stack Examples', href: '/docs/stack-examples' },
  { label: 'Blog Authoring', href: '/docs/blog-authoring' },
  { label: 'HelmForge vs Other Charts', href: '/docs/comparison' },
  { label: 'FAQ', href: '/docs/faq' },
  { label: 'Troubleshooting', href: '/docs/troubleshooting' },
];

export interface ChartCategory {
  label: string;
  charts: ChartNavItem[];
}

export const chartCategories: ChartCategory[] = [
  {
    label: 'Databases',
    charts: [
      { label: 'QuestDB', href: '/docs/charts/questdb', maturity: 'beta' },
      { label: 'Microsoft SQL Server', href: '/docs/charts/mssql', maturity: 'stable' },
      { label: 'MySQL', href: '/docs/charts/mysql', maturity: 'stable' },
      { label: 'PostgreSQL', href: '/docs/charts/postgresql', maturity: 'stable' },
      { label: 'MongoDB', href: '/docs/charts/mongodb', maturity: 'stable' },
      { label: 'MariaDB', href: '/docs/charts/mariadb', maturity: 'stable' },
      { label: 'Redis', href: '/docs/charts/redis', maturity: 'stable' },
      { label: 'Valkey', href: '/docs/charts/valkey', maturity: 'stable' },
      { label: 'Memcached', href: '/docs/charts/memcached', maturity: 'stable' },
      { label: 'Attic', href: '/docs/charts/attic', maturity: 'beta' },
      { label: 'Qdrant', href: '/docs/charts/qdrant', maturity: 'stable' },
      { label: 'Omnigraph', href: '/docs/charts/omnigraph', maturity: 'beta' },
      { label: 'ClickHouse', href: '/docs/charts/clickhouse', maturity: 'stable' },
    ],
  },
  {
    label: 'Object Storage',
    charts: [{ label: 'RustFS', href: '/docs/charts/rustfs', maturity: 'alpha' }],
  },
  {
    label: 'Messaging & Streaming',
    charts: [
      { label: 'Stalwart', href: '/docs/charts/stalwart', maturity: 'beta' },
      { label: 'RabbitMQ', href: '/docs/charts/rabbitmq', maturity: 'stable' },
      { label: 'Kafka', href: '/docs/charts/kafka', maturity: 'stable' },
      { label: 'ZooKeeper', href: '/docs/charts/zookeeper', maturity: 'stable' },
      { label: 'Mosquitto', href: '/docs/charts/mosquitto', maturity: 'stable' },
      { label: 'ntfy', href: '/docs/charts/ntfy', maturity: 'stable' },
      { label: 'Bulwark Mail', href: '/docs/charts/bulwark-mail', maturity: 'stable' },
    ],
  },
  {
    label: 'CMS & Content',
    charts: [
      { label: 'WordPress', href: '/docs/charts/wordpress', maturity: 'stable' },
      { label: 'Strapi', href: '/docs/charts/strapi', maturity: 'stable' },
      { label: 'Pimcore', href: '/docs/charts/pimcore', maturity: 'stable' },
      { label: 'Drupal', href: '/docs/charts/drupal', maturity: 'stable' },
      { label: 'Moodle', href: '/docs/charts/moodle', maturity: 'stable' },
      { label: 'Docmost', href: '/docs/charts/docmost', maturity: 'stable' },
      { label: 'Ghost', href: '/docs/charts/ghost', maturity: 'stable' },
      { label: 'Memos', href: '/docs/charts/memos', maturity: 'stable' },
      { label: 'NoteDiscovery', href: '/docs/charts/notediscovery', maturity: 'stable' },
      { label: 'MediKeep', href: '/docs/charts/medikeep', maturity: 'stable' },
      { label: 'Poznote', href: '/docs/charts/poznote', maturity: 'stable' },
      { label: 'Komga', href: '/docs/charts/komga', maturity: 'stable' },
      { label: 'Castopod', href: '/docs/charts/castopod', maturity: 'stable' },
      { label: 'Listmonk', href: '/docs/charts/listmonk', maturity: 'stable' },
      { label: 'Immich', href: '/docs/charts/immich', maturity: 'stable' },
      { label: 'Ente', href: '/docs/charts/ente', maturity: 'stable' },
      { label: 'OpenCut', href: '/docs/charts/opencut', maturity: 'stable' },
      { label: 'OpenReel Video', href: '/docs/charts/openreel-video', maturity: 'stable' },
    ],
  },
  {
    label: 'Identity & Security',
    charts: [
      { label: 'Keycloak', href: '/docs/charts/keycloak', maturity: 'stable' },
      { label: 'Vaultwarden', href: '/docs/charts/vaultwarden', maturity: 'stable' },
      { label: 'Authelia', href: '/docs/charts/authelia', maturity: 'stable' },
      { label: 'OAuth2 Proxy', href: '/docs/charts/oauth2-proxy', maturity: 'stable' },
      { label: 'Pomerium', href: '/docs/charts/pomerium', maturity: 'beta' },
      { label: 'SonarQube', href: '/docs/charts/sonarqube', maturity: 'stable' },
      { label: 'Gophish', href: '/docs/charts/gophish', maturity: 'stable' },
    ],
  },
  {
    label: 'Networking & DNS',
    charts: [
      { label: 'RustDesk Server', href: '/docs/charts/rustdesk-server', maturity: 'stable' },
      { label: 'Nextcloud', href: '/docs/charts/nextcloud', maturity: 'stable' },
      { label: 'Cloudflared', href: '/docs/charts/cloudflared', maturity: 'stable' },
      { label: 'Envoy Gateway', href: '/docs/charts/envoy-gateway', maturity: 'stable' },
      { label: 'Envoy Gateway CRDs', href: '/docs/charts/envoy-gateway-crds', maturity: 'stable' },
      { label: 'NetBird', href: '/docs/charts/netbird', maturity: 'stable' },
      { label: 'NetBox', href: '/docs/charts/netbox', maturity: 'stable' },
      { label: 'Certimate', href: '/docs/charts/certimate', maturity: 'stable' },
      { label: 'DDNS Updater', href: '/docs/charts/ddns-updater', maturity: 'stable' },
      { label: 'Pi-hole', href: '/docs/charts/pihole', maturity: 'stable' },
      { label: 'AdGuard Home', href: '/docs/charts/adguard-home', maturity: 'stable' },
    ],
  },
  {
    label: 'Automation & AI',
    charts: [
      { label: 'Temporal', href: '/docs/charts/temporal', maturity: 'beta' },
      { label: 'OpenHuman', href: '/docs/charts/openhuman', maturity: 'beta' },
      { label: 'OpenClaw', href: '/docs/charts/openclaw', maturity: 'stable' },
      { label: 'Hermes Agent', href: '/docs/charts/hermes-agent', maturity: 'stable' },
      { label: 'n8n', href: '/docs/charts/n8n', maturity: 'stable' },
      { label: 'Flowise', href: '/docs/charts/flowise', maturity: 'stable' },
      { label: 'Langflow', href: '/docs/charts/langflow', maturity: 'stable' },
      { label: 'Open WebUI', href: '/docs/charts/open-webui', maturity: 'stable' },
      { label: 'JupyterHub', href: '/docs/charts/jupyterhub', maturity: 'stable' },
      { label: 'OliveTin', href: '/docs/charts/olivetin', maturity: 'stable' },
      { label: 'Cronicle', href: '/docs/charts/cronicle', maturity: 'stable' },
      { label: 'Automatisch', href: '/docs/charts/automatisch', maturity: 'stable' },
      { label: 'GitHub MCP Server', href: '/docs/charts/github-mcp-server', maturity: 'stable' },
      { label: 'Kubernetes MCP Server', href: '/docs/charts/kubernetes-mcp-server', maturity: 'stable' },
      { label: 'FastMCP Server', href: '/docs/charts/fastmcp-server', maturity: 'stable' },
    ],
  },
  {
    label: 'Home Automation',
    charts: [
      { label: 'openHAB', href: '/docs/charts/openhab', maturity: 'stable' },
      { label: 'Matterbridge', href: '/docs/charts/matterbridge', maturity: 'stable' },
    ],
  },
  {
    label: 'Monitoring & Ops',
    charts: [
      { label: 'Grafana', href: '/docs/charts/grafana', maturity: 'stable' },
      { label: 'OpenReplay', href: '/docs/charts/openreplay', maturity: 'beta' },
      { label: 'Uptime Kuma', href: '/docs/charts/uptime-kuma', maturity: 'stable' },
      { label: 'Velero', href: '/docs/charts/velero', maturity: 'stable' },
      { label: 'changedetection.io', href: '/docs/charts/changedetection', maturity: 'stable' },
      { label: 'Metrics Server', href: '/docs/charts/metrics-server', maturity: 'stable' },
    ],
  },
  {
    label: 'Dashboards & Admin',
    charts: [
      { label: 'Heimdall', href: '/docs/charts/heimdall', maturity: 'stable' },
      { label: 'Homarr', href: '/docs/charts/homarr', maturity: 'stable' },
      { label: 'Text Embeddings Inference', href: '/docs/charts/text-embeddings-inference', maturity: 'stable' },
      { label: 'BentoPDF', href: '/docs/charts/bentopdf', maturity: 'stable' },
      { label: 'SiYuan', href: '/docs/charts/siyuan', maturity: 'stable' },
      { label: 'ByteStash', href: '/docs/charts/bytestash', maturity: 'stable' },
      { label: 'Stirling PDF', href: '/docs/charts/stirling-pdf', maturity: 'stable' },
      { label: 'Papra', href: '/docs/charts/papra', maturity: 'stable' },
      { label: 'Ryot', href: '/docs/charts/ryot', maturity: 'stable' },
      { label: 'Pocket ID', href: '/docs/charts/pocket-id', maturity: 'stable' },
      { label: 'Twenty', href: '/docs/charts/twenty', maturity: 'stable' },
      { label: 'Reactive Resume', href: '/docs/charts/reactive-resume', maturity: 'stable' },
      { label: 'Dawarich', href: '/docs/charts/dawarich', maturity: 'stable' },
      { label: 'AFFiNE', href: '/docs/charts/affine', maturity: 'stable' },
      { label: 'OpenCloud', href: '/docs/charts/opencloud', maturity: 'stable' },
      { label: 'Glance', href: '/docs/charts/glance', maturity: 'stable' },
      { label: 'phpMyAdmin', href: '/docs/charts/phpmyadmin', maturity: 'stable' },
      { label: 'Discount Bandit', href: '/docs/charts/discount-bandit', maturity: 'stable' },
      { label: 'Ghostfolio', href: '/docs/charts/ghostfolio', maturity: 'beta' },
      { label: 'Documenso', href: '/docs/charts/documenso', maturity: 'beta' },
      { label: 'OpenSign', href: '/docs/charts/opensign', maturity: 'stable' },
    ],
  },
  {
    label: 'Dev Tools',
    charts: [
      { label: 'Atuin', href: '/docs/charts/atuin', maturity: 'beta' },
      { label: 'NautilusTrader', href: '/docs/charts/nautilus-trader', maturity: 'beta' },
      { label: 'IB Gateway', href: '/docs/charts/ib-gateway', maturity: 'beta' },
      { label: 'Gitea', href: '/docs/charts/gitea', maturity: 'stable' },
      { label: 'Guacamole', href: '/docs/charts/guacamole', maturity: 'stable' },
      { label: 'Answer', href: '/docs/charts/answer', maturity: 'stable' },
      { label: 'Discourse', href: '/docs/charts/discourse', maturity: 'beta' },
      { label: 'Jenkins', href: '/docs/charts/jenkins', maturity: 'stable' },
      { label: 'Apache', href: '/docs/charts/apache', maturity: 'stable' },
      { label: 'Tomcat', href: '/docs/charts/tomcat', maturity: 'stable' },
      { label: 'Hoppscotch', href: '/docs/charts/hoppscotch', maturity: 'stable' },
    ],
  },
  {
    label: 'Platform & ERP',
    charts: [
      { label: 'Appwrite', href: '/docs/charts/appwrite', maturity: 'stable' },
      { label: 'Dolibarr', href: '/docs/charts/dolibarr', maturity: 'stable' },
      { label: 'ChiefOnboarding', href: '/docs/charts/chiefonboarding', maturity: 'stable' },
      { label: 'alf.io', href: '/docs/charts/alfio', maturity: 'stable' },
      { label: 'Minecraft', href: '/docs/charts/minecraft', maturity: 'stable' },
      { label: 'Generic', href: '/docs/charts/generic', maturity: 'stable' },
    ],
  },
  {
    label: 'Analytics',
    charts: [
      { label: 'WebODM', href: '/docs/charts/webodm', maturity: 'beta' },
      { label: 'Umami', href: '/docs/charts/umami', maturity: 'stable' },
      { label: 'Metabase', href: '/docs/charts/metabase', maturity: 'stable' },
      { label: 'Liwan', href: '/docs/charts/liwan', maturity: 'stable' },
      { label: 'Countly', href: '/docs/charts/countly', maturity: 'stable' },
      { label: 'Apache Superset', href: '/docs/charts/superset', maturity: 'stable' },
      { label: 'CKAN', href: '/docs/charts/ckan', maturity: 'stable' },
      { label: 'Apache Druid', href: '/docs/charts/druid', maturity: 'stable' },
      { label: 'Kibana', href: '/docs/charts/kibana', maturity: 'stable' },
      { label: 'Elasticsearch', href: '/docs/charts/elasticsearch', maturity: 'stable' },
      { label: 'Matomo', href: '/docs/charts/matomo', maturity: 'stable' },
    ],
  },
  {
    label: 'Archiving & Fitness',
    charts: [
      { label: 'Transmute', href: '/docs/charts/transmute', maturity: 'stable' },
      { label: 'Paperless-ngx', href: '/docs/charts/paperless-ngx', maturity: 'alpha' },
      { label: 'DocuSeal', href: '/docs/charts/docuseal', maturity: 'stable' },
      { label: 'Wallabag', href: '/docs/charts/wallabag', maturity: 'stable' },
      { label: 'Statistics for Strava', href: '/docs/charts/strava-statistics', maturity: 'stable' },
      { label: 'ArchiveBox', href: '/docs/charts/archivebox', maturity: 'stable' },
      { label: 'BookLore', href: '/docs/charts/booklore', maturity: 'stable' },
      { label: 'Karakeep', href: '/docs/charts/karakeep', maturity: 'stable' },
      { label: 'Middleware', href: '/docs/charts/middleware', maturity: 'stable' },
    ],
  },
];

/** Flat list for prev/next navigation */
const allChartNavItems: NavItem[] = chartCategories.flatMap((cat) => cat.charts);

export const allPages: NavItem[] = [{ label: 'Documentation', href: '/docs' }, ...sidebarNav, ...allChartNavItems];

/** Total number of charts — auto-updates when chartCategories grows */
export const chartCount: number = allChartNavItems.length;
