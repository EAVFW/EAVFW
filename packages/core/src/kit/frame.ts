import type { ReactNode } from 'react';

import type { PickerProps } from './lists';
import type { IconName, LayoutSize, NavigateProps } from './shared';

/**
 * Fills its container and stays mounted from page to page. The regions are kit parts composed by
 * core; the frame decides where they go. Top bar, navigation, commands and messages stay put;
 * header and children scroll together below them.
 */
export interface FrameProps {
  size: LayoutSize;
  topBar: ReactNode;
  navigation: ReactNode;
  commands: ReactNode;
  messages: ReactNode;
  /** Laid over the top edge of the content. Takes no space. */
  progress: ReactNode;
  header: ReactNode;
  /** The children fill the height that is left and scroll themselves, as a list page does. */
  contentFillsHeight: boolean;
  children: ReactNode;
}

export interface UserInfo {
  name: string;
  /** Second line of the badge, e.g. the email. Null when it would repeat the name. */
  detail: string | null;
  /** For the profile box. Null when the server only knows the name in the badge. */
  fullName: string | null;
  roles: string[];
  /** Leaves the app: an ordinary link, not `onNavigate`. */
  signOutHref: string;
}

export interface TopBarProps extends NavigateProps {
  size: LayoutSize;
  title: string;
  titleHref: string;
  /** Null when there is no navigation to toggle. The button has `aria-expanded`. */
  navigationToggle: { label: string; isOpen: boolean; onToggle: () => void } | null;
  /** Null when nobody is signed in. */
  user: UserInfo | null;
  texts: {
    titleHint: string;
    openProfile: string;
    profileTitle: string;
    signOut: string;
    close: string;
  };
}

export interface NavigationItem {
  key: string;
  title: string;
  href: string;
  icon: IconName;
  isCurrent: boolean;
}

export interface NavigationGroup {
  key: string;
  title: string;
  items: NavigationItem[];
}

/** When it appears, the current item is scrolled into view. */
export interface NavigationProps extends NavigateProps {
  size: LayoutSize;
  /** Accessible name of the landmark. */
  label: string;
  logo: { src: string; alt: string } | null;
  groups: NavigationGroup[];
  /** Null when the app has a single area. */
  areas: PickerProps | null;
  /** Wide: full or collapsed. Narrow: an overlay that is open or absent. */
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  texts: { expand: string; collapse: string };
}
