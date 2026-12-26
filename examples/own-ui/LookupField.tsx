import { useEav, useLookup, useLookupFilter } from '@eavfw/core';
import { useLookupKeys } from '@eavfw/core/kit';

import type { ControlProps } from './TaskField';

/**
 * Offers what the filter in the manifest lets through. Type to search, and choose with the mouse or
 * the arrows and Enter. Erase the name to clear it.
 */
export function LookupField({ shared, field, form }: ControlProps) {
  const { model, texts } = useEav();
  const entityName = field.lookupEntity ?? '';
  const value = (form.values[field.logicalName] as string | null | undefined) ?? null;
  const filter = useLookupFilter(field, form.values);
  const lookup = useLookup({ entityName, selectedId: value, filter });
  const choose = (option: { id: string; label: string } | null) => {
    if (option) lookup.remember(option);
    form.setValue(field, option?.id ?? null);
    lookup.setIsOpen(false);
  };
  const keys = useLookupKeys({
    ...shared,
    ...lookup,
    value,
    onChange: (id) => form.setValue(field, id),
    onOpenChange: lookup.setIsOpen,
    onLeave: () => (lookup.search?.trim() === '' ? choose(null) : lookup.setIsOpen(false)),
    onSearch: lookup.setSearch,
    onSelect: choose,
    onCreate: null,
    texts: {
      search: texts.search(model.title(model.get(entityName), true)),
      clear: texts.clear,
      empty: texts.noMatches,
      loading: texts.loading,
      choose: texts.choose,
      create: texts.commands.create,
    },
  });
  const status = lookup.isLoading ? texts.loading : texts.noMatches;
  return (
    <span {...keys.boxProps}>
      <input {...keys.inputProps} />
      {keys.clear && (
        <button type="button" onClick={keys.clear}>
          {texts.clear}
        </button>
      )}
      {lookup.isOpen && (
        <ul {...keys.listProps}>
          {lookup.options.map((option) => (
            <li key={option.id} {...keys.optionProps(option)} data-active={option === keys.active}>
              {option.label}
            </li>
          ))}
          {lookup.options.length === 0 && <li>{lookup.error?.message ?? status}</li>}
        </ul>
      )}
    </span>
  );
}
