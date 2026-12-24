import { describe, expect, it } from 'vitest';

import type { TextFormat } from '../model/types';
import { englishFields } from '../words/fieldWords';
import { tripField } from './testPoly';
import { fillFilter, getLookupFilter } from './lookupFilter';
import { fromPercentText, toPercentText } from './percent';
import { readSchema } from './schemaField';
import { getTextLink } from './textLink';

describe('getTextLink', () => {
  const hrefOf = (format: TextFormat | undefined, value: unknown) =>
    getTextLink(format, value, englishFields)?.href;

  it('writes to an address, calls a number and opens a page', () => {
    expect(hrefOf('email', 'shop@example.test')).toBe('mailto:shop@example.test');
    expect(hrefOf('tel', '+45 12 34 56 78')).toBe('tel:+4512345678');
    expect(hrefOf('url', 'https://example.test/a')).toBe('https://example.test/a');
    expect(hrefOf('url', 'example.test/a')).toBe('https://example.test/a');
  });

  it('offers nothing for what is not one, or is not a page', () => {
    expect(hrefOf('email', 'shop')).toBeUndefined();
    expect(hrefOf('tel', 'ask Ida')).toBeUndefined();
    expect(hrefOf('url', 'javascript:alert(1)')).toBeUndefined();
    expect(hrefOf('url', 'not a page')).toBeUndefined();
    expect(hrefOf('url', null)).toBeUndefined();
    expect(hrefOf(undefined, 'shop@example.test')).toBeUndefined();
  });
});

describe('percent', () => {
  it('writes a share of 1 in percent, and reads it back', () => {
    expect(toPercentText(0.07, '1033')).toBe('7');
    expect(toPercentText(0.125, '1030')).toBe('12,5');
    expect(fromPercentText('12,5', '1030')).toBe(0.125);
    expect(fromPercentText('', '1030')).toBeNull();
    expect(fromPercentText('half', '1030')).toBe('half');
  });
});

describe('fillFilter', () => {
  it('puts values of the form in, every time they are named', () => {
    const filter = "a eq '{{record/a}}' or b eq '{{record/a}}'";
    expect(fillFilter(filter, { a: 'x' })).toBe("a eq 'x' or b eq 'x'");
    expect(fillFilter("a eq '{{record/a}}'", {})).toBe("a eq ''");
    expect(fillFilter('a eq {{record/a}}', {})).toBe('a eq null');
    expect(fillFilter('a eq {{record/a}}', { a: 7 })).toBe('a eq 7');
  });

  it('cannot be made to ask for something else by a value', () => {
    const text = "x' or 'a' eq 'a";
    const quoted = "'x'' or ''a'' eq ''a'";
    expect(fillFilter("a eq '{{record/a}}'", { a: text })).toBe(`a eq ${quoted}`);
    expect(fillFilter('a eq {{record/a}}', { a: text })).toBe(`a eq ${quoted}`);
  });

  it("takes the form's filter before the attribute's", () => {
    const attribute = { logicalName: 'a', type: { type: 'lookup', filter: 'a eq 1' } };
    const field = { ...tripField('Boat'), attribute: attribute as never };
    const scope = { values: {}, user: null, functions: {} };
    expect(getLookupFilter(field, scope)).toBe('a eq 1');
    expect(getLookupFilter({ ...field, settings: { filter: 'a eq 2' } }, scope)).toBe('a eq 2');
    expect(getLookupFilter(tripField('Boat'), scope)).toBeUndefined();
  });
});

describe('readSchema', () => {
  const read = (schema: object, uiSchema?: object) =>
    readSchema({ ...tripField('Boat'), settings: { schema, uiSchema } });

  it('turns the values to choose between into options', () => {
    const found = read({ title: 'Size', type: 'string', enum: ['S', 'L'], enumNames: ['Small'] });
    expect(found?.field).toMatchObject({
      kind: 'choice',
      label: 'Size',
      options: [
        { value: 0, label: 'Small' },
        { value: 1, label: 'L' },
      ],
    });
    expect([found?.toShown('L'), found?.toShown('M'), found?.toStored(1)]).toEqual([1, null, 'L']);
    expect(found?.toStored(null)).toBeNull();
  });

  it('uses the control for the type, and leaves alone what is more than a value', () => {
    expect(read({ type: 'number' })?.field.kind).toBe('decimal');
    expect(read({ type: 'string' }, { 'ui:widget': 'textarea' })?.field.kind).toBe('multiline');
    expect(read({ type: 'object' })).toBeNull();
  });
});
