import { expect, it } from 'vitest';
import { cleanup, render } from 'vitest-browser-react';
import type { KitPart } from '@eavfw/core/kit';
import { getFixture } from '@eavfw/kit-contract';

import type { LoadedKit } from './kits';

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

function Sample({ loaded: { kit, Root }, id }: { loaded: LoadedKit; id: string }) {
  return (
    <div id={id}>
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

function setFluentStyles(isOn: boolean): void {
  for (const sheet of document.styleSheets) {
    const { ownerNode } = sheet;
    if (ownerNode instanceof Element && ownerNode.hasAttribute('data-make-styles-bucket')) {
      sheet.disabled = !isOn;
    }
  }
}

async function drawAlone(loaded: LoadedKit, id: string): Promise<ReturnType<typeof stylesIn>> {
  await render(<Sample loaded={loaded} id={id} />);
  const styles = stylesIn(id);
  await cleanup();
  return styles;
}

it('two kits in one document leave each other alone', async () => {
  const fluent = await import('./roots/fluent');
  const fluentAlone = await drawAlone(fluent, 'fluent');
  const shadcn = await import('./roots/shadcn');
  setFluentStyles(false);
  const shadcnAlone = await drawAlone(shadcn, 'shadcn');
  setFluentStyles(true);

  await render(
    <>
      <Sample loaded={fluent} id="fluent" />
      <Sample loaded={shadcn} id="shadcn" />
    </>,
  );
  expectSame(stylesIn('fluent'), fluentAlone);
  expectSame(stylesIn('shadcn'), shadcnAlone);
});
