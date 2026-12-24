import type { ComponentType, PropsWithChildren, ReactNode } from 'react';

import { AppFrame, PageServices } from '../components/AppFrame';
import { Missing } from '../components/Missing';
import { useEav } from '../EavProvider';

/** The frame without its navigation, for a page where the user has yet to choose an app. */
const AppPickerLayout = ({ children }: PropsWithChildren) => (
  <AppFrame hasNavigation={false}>{children}</AppFrame>
);

/** Nothing around the page. Its dialogs and messages still work. */
const EmptyLayout = ({ children }: PropsWithChildren) => (
  <>
    {children}
    <PageServices />
  </>
);

/** By the names apps already use. The frame draws only what the page has, so two are the same. */
const LAYOUTS: Record<string, ComponentType<PropsWithChildren>> = {
  FormLayout: AppFrame,
  PageLayout: AppFrame,
  AppPickerLayout,
  EmptyLayout,
};

export const DEFAULT_LAYOUT = 'FormLayout';

export interface LayoutProps {
  /** One of the app's own, which come first, or of the core's. */
  name: string;
  children: ReactNode;
}

/** Keep it mounted between pages with the same layout, so the frame stays. */
export function Layout({ name, children }: LayoutProps) {
  const { extensions } = useEav();
  const Around = extensions.layouts?.[name] ?? LAYOUTS[name];
  if (Around) return <Around>{children}</Around>;
  return (
    <AppFrame>
      <Missing name={name} label={name} />
      {children}
    </AppFrame>
  );
}
