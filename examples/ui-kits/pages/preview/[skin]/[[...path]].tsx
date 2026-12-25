import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { RegisterFeature } from '@eavfw/apps';

// Here and not in `Preview`, which is loaded after `_app.tsx` has looked the layout up.
RegisterFeature('BareLayout', ({ children }: { children: ReactNode }) => <>{children}</>);

/** One page for every address, so the frame stays while the user moves around in it. */
const Preview = dynamic(() => import('../../../components/Preview').then((m) => m.Preview), {
  // Which layout fits, and where the user is, is only known in the browser.
  ssr: false,
});

export default function PreviewPage() {
  return <Preview />;
}

const props = { layout: 'BareLayout', authorize: true };
// #!if EXPORTS_FOR_BUILD === 'SSG'
PreviewPage.getInitialProps = () => props;
// #!endif

// #!if EXPORTS_FOR_BUILD === 'SSR'
export const getServerSideProps = () => ({ props });
// #!endif
