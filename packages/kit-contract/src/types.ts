import type { ComponentType, ReactNode } from 'react';
import type { KitPart, UiKit } from '@eavfw/core/kit';

/** `record('onSave')` gives a callback that notes the call and its arguments. */
export type Recorder = (name: string) => (...args: unknown[]) => void;

/** One example of a part. Drawn by the contract suite and by the showcase. */
export interface Fixture {
  name: string;
  render: (kit: UiKit, record: Recorder) => ReactNode;
}

/** Leaving a part out does not compile. */
export type Fixtures = Record<KitPart, Fixture[]>;

/**
 * What a table does when its columns have no room: scroll sideways, or leave out columns from the
 * end when they would be narrower than this many pixels.
 */
export type NarrowTable = 'scrolls' | { dropsBelow: number };

export interface KitUnderTest {
  kit: UiKit;
  /** What the kit needs around it, such as a theme provider. */
  Root: ComponentType<{ children: ReactNode }>;
  narrowTable: NarrowTable;
}

/** Declares every contract test for one kit. There is no way to skip a case. */
export type DescribeKit = (subject: KitUnderTest) => void;
