import { createContext, useContext, useState } from 'react';
import type { PropsWithChildren } from 'react';

const ContainerContext = createContext<HTMLElement | null>(null);

/** Popovers must render inside the kit's root, or its scoped styles are lost. */
export const useKitContainer = () => useContext(ContainerContext);

export interface KitRootProps {
  /** `system` follows the visitor's light or dark setting. */
  theme?: 'light' | 'system';
}

/** Required around everything drawn with the shadcn kit. */
export function KitRoot({ theme = 'system', children }: PropsWithChildren<KitRootProps>) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div ref={setContainer} className="eavfw-shadcn" data-theme={theme}>
      <ContainerContext.Provider value={container}>{children}</ContainerContext.Provider>
    </div>
  );
}
