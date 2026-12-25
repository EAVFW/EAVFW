import { createContext, useContext, useState } from 'react';
import type { PropsWithChildren } from 'react';

const ContainerContext = createContext<HTMLElement | null>(null);

/** Pop-ups must render inside the kit's root, or its scoped styles are lost. Null until it is there. */
export const useKitContainer = () => useContext(ContainerContext);
export const KitContainerProvider = ContainerContext.Provider;

export interface KitRootProps {
  /** `system` follows the visitor's light or dark setting. */
  theme?: 'light' | 'dark' | 'system';
}

/** Required around everything drawn with the shadcn kit. Fills the window. */
export function KitRoot({ theme = 'system', children }: PropsWithChildren<KitRootProps>) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div ref={setContainer} className="eavfw-shadcn" data-theme={theme}>
      <KitContainerProvider value={container}>{children}</KitContainerProvider>
    </div>
  );
}
