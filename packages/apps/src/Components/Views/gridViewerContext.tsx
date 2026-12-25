import React, { createContext, PropsWithChildren, useContext } from 'react';

import { DefaultPrimaryFieldRender } from './defaultPrimaryFieldRender';
import { ModelDrivenGridViewerContextProps } from './gridViewerTypes';

// The default must be the real renderer: nothing in the packages mounts the
// provider, so a placeholder here leaves the primary column blank in every grid.
const ModelDrivenGridViewerContext = createContext<ModelDrivenGridViewerContextProps>({
  onRenderPrimaryField: DefaultPrimaryFieldRender,
});

/**
 * Hook to access the ModelDrivenGridViewer context, which provides
 * the primary field render function and any additional context props.
 */
export function useModelDrivenGridViewerContext<T>() {
  return useContext<ModelDrivenGridViewerContextProps>(
    ModelDrivenGridViewerContext,
  ) as ModelDrivenGridViewerContextProps & T;
}

/**
 * Provider component for the ModelDrivenGridViewer context.
 */
export function ModelDrivenGridViewerContextProvider<T>({
  children,
  ...props
}: PropsWithChildren<ModelDrivenGridViewerContextProps & T>) {
  return (
    <ModelDrivenGridViewerContext.Provider value={props}>
      {children}
    </ModelDrivenGridViewerContext.Provider>
  );
}
