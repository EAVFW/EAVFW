const group = (label, folder, pages) => ({
  label,
  items: pages.map((page) => `${folder}/${page}`),
});

/** Every page, in the order it is read. */
export const sidebar = [
  group('Start here', 'start', ['introduction', 'quick-start', 'project-tour', 'first-change']),
  group('The manifest', 'manifest', [
    'overview',
    'entities-and-attributes',
    'relations',
    'views',
    'forms',
    'rules',
    'wizards',
    'apps-and-navigation',
    'languages',
  ]),
  group('The user interface', 'ui', [
    'overview',
    'your-own-ui',
    'ready-made-ui',
    'extensions',
    'theming',
    'make-a-kit',
    'hooks',
  ]),
  group('The server', 'server', [
    'data-sources',
    'migrations',
    'on-a-server',
    'api',
    'sign-in',
    'users-and-roles',
    'plugins',
    'workflows',
    'aspire',
    'testing',
  ]),
  group('Build with a coding agent', 'ai', ['overview', 'what-an-agent-does', 'ask-for-a-ui', 'skills']),
  group('Update an app', 'update', [
    'whats-new',
    'to-the-new-version',
    'to-the-new-ui',
    'to-another-database',
  ]),
  group('Reference', 'reference', ['packages', 'eavfw', 'manifest-tool', 'template', 'words', 'decisions']),
];
