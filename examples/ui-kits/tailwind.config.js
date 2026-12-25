const path = require('path');
const kit = path.join(
  process.env.EAVFW_PACKAGES || path.resolve(__dirname, '../../node_modules/@eavfw'),
  'ui-shadcn',
);
module.exports = {
  presets: [require(path.join(kit, 'tailwind-preset.cjs'))],
  content: [path.join(kit, 'src/**/*.{ts,tsx}')],
};
