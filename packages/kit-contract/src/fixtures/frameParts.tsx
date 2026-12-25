import type { NavigationGroup, NavigationProps, TopBarProps, UiKit } from '@eavfw/core/kit';

import type { Fixture, Recorder } from '../types';
import { Box, Keep, LONG_TEXT, LONG_WORD } from './shared';

const LOGO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 150"><path fill="currentColor" ' +
    'd="M30 30h50v90H30zM95 30h50v90H95zM160 40l48-14 24 86-48 14z"/></svg>',
)}`;

const user = {
  name: 'Mikkel Lund',
  detail: 'mikkel.lund@bibliotek.test',
  fullName: 'Mikkel Lund',
  roles: ['Bibliotekar', 'Administrator'],
  signOutHref: '#log-ud',
};

export function drawTopBar(kit: UiKit, record: Recorder, changes: Partial<TopBarProps> = {}) {
  return (
    <kit.TopBar
      size="wide"
      title="Bibliotek"
      titleHref="#hjem"
      navigationToggle={{
        label: 'Vis eller skjul navigationen',
        isOpen: true,
        onToggle: () => record('onToggle')(),
      }}
      user={user}
      texts={{
        titleHint: 'Hjem',
        openProfile: 'Åbn profil for Mikkel Lund',
        profileTitle: 'Brugerprofil',
        signOut: 'Log ud',
        close: 'Luk',
      }}
      onNavigate={record('onNavigate')}
      {...changes}
    />
  );
}

const groupOf = (title: string, items: string[], current?: string): NavigationGroup => ({
  key: title,
  title,
  items: items.map((item) => ({
    key: item,
    title: item,
    href: `#${encodeURIComponent(item)}`,
    icon: 'entity',
    isCurrent: item === current,
  })),
});

const GROUPS = [
  groupOf('Udlån', ['Bøger', 'Forfattere', 'Lånere', 'Reservationer'], 'Bøger'),
  groupOf('Administration', ['Afdelinger', 'Medarbejdere']),
];

const makeAreas = (record: Recorder, names: string[]): NavigationProps['areas'] => ({
  label: 'Område',
  isLabelHidden: true,
  options: names.map((name) => ({ key: name, label: name })),
  selectedKey: names[0] ?? '',
  onSelect: record('onSelect'),
});

export function drawNavigation(
  kit: UiKit,
  record: Recorder,
  changes: Partial<NavigationProps> = {},
) {
  return (
    <kit.Navigation
      size="wide"
      label="Navigation"
      logo={{ src: LOGO, alt: 'Bibliotekets logo' }}
      groups={GROUPS}
      areas={null}
      isOpen
      onOpenChange={record('onOpenChange')}
      texts={{ expand: 'Fold navigationen ud', collapse: 'Fold navigationen sammen' }}
      onNavigate={record('onNavigate')}
      {...changes}
    />
  );
}

export const topBar: Fixture[] = [
  { name: 'Med bruger', render: (kit, record) => drawTopBar(kit, record) },
  {
    name: 'Uden bruger',
    render: (kit, record) => drawTopBar(kit, record, { user: null, navigationToggle: null }),
  },
  {
    name: 'Bruger uden anden linje og roller',
    render: (kit, record) =>
      drawTopBar(kit, record, { user: { ...user, detail: null, roles: [] } }),
  },
  {
    name: 'Smal',
    render: (kit, record) => (
      <Box width={360}>
        {drawTopBar(kit, record, {
          size: 'narrow',
          navigationToggle: {
            label: 'Vis eller skjul navigationen',
            isOpen: false,
            onToggle: () => record('onToggle')(),
          },
        })}
      </Box>
    ),
  },
  {
    name: 'Lange tekster',
    render: (kit, record) =>
      drawTopBar(kit, record, {
        title: LONG_TEXT,
        user: { ...user, name: LONG_WORD, detail: LONG_TEXT, roles: [LONG_WORD, LONG_TEXT] },
      }),
  },
];

function inBox(kit: UiKit, record: Recorder, changes: Partial<NavigationProps> = {}) {
  return (
    <Keep initial={changes.isOpen ?? true}>
      {(isOpen, setIsOpen) => (
        <Box height={600} flexDirection="row">
          {drawNavigation(kit, record, {
            ...changes,
            isOpen,
            onOpenChange: (next) => {
              record('onOpenChange')(next);
              setIsOpen(next);
            },
          })}
        </Box>
      )}
    </Keep>
  );
}

const FORTY = Array.from({ length: 40 }, (_, index) => `Samling ${index + 1}`);
const TEN_AREAS = Array.from({ length: 10 }, (_, index) => `Afdeling ${index + 1}`);

export const navigation: Fixture[] = [
  { name: 'Åben', render: (kit, record) => inBox(kit, record) },
  { name: 'Foldet sammen', render: (kit, record) => inBox(kit, record, { isOpen: false }) },
  {
    name: 'Uden logo',
    render: (kit, record) => inBox(kit, record, { logo: null }),
  },
  {
    name: '40 punkter, det sidste valgt',
    render: (kit, record) =>
      inBox(kit, record, { groups: [groupOf('Samlinger', FORTY, 'Samling 40')] }),
  },
  {
    name: '10 områder',
    render: (kit, record) => inBox(kit, record, { areas: makeAreas(record, TEN_AREAS) }),
  },
  { name: 'Smal, åben', render: (kit, record) => inBox(kit, record, { size: 'narrow' }) },
  {
    name: 'Smal, lukket',
    render: (kit, record) => inBox(kit, record, { size: 'narrow', isOpen: false }),
  },
  { name: 'Ingen punkter', render: (kit, record) => inBox(kit, record, { groups: [] }) },
  {
    name: 'Lange tekster',
    render: (kit, record) =>
      inBox(kit, record, {
        groups: [groupOf(LONG_TEXT, [LONG_WORD, LONG_TEXT], LONG_TEXT)],
        areas: makeAreas(record, [LONG_WORD, LONG_TEXT]),
      }),
  },
];
