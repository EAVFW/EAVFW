import { expect, it } from 'vitest';
import { cleanup, render } from 'vitest-browser-react';
import type { KitPart } from '@eavfw/core/kit';
import { getFixture } from '@eavfw/kit-contract';

import type { LoadedKit } from './kits';
import * as fluent from './roots/fluent';
import * as shadcn from './roots/shadcn';

const DRAWN: Array<[KitPart, string]> = [
  ['CommandBar', 'Tilbage, opret, gem og slet'],
  ['Tabs', 'Tre faner'],
  ['Section', 'Med titel'],
  ['Table', 'Sorteret, filtreret og valgt'],
  ['Button', 'Primær'],
  ['TextField', 'Tom med fejl'],
  ['BooleanField', 'Udfyldt'],
  ['ChoiceField', 'Udfyldt'],
];

/** The style sheets of each kit. */
const FLUENT_STYLES = '[data-make-styles-bucket]';
const SHADCN_STYLES = '[data-vite-dev-id*="/ui-shadcn/"]';

/** Without pointer events, so that a mouse left somewhere by another test gives no hover colours. */
function Sample({ loaded: { kit, Root }, id }: { loaded: LoadedKit; id: string }) {
  return (
    <div id={id} style={{ pointerEvents: 'none' }}>
      <Root theme="light">
        {DRAWN.map(([part, name]) => (
          <div key={part}>{getFixture(part, name).render(kit, () => () => undefined)}</div>
        ))}
      </Root>
    </div>
  );
}

/** The computed style of every element, in order. A variable nobody uses changes nothing. */
const stylesIn = (id: string): Array<Record<string, string>> =>
  [...document.querySelectorAll(`#${id} *`)].map((element) => {
    const style = getComputedStyle(element);
    const values = [...style]
      .filter((name) => !name.startsWith('--'))
      .map((name) => [name, style.getPropertyValue(name)]);
    return { element: element.outerHTML.slice(0, 80), ...Object.fromEntries(values) };
  });

/** Only what differs, so a failure can be read. */
function expectSame(together: ReturnType<typeof stylesIn>, alone: ReturnType<typeof stylesIn>) {
  expect(alone.length).toBeGreaterThan(50);
  expect(together).toHaveLength(alone.length);
  const changes = together.flatMap((styles, index) =>
    Object.keys(styles)
      .filter((name) => name !== 'element' && styles[name] !== alone[index][name])
      .map((name) => `${styles.element} ${name}: ${alone[index][name]} -> ${styles[name]}`),
  );
  expect(changes).toEqual([]);
}

function setStyles(selector: string, isOn: boolean): void {
  const sheets = [...document.styleSheets].filter(
    ({ ownerNode }) => ownerNode instanceof Element && ownerNode.matches(selector),
  );
  expect(sheets.length, `no style sheet matches ${selector}`).toBeGreaterThan(0);
  sheets.forEach((sheet) => (sheet.disabled = !isOn));
}

async function drawWithout(otherStyles: string, loaded: LoadedKit, id: string) {
  setStyles(otherStyles, false);
  await render(<Sample loaded={loaded} id={id} />);
  const styles = stylesIn(id);
  await cleanup();
  setStyles(otherStyles, true);
  return styles;
}

it('two kits in one document leave each other alone', async () => {
  const fluentAlone = await drawWithout(SHADCN_STYLES, fluent, 'fluent');
  const shadcnAlone = await drawWithout(FLUENT_STYLES, shadcn, 'shadcn');

  await render(
    <>
      <Sample loaded={fluent} id="fluent" />
      <Sample loaded={shadcn} id="shadcn" />
    </>,
  );
  expectSame(stylesIn('fluent'), fluentAlone);
  expectSame(stylesIn('shadcn'), shadcnAlone);
});
