/**
 * Utilities only apply inside `.eavfw-shadcn`, and Tailwind's global reset is
 * off, so this kit can live in the same app as Fluent pages.
 */
const color = (name) => `hsl(var(--${name}) / <alpha-value>)`;

module.exports = {
  important: '.eavfw-shadcn',
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        background: color('background'),
        foreground: color('foreground'),
        card: color('card'),
        border: color('border'),
        input: color('input'),
        ring: color('ring'),
        sidebar: color('sidebar'),
        overlay: color('overlay'),
        primary: { DEFAULT: color('primary'), foreground: color('primary-foreground') },
        muted: { DEFAULT: color('muted'), foreground: color('muted-foreground') },
        accent: { DEFAULT: color('accent'), foreground: color('accent-foreground') },
        destructive: { DEFAULT: color('destructive'), foreground: color('destructive-foreground') },
        success: color('success'),
        warning: color('warning'),
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'kit-progress': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(300%)' },
        },
      },
      animation: { progress: 'kit-progress 1.4s ease-in-out infinite' },
    },
  },
};
