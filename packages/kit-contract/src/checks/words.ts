import { createElement, isValidElement } from 'react';
import type { ComponentType } from 'react';
import type { KitPart, UiKit } from '@eavfw/core/kit';

import { fixtures } from '../fixtures';

const WORD = /\p{L}+/gu;
const SPOKEN = ['aria-label', 'aria-description', 'aria-valuetext', 'aria-roledescription'];
const DRAWN = ['title', 'alt', 'placeholder', 'aria-placeholder'];

/** Props that steer a part and are never read by anyone. */
const NOT_WORDS = new Set(
  'key id idBase icon href src size direction align intent shape sort openOn kind openKey currentKey placement format accept css'.split(
    ' ',
  ),
);

export interface WordWatch {
  /** The same kit, but it notes every word it is given. */
  kit: UiKit;
  /** Words on the page that nobody gave the kit. */
  findStray: () => string[];
}

/**
 * A kit may show the words in its props, the initials of the user, and names of months and days
 * in the culture it is given. Everything else is a word of its own.
 */
export function watchWords(kit: UiKit): WordWatch {
  const given = new Set<string>();
  const parts = Object.keys(fixtures) as KitPart[];
  const watched = parts.map((part) => {
    const Part = kit[part] as ComponentType<object>;
    const Watched = (props: object) => {
      collect(props, given);
      return createElement(Part, props);
    };
    return [part, Watched];
  });
  return {
    kit: { ...kit, ...Object.fromEntries(watched) },
    findStray: () => [...new Set(wordsOnPage())].filter((word) => !given.has(word)),
  };
}

function collect(value: unknown, given: Set<string>): void {
  if (typeof value === 'string') addWords(value, given);
  else if (Array.isArray(value)) value.forEach((item) => collect(item, given));
  else if (isValidElement(value)) collect(value.props, given);
  else if (typeof value === 'object' && value !== null) collectObject(value, given);
}

function collectObject(value: object, given: Set<string>): void {
  for (const [key, item] of Object.entries(value)) {
    if (!NOT_WORDS.has(key)) collect(item, given);
  }
  if ('html' in value) addWords(String(value.html).replace(/<[^>]*>/g, ' '), given);
  if ('signOutHref' in value && 'name' in value) addInitials(String(value.name), given);
  if ('culture' in value) addDateWords(String(value.culture), given);
  if ('rows' in value && 'columns' in value) collectTable(value as TableTexts, given);
}

/** The texts a table makes by calling a function. */
function collectTable(table: TableTexts, given: Set<string>): void {
  table.rows.forEach((row) => collect(table.selection?.texts.selectRow(row.label), given));
  table.columns.forEach((column) => collect(table.columnPanel?.buttonLabel(column.label), given));
}

interface TableTexts {
  rows: Array<{ label: string }>;
  columns: Array<{ label: string }>;
  selection: { texts: { selectRow: (label: string) => string } } | null;
  columnPanel: { buttonLabel: (label: string) => string } | null;
}

function addWords(text: string, given: Set<string>): void {
  text.match(WORD)?.forEach((word) => given.add(word));
}

function addInitials(name: string, given: Set<string>): void {
  const initials = (name.match(WORD) ?? []).map((word) => word.charAt(0).toUpperCase());
  [...initials, initials.join('')].forEach((text) => given.add(text));
}

function addDateWords(culture: string, given: Set<string>): void {
  for (const style of ['long', 'short', 'narrow'] as const) {
    const month = new Intl.DateTimeFormat(culture, { month: style });
    const weekday = new Intl.DateTimeFormat(culture, { weekday: style });
    const days = Array.from({ length: 12 }, (_, index) => new Date(2024, index, index + 1));
    for (const text of days.flatMap((day) => [month.format(day), weekday.format(day)])) {
      addWords(text, given);
      addWords(text.charAt(0).toUpperCase() + text.slice(1), given);
    }
  }
  for (const dateStyle of ['full', 'long', 'medium'] as const) {
    const format = new Intl.DateTimeFormat(culture, { dateStyle, timeStyle: 'short' });
    addWords(format.format(new Date(2024, 0, 1)), given);
  }
}

function wordsOnPage(): string[] {
  const elements = [...document.body.querySelectorAll('*')].filter(
    (element) => !element.closest('script, style, template'),
  );
  const texts = elements.flatMap((element) => [
    ...[...element.childNodes].map((node) => (node instanceof Text ? node.data : '')),
    ...[...SPOKEN, ...DRAWN].map((name) => element.getAttribute(name) ?? ''),
    element instanceof HTMLInputElement && !['checkbox', 'radio'].includes(element.type)
      ? element.value
      : '',
  ]);
  return texts.flatMap((text) => text.match(WORD) ?? []);
}
