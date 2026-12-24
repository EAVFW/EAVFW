import { makeStaticStyles } from '@fluentui/react-components';

const ADDRESS =
  'https://res-1.cdn.office.net/files/fabric-cdn-prod_20230815.002/assets/fonts/segoeui-westeuropean/segoeui';

const FACES = [
  { weight: 100, file: 'light', local: 'Segoe UI Light' },
  { weight: 300, file: 'semilight', local: 'Segoe UI SemiLight' },
  { weight: 400, file: 'regular', local: 'Segoe UI' },
  { weight: 600, file: 'semibold', local: 'Segoe UI SemiBold' },
  { weight: 700, file: 'bold', local: 'Segoe UI Bold' },
];

/**
 * The web font that Fluent's themes name after Segoe UI, for computers without Segoe UI. The same
 * faces as `@fluentui/react` 8 registers. The browser fetches a face only when it is used.
 */
export const useFonts = makeStaticStyles(
  FACES.map(({ weight, file, local }) => ({
    '@font-face': {
      fontFamily: "'Segoe UI Web (West European)'",
      src: `local('${local}'), url('${ADDRESS}-${file}.woff2') format('woff2'), url('${ADDRESS}-${file}.woff') format('woff')`,
      fontWeight: weight,
      fontStyle: 'normal',
      fontDisplay: 'swap',
    },
  })),
);
