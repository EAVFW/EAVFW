import { useContext, useId, useState } from 'react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  FluentProvider,
  makeStyles,
  mergeClasses,
  Persona,
  tokens,
  typographyStyles,
} from '@fluentui/react-components';
import { Navigation20Regular } from '@fluentui/react-icons';
import { followLink } from '@eavfw/core/kit';
import type { TopBarProps, UserInfo } from '@eavfw/core/kit';

import { CloseButton } from './CloseButton';
import { metrics } from './metrics';
import { ThemesContext, FocusReturn, useSharedStyles } from './shared';

const useStyles = makeStyles({
  bar: {
    flex: 'none',
    display: 'flex',
    alignItems: 'center',
    height: metrics.topBarHeight,
    margin: `${metrics.cardMargin} ${metrics.cardMargin} 0`,
    paddingBlock: 0,
    paddingLeft: '8px',
  },
  title: {
    ...typographyStyles.subtitle1,
    fontSize: tokens.fontSizeBase600,
    lineHeight: tokens.lineHeightBase600,
    fontWeight: tokens.fontWeightRegular,
    minWidth: '60px',
    marginRight: '18px',
    color: tokens.colorBrandForegroundLink,
    textDecorationLine: 'none',
    ':hover': { color: tokens.colorBrandForegroundLinkHover },
  },
  toggle: { flex: 'none' },
  badge: { minWidth: 0, borderRadius: tokens.borderRadiusMedium },
  badgeAtEnd: { marginLeft: 'auto' },
  persona: {
    position: 'relative',
    top: '2px',
    minWidth: 0,
    maxWidth: '100%',
    '& > span': { minWidth: 0 },
  },
  profile: { maxWidth: metrics.profileWidth },
  signOut: {
    ...typographyStyles.body2,
    color: tokens.colorBrandForegroundLink,
    textDecorationLine: 'none',
    ':hover': { textDecorationLine: 'underline' },
  },
  name: { ...typographyStyles.body2, margin: 0, overflowWrap: 'anywhere' },
  roles: {
    ...typographyStyles.body2,
    margin: '20px 0 0',
    padding: 0,
    listStyleType: 'none',
    overflowWrap: 'anywhere',
  },
});

export function TopBar(props: TopBarProps) {
  const { size, title, titleHref, navigationToggle, user, texts, onNavigate } = props;
  const styles = useStyles();
  const shared = useSharedStyles();
  const { topBar } = useContext(ThemesContext);
  return (
    <FluentProvider theme={topBar} className={shared.noBox}>
      <header data-region="topbar" className={mergeClasses(shared.card, styles.bar)}>
        {navigationToggle && (
          <Button
            appearance="transparent"
            className={styles.toggle}
            icon={<Navigation20Regular />}
            aria-label={navigationToggle.label}
            aria-expanded={navigationToggle.isOpen}
            onClick={navigationToggle.onToggle}
          />
        )}
        <a
          href={titleHref}
          title={texts.titleHint}
          className={mergeClasses(styles.title, shared.cutText)}
          onClick={followLink(() => onNavigate(titleHref))}
        >
          {title}
        </a>
        {user && <Profile user={user} texts={texts} isAtEnd={size === 'wide'} />}
      </header>
    </FluentProvider>
  );
}

interface ProfileProps {
  user: UserInfo;
  texts: TopBarProps['texts'];
  isAtEnd: boolean;
}

function Profile({ user, texts, isAtEnd }: ProfileProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const detailId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const { page } = useContext(ThemesContext);
  return (
    <>
      <button
        type="button"
        className={mergeClasses(shared.plainButton, styles.badge, isAtEnd && styles.badgeAtEnd)}
        aria-describedby={user.detail ? detailId : undefined}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={shared.hidden}>{texts.openProfile}</span>
        <Persona
          aria-hidden
          className={styles.persona}
          name={user.name}
          primaryText={{ className: shared.cutText }}
          secondaryText={
            user.detail && {
              children: user.detail,
              className: shared.cutText,
              id: detailId,
            }
          }
        />
      </button>
      <FluentProvider theme={page} className={shared.noBox}>
        <Dialog
          modalType="non-modal"
          open={isOpen}
          onOpenChange={(_, data) => setIsOpen(data.open)}
        >
          <DialogSurface className={styles.profile}>
            <FocusReturn />
            <DialogBody>
              <DialogTitle
                action={<CloseButton label={texts.close} onClick={() => setIsOpen(false)} />}
              >
                {texts.profileTitle}
              </DialogTitle>
              <DialogContent>
                <a href={user.signOutHref} className={styles.signOut}>
                  {texts.signOut}
                </a>
                {user.fullName && <p className={styles.name}>{user.fullName}</p>}
                {user.roles.length > 0 && (
                  <ul className={styles.roles}>
                    {user.roles.map((role) => (
                      <li key={role}>{role}</li>
                    ))}
                  </ul>
                )}
              </DialogContent>
            </DialogBody>
          </DialogSurface>
        </Dialog>
      </FluentProvider>
    </>
  );
}
