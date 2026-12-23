import { Preview } from '../../../../components/Preview';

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
