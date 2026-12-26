import { useEffect, useRef, useState } from 'react';
import { modernPreset } from '@eavfw/core';
import type { Preset } from '@eavfw/core';
import type { ManifestDefinition } from '@eavfw/manifest';
import { KITS, MemoryServer, SampleApp } from '@eavfw/showcase/app';
import type { KitEntry, LoadedKit, Theme } from '@eavfw/showcase/app';

import { findAddress } from './address';
import { completeManifest } from './completeManifest';
import { Guard } from './Guard';
import { makeRecords } from './makeRecords';
import type { Tables } from './makeRecords';
import { isChangeTheme, isShow, tell } from './messages';
import type { Show } from './messages';
import { OwnApp } from './OwnApp';
import { extensions } from './samples/extensions';

interface Shown {
  manifest: ManifestDefinition;
  /** Another one each time, so nothing of the earlier manifest is left. */
  version: number;
  preset: Preset;
  loaded: LoadedKit | null;
  tables: Tables;
}

/** Shows what the page around it sends, and keeps the last good app when a manifest is wrong. */
export function Playground() {
  const [shown, setShown] = useState<Shown | null>(null);
  const [theme, setTheme] = useState<Theme>('light');
  const version = useRef(0);
  const current = useRef<Shown | null>(null);
  /** The one before the current one. */
  const lastGood = useRef<Shown | null>(null);

  const draw = (next: Shown) => {
    const { hash } = window.location;
    const address = findAddress(next.manifest, hash);
    if (address !== hash) window.history.replaceState(null, '', address);
    window.fetch = new MemoryServer(next.manifest, next.tables, 'The name is taken').fetch;
    current.current = next;
    setShown(next);
  };

  const goBack = (error: Error) => {
    tell({ type: 'eavfw:error', message: error.message });
    const good = lastGood.current;
    lastGood.current = null;
    current.current = null;
    if (good) draw({ ...good, version: ++version.current });
  };

  useEffect(() => {
    const show = async (message: Show) => {
      const turn = ++version.current;
      const { kit: kitName = 'fluent', address, records, isNew } = message;
      if (message.theme) setTheme(message.theme);
      try {
        const manifest = completeManifest(message.manifest);
        const entry = KITS.find(({ key }) => key === kitName);
        const loaded = (await load(entry)) ?? null;
        if (turn !== version.current) return;
        const earlier = isNew ? undefined : current.current?.tables;
        const tables = makeRecords(manifest, earlier ?? (records as Tables | undefined));
        if (address) window.history.replaceState(null, '', address);
        lastGood.current = current.current ?? lastGood.current;
        draw({ manifest, version: turn, preset: entry?.preset ?? modernPreset, loaded, tables });
        tell({ type: 'eavfw:shown' });
      } catch (error) {
        tell({ type: 'eavfw:error', message: messageOf(error) });
      }
    };
    const listen = ({ origin, data }: MessageEvent) => {
      if (origin !== window.location.origin) return;
      if (isShow(data)) void show(data);
      if (isChangeTheme(data)) setTheme(data.theme);
    };
    window.addEventListener('message', listen);
    tell({ type: 'eavfw:ready' });
    return () => window.removeEventListener('message', listen);
  }, []);

  // The board has colours of its own, the same in the dark.
  const scheme = shown && !shown.loaded ? 'light' : theme;
  useEffect(() => {
    if (shown) document.documentElement.style.colorScheme = scheme;
  }, [shown, scheme]);

  if (!shown) return null;
  const { manifest, loaded, preset } = shown;
  const [appName] = Object.keys(manifest.apps ?? {});
  return (
    <Guard key={shown.version} onError={goBack}>
      {loaded ? (
        <SampleApp
          loaded={loaded}
          preset={preset}
          theme={theme}
          manifest={manifest}
          appName={appName}
          extensions={extensions}
          logo={null}
          locale="1033"
        />
      ) : (
        <OwnApp manifest={manifest} appName={appName} />
      )}
    </Guard>
  );
}

/** Fluent gets a theme of its own here; the showcase draws it with one of a typical older app. */
const load = async (entry?: KitEntry): Promise<LoadedKit | undefined> => {
  const loaded = await entry?.load();
  if (!loaded || entry?.key !== 'fluent') return loaded;
  return { ...loaded, Root: (await import('./roots/fluent')).Root };
};

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
