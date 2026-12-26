const { dirname, join } = require('node:path');

const kit = dirname(require.resolve('@eavfw/ui-shadcn/package.json'));

module.exports = {
  presets: [require('@eavfw/ui-shadcn/tailwind-preset.cjs')],
  content: [join(kit, 'src/**/*.{ts,tsx}')],
};
