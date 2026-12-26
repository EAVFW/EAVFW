import crm from './crm.json';

type AttributeType = string | { type: string; [option: string]: unknown };
interface Manifest {
  entities: Record<
    string,
    { attributes: Record<string, { type: AttributeType; isPrimaryField?: boolean }> }
  >;
}

/** As many characters as there is room for beside the app. */
const WIDTH = 52;

/** The manifest as people write it, with an attribute on a line of its own when there is room. */
export function formatManifest(manifest: unknown): string {
  const write = (value: unknown, indent: string, before: string): string => {
    const flat = JSON.stringify(value, null, 1).replace(/\n\s*/g, ' ');
    const isFlat = typeof value !== 'object' || value === null;
    if (isFlat || before.length + flat.length < WIDTH) return flat;
    const inner = `${indent}  `;
    const [open, close] = Array.isArray(value) ? '[]' : '{}';
    const rows = Object.entries(value).map(([key, part]) => {
      const start = Array.isArray(value) ? inner : `${inner}"${key}": `;
      return start + write(part, inner, start);
    });
    return `${open}\n${rows.join(',\n')}\n${indent}${close}`;
  };
  return write(manifest, '', '');
}

export const heroManifest = formatManifest(crm);
/** The place in the app the reader begins. */
export const HERO_ADDRESS = '#/deal';

export interface Change {
  label: string;
  /** Where the change is seen. */
  address: string;
  /** What the change writes first, to find it in the text. */
  key: string;
  apply: (manifest: Manifest) => void;
  effect: string;
  /** What is seen on the board without a kit. Left out when that is nothing. */
  effectOnBoard?: string;
}

/** Changes a reader can make with one press. Each leaves the rest of the manifest as it is. */
export const CHANGES: Change[] = [
  {
    label: 'Add a closing date',
    address: '#/deal',
    key: 'Closing Date',
    apply: ({ entities: { Deal } }) => {
      const { Name, 'Closing Date': date = { type: 'date' }, ...others } = Deal.attributes;
      // Next to the name, where the list shows it on a small screen too.
      Deal.attributes = { ...(Name && { Name }), 'Closing Date': date, ...others };
    },
    effect: 'Closing Date is now a column in the list, and a field on the form.',
    effectOnBoard: 'Closing Date is now on every card.',
  },
  {
    label: 'Make Company required',
    address: '#/deal/deal-1',
    key: 'required',
    apply: ({ entities }) => {
      const { Company } = entities.Deal.attributes;
      const type = typeof Company.type === 'string' ? { type: Company.type } : Company.type;
      Company.type = { ...type, required: true };
    },
    effect: 'Company has a star on the form. A deal without a company is not saved.',
  },
  {
    label: 'Add contacts',
    address: '#/contact',
    key: 'Contact',
    apply: ({ entities }) => {
      entities.Contact ??= {
        attributes: {
          Name: { type: 'string', isPrimaryField: true },
          Email: { type: 'string' },
          Company: { type: { type: 'lookup', referenceType: 'Company' } },
        },
      };
    },
    effect: 'Contacts is now in the navigation, with a list and a form.',
  },
];
