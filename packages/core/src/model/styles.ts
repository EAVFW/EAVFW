import type { ManifestCss } from '../kit';
import type { Settings } from './types';

export interface ManifestStyles {
  /** For the whole field or section. */
  css?: ManifestCss;
  /** For the label and the control of a field. */
  bodyCss?: ManifestCss;
}

/** `styles` of a field or a section. */
export function readStyles({ styles }: Settings): ManifestStyles {
  const { container, field } = (styles ?? {}) as Record<string, ManifestCss | undefined>;
  return { css: container, bodyCss: field };
}
