import crm from './crm.json';

type Json = Record<string, any>;

/** The manifest as people write it, with an attribute on a line of its own when there is room. */
export function formatManifest(manifest: unknown): string {
  const write = (value: unknown, indent: string): string => {
    const flat = JSON.stringify(value, null, 1).replace(/\n\s*/g, ' ');
    if (typeof value !== 'object' || value === null || indent.length + flat.length < 58)
      return flat;
    const inner = `${indent}  `;
    const rows = Object.entries(value).map(
      ([key, part]) => `${inner}"${key}": ${write(part, inner)}`,
    );
    return `{\n${rows.join(',\n')}\n${indent}}`;
  };
  return write(manifest, '');
}

export const heroManifest = formatManifest(crm);

/** Changes a reader can make with one press. Each leaves the rest of the manifest as it is. */
export const CHANGES: Array<{ label: string; address: string; apply: (manifest: Json) => void }> = [
  {
    label: 'Add a closing date',
    address: '#/deal/deal-1',
    apply: ({ entities }) => {
      entities.Deal.attributes['Closing Date'] = { type: 'date' };
    },
  },
  {
    label: 'Make Company required',
    address: '#/deal/deal-1',
    apply: ({ entities }) => {
      entities.Deal.attributes.Company.type.required = true;
    },
  },
  {
    label: 'Add contacts',
    address: '#/contact',
    apply: ({ entities }) => {
      entities.Contact = {
        attributes: {
          Name: { type: 'string', isPrimaryField: true },
          Email: { type: 'string' },
          Company: { type: { type: 'lookup', referenceType: 'Company' } },
        },
      };
    },
  },
];
