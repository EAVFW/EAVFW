import { Component, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { modernPreset } from '@eavfw/core';
import type { Preset } from '@eavfw/core';
import type { ManifestDefinition } from '@eavfw/manifest';
import { KITS, MemoryServer, SampleApp } from '@eavfw/showcase/app';
import type { KitEntry, LoadedKit, Theme } from '@eavfw/showcase/app';

import { completeManifest } from './completeManifest';
import { makeRecords } from './makeRecords';
import type { Tables } from './makeRecords';
import { isShow, tell } from './messages';
import type { Show } from './messages';
import { OwnApp } from './OwnApp';
import { extensions } from './samples/extensions';

interface Shown {
  manifest: ManifestDefinition;
  /** Another one each time, so nothing of the earlier manifest is left. */
  version: number;
  preset: Preset;
  loaded: LoadedKit | null;
  theme: Theme;
}

/** Shows what the page around it sends, and keeps the last good app when a manifest is wrong. */
export function Playground() {
  const [shown, setShown] = useState<Shown | null>(null);
  const tables = useRef<Tables>();
  const version = useRef(0);
  const lastAddress = useRef<string>();
  useEffect(() => {
    const show = async (message: Show) => {
      const turn = ++version.current;
      const { kit: kitName = 'fluent', theme = 'light', address, records } = message;
      try {
        const manifest = completeManifest(message.manifest);
        tables.current ??= records as Tables | undefined;
        tables.current = makeRecords(manifest, tables.current);
        if (address && address !== lastAddress.current) {
          lastAddress.current = address;
          window.history.replaceState(null, '', address);
        }
        const entry = KITS.find(({ key }) => key === kitName);
        const loaded = (await load(entry)) ?? null;
        const preset = entry?.preset ?? modernPreset;
        if (turn !== version.current) return;
        const server = new MemoryServer(manifest, tables.current, 'The name is taken');
        window.fetch = server.fetch;
        setShown({ manifest, version: turn, preset, loaded, theme });
        tell({ type: 'eavfw:shown' });
      } catch (error) {
        tell({ type: 'eavfw:error', message: messageOf(error) });
      }
    };
    const listen = ({ origin, data }: MessageEvent) => {
      if (origin === window.location.origin && isShow(data)) void show(data);
    };
    window.addEventListener('message', listen);
    tell({ type: 'eavfw:ready' });
    return () => window.removeEventListener('message', listen);
  }, []);

  if (!shown) return null;
  const { manifest, loaded, preset, theme } = shown;
  const [appName] = Object.keys(manifest.apps ?? {});
  return (
    <Guard key={shown.version}>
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

/** A manifest that cannot be drawn says so, and the next one is drawn again. */
class Guard extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    tell({ type: 'eavfw:error', message: error.message });
  }

  render() {
    const { error } = this.state;
    return error ? <p role="alert">Cannot be drawn: {error.message}</p> : this.props.children;
  }
}
