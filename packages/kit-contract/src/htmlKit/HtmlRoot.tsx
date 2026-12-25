import type { ReactNode } from 'react';

export function HtmlRoot({ children }: { children: ReactNode }) {
  return <div style={{ height: '100vh', fontFamily: 'sans-serif' }}>{children}</div>;
}
