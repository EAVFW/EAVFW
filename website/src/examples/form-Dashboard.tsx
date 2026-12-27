import { useEav, useRecordCount } from '@eavfw/core';
import type { Extensions, IconDrawing } from '@eavfw/core';

function SalesToday() {
  const { navigation } = useEav();
  const { count } = useRecordCount({ entityName: 'deal', viewName: 'Won' });
  const open = () => navigation.navigate(navigation.listUrl('deal', 'Won'));
  return (
    <button type="button" onClick={open}>
      {count ?? '…'} deals won
    </button>
  );
}

const Flag: IconDrawing = (props) => (
  <svg viewBox="0 0 16 16" width="16" height="16" {...props}>
    <path d="M3 15V2h9l-2 3 2 3H4v7z" fill="currentColor" />
  </svg>
);

export const extensions: Extensions = {
  panels: { SalesToday },
  icons: { flag: Flag },
};
