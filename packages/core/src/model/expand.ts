import type { EntityModel } from './EntityModel';
import { getNavigationName } from './EntityModel';
import type { FieldModel } from './types';

/** What to ask for along with a record: names of values, and records it points at. */
interface Branch {
  select: Set<string>;
  expand: Map<string, Branch>;
}

const newBranch = (): Branch => ({ select: new Set(), expand: new Map() });

/** The branch for a way through records, made when missing. A row number has no branch. */
const walk = (branch: Branch, way: string[]): Branch =>
  way
    .filter((name) => Number.isNaN(Number(name)))
    .reduce((parent, name) => {
      const child = parent.expand.get(name) ?? newBranch();
      parent.expand.set(name, child);
      return child;
    }, branch);

const toClauses = ({ expand }: Branch): string[] =>
  [...expand].map(([name, branch]) => {
    const options = [
      ...(branch.select.size > 0 ? [`$select=${[...branch.select].join(',')}`] : []),
      ...(branch.expand.size > 0 ? [`$expand=${toClauses(branch).join(',')}`] : []),
    ];
    return options.length > 0 ? `${name}(${options.join(';')})` : name;
  });

/** Lookups that hold the value: of a polymorphic lookup those behind it, else the field itself. */
const getSources = (field: FieldModel): FieldModel[] =>
  field.kind === 'polylookup' ? field.targets : [field];

/**
 * OData `$expand` for values on other records, and for the names of what lookups point at. Each
 * record is asked for once, however many fields need it.
 *
 * @param isWhole - Ask for the whole records instead of the values the fields need.
 */
export function buildExpand(model: EntityModel, fields: FieldModel[], isWhole = false): string {
  const root = newBranch();
  for (const field of fields.flatMap(getSources)) {
    const way = field.logicalName.split('/');
    const name = way.pop() ?? '';
    const holder = walk(root, way);
    if (!isWhole) holder.select.add(name);
    if (!field.lookupEntity) continue;
    const related = walk(holder, [getNavigationName(name)]);
    if (!isWhole) related.select.add(model.primaryField(model.get(field.lookupEntity)));
  }
  return toClauses(root).join(',');
}

/** Values the records themselves have. */
export const getOwnNames = (fields: FieldModel[]): string[] =>
  fields
    .flatMap(getSources)
    .map(({ logicalName }) => logicalName)
    .filter((name) => !name.includes('/'));
