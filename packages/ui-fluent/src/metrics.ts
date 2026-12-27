import { tokens } from '@fluentui/react-components';

/** Sizes and fixed values that the theme has no token for. Apps rely on them staying the same. */
export const metrics = {
  baseFontSize: '13px',
  /** A theme may have its own, see `KitTheme`. */
  linkColour: 'var(--linkColour, #0078d4)',

  cardMargin: '0.285714rem',
  cardPaddingBlock: '0.285714rem',
  cardPaddingInline: '1.143rem',
  cardShadow: 'rgba(0, 0, 0, 0.12) 0 0 2px, rgba(0, 0, 0, 0.14) 0 2px 4px',

  topBarHeight: '42px',
  profileWidth: '600px',

  navigationWidth: '322px',
  navigationStripWidth: '26px',
  navigationFooterHeight: '26px',
  navigationHover: `color-mix(in srgb, ${tokens.colorNeutralBackground1}, black 10%)`,

  commandHeight: '44px',
  backWidth: '44px',
  commandMenuWidth: '32px',

  headerLineHeight: '28px',
  titleSize: '21px',
  subtitleSize: '16px',

  columnIndent: '25px',
  /** The width of the window, also when the navigation takes some of it. */
  stackColumnsUpTo: '599px',

  dialogSmall: 'min(340px, 100vw)',
  /** As wide as its buttons need, up to this. */
  dialogSmallMax: 'min(480px, 100vw)',
  dialogLarge: '90vw',
  dialogDrawer: 'min(600px, 100vw)',
  dialogDrawerWithSteps: 'min(940px, 100vw)',
  toastWidth: 'min(400px, 100vw)',
  shimmerTitleWidth: '180px',
  shimmerTitleHeight: '50px',
  shimmerLineWidth: '70px',
  shimmerLineHeight: '30px',

  buttonMinWidth: '80px',
  pickerWidth: '240px',
  pickerMargin: '5px 5px 5px 25px',
  stackGap: '16px',

  headerHeight: '44px',
  rowHeight: '43px',
  checkSize: '18px',
  panelWidth: '208px',

  fieldGap: '15px',
  labelGap: '5px',
  labelLineHeight: '19px',
  boxSize: '20px',
  boxRowHeight: '24px',
  descriptionButtonWidth: '32px',
  descriptionButtonHeight: '22px',
  descriptionMaxWidth: '400px',
  lookupListHeight: '320px',
  tileWidth: '160px',
} as const;

/** Used in calculations, in pixels. */
export const columnMetrics = { check: 48, min: 32, max: 150, padding: 20 } as const;
export const multilineMetrics = { line: 20, padding: 16 } as const;
