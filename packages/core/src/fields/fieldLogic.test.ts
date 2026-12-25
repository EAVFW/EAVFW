import { describe, expect, it } from 'vitest';

import type { Values } from '../data/values';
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

  it('adds no quotes in the middle of a quoted text', () => {
    const filter = "contains(name,'abc {{record/a}}') and b eq {{record/b}}";
    expect(fillFilter(filter, { a: "O'Hara", b: 'x y' })).toBe(
      "contains(name,'abc O''Hara') and b eq 'x y'",
    );
    expect(fillFilter("a eq 'it''s {{record/a}}'", { a: 'x y' })).toBe("a eq 'it''s x y'");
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

describe('a filter with expressions', () => {
  const fill = (filter: string, values: Values) =>
    getLookupFilter(
      { ...tripField('Boat'), settings: { filter } },
      { values, user: null, functions: {} },
    );

  it('doubles the quotes of a value that stands in a quoted text', () => {
    const values = { name: "O'Hara", size: 7 };
    expect(fill("name eq '@{formvalue('name')}'", values)).toBe("name eq 'O''Hara'");
    expect(fill("a eq 'to @{formvalue('name')}' or b eq 1", values)).toBe(
      "a eq 'to O''Hara' or b eq 1",
    );
    expect(fill("size gt @{formvalue('size')}", values)).toBe('size gt 7');
    expect(fill("@concat('size gt ', formvalue('size'))", values)).toBe('size gt 7');
  });

  it('fills in what stands in the filter, and not what stands in a value', () => {
    const values = { a: '{{record/b}}', b: 'hidden', c: "@{formvalue('b')}" };
    expect(fill("x eq '@{formvalue('a')}' and y eq '{{record/b}}'", values)).toBe(
      "x eq '{{record/b}}' and y eq 'hidden'",
    );
    expect(fill("x eq '{{record/c}}'", values)).toBe("x eq '@{formvalue(''b'')}'");
    expect(fill("@formvalue('a')", values)).toBe('{{record/b}}');
    expect(fill("@if(true, 'x eq {{record/b}}', '')", values)).toBe('x eq hidden');
  });

  it('is left as it is written where it cannot be worked out', () => {
    expect(fill("x eq '@{nobody()}' and y eq {{record/b}}", { b: 1 })).toBe(
      "x eq '@{nobody()}' and y eq 1",
    );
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
