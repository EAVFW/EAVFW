const { join } = require('node:path');

module.exports = {
  presets: [require('@eavfw/ui-shadcn/tailwind-preset.cjs')],
  content: [join(__dirname, '../ui-shadcn/src/**/*.{ts,tsx}')],
};
