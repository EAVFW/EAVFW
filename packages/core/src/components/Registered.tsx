import { Suspense } from 'react';
import type { ReactNode } from 'react';

import { useEav } from '../EavProvider';

/** Around every component an app has registered, so it may be loaded when it is first shown. */
export function Registered({ children }: { children: ReactNode }) {
  const { kit, texts } = useEav();
  return (
    <Suspense fallback={<kit.Loading label={texts.loading} shape="inline" />}>{children}</Suspense>
  );
}
