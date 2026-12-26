# Pages to copy

They have no look, so give them yours. Change `task` and the names of the files. The whole example, with a board, a toolbar and a menu, is `examples/own-ui` in the EAVFW repository.

## The set-up, once around the app

```tsx
// App.tsx
import { useEffect, useMemo, useState } from 'react';
import { classicPreset, EavProvider, readManifest, readUser } from '@eavfw/core';
import type { EavUser } from '@eavfw/core';
import { EAVClientProvider } from '@eavfw/manifest';

import { makeBrowserNavigation, usePath } from './browserNavigation';
import type { BrowserNavigation } from './browserNavigation';
import { TaskList } from './TaskList';
import { TaskForm } from './TaskForm';

/** Undefined until it is known, and null when nobody is signed in. */
function useSignedInUser(): EavUser | null | undefined {
  const [user, setUser] = useState<EavUser | null>();
  useEffect(() => {
    fetch('/.auth/me', { credentials: 'include' })
      .then(async (response) => (response.ok ? readUser(await response.json()) : null))
      .catch(() => null)
      .then(setUser);
  }, []);
  return user;
}

export function App({ manifestJson, base }: { manifestJson: unknown; base: string }) {
  const user = useSignedInUser();
  const [navigation] = useState(() => makeBrowserNavigation(base));
  const manifest = useMemo(() => readManifest(manifestJson), [manifestJson]);
  return (
    <EAVClientProvider baseUrl="/api">
      <EavProvider
        manifest={manifest}
        preset={classicPreset}
        navigation={navigation}
        appName="DefaultApp"
        user={user}
        locale="1033"
      >
        {user === null ? (
          <p role="alert">You are not signed in.</p>
        ) : (
          <Pages navigation={navigation} />
        )}
      </EavProvider>
    </EAVClientProvider>
  );
}

/** The addresses are `/task`, `/task/new` and `/task/{id}`, below `base`. */
function Pages({ navigation }: { navigation: BrowserNavigation }) {
  const [, id] = usePath(navigation);
  if (!id) return <TaskList />;
  return <TaskForm key={id} recordId={id === 'new' ? undefined : id} />;
}
```

- `browserNavigation.ts` is a file of the example. Copy it. An app with a router of its own writes the functions of the type `Navigation` around that one.
- `appName` is a key in `apps` of the manifest, and `baseUrl` the address of the API.
- Install `@eavfw/core`, `@eavfw/manifest` and `swr`. The packages are TypeScript, so the build must compile them. In Next that is `transpilePackages: ['@eavfw/core', '@eavfw/manifest']`. A project from the template has that list in `NEXT_TRANSPILE_MODULES` in `apps/<Namespace>.<App>/.env`, with a space between the names. Add `@eavfw/core` there, and leave `next.config.js` as it is; `@eavfw/manifest` is in it already. Look in `package.json` for whether an older `@eavfw/manifest` is pinned, and ask before you raise it: the pages of the template use it too.
- In the pages router of Next, one page such as `src/pages/crm/[[...path]].tsx` draws `<App>`. Load it with `dynamic(() => import('…'), { ssr: false })`, since the addresses are read from the browser. The manifest is `src/manifest.ts`.

A project from the template draws its own top bar and menu around every page. A page with a whole UI of its own asks for a layout without them, and one that is for signed-in users says so:

```tsx
// src/pages/crm/[[...path]].tsx
import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { RegisterFeature } from '@eavfw/apps';

RegisterFeature('BareLayout', ({ children }: { children: ReactNode }) => <>{children}</>);

const CrmApp = dynamic(() => import('../../components/CrmApp').then((m) => m.CrmApp), {
  ssr: false,
});

export default function CrmPage() {
  return <CrmApp />;
}

// With `authorize` the page is kept back until the user is signed in.
const props = { layout: 'BareLayout', authorize: true };

// #!if EXPORTS_FOR_BUILD === 'SSG'
CrmPage.getInitialProps = () => props;
// #!endif

// #!if EXPORTS_FOR_BUILD === 'SSR'
export const getServerSideProps = () => ({ props });
// #!endif
```

`CrmApp` in `src/components/CrmApp.tsx` draws `<App manifestJson={manifest} base="/crm" />`. Keep the comments with `#!if`: the build of the template reads them, and takes one of the two.

## A list

```tsx
// TaskList.tsx
import { formatValue, useEav, useNavigation, useRecordList } from '@eavfw/core';
import { followLink } from '@eavfw/core/kit';

export function TaskList() {
  const { model, texts } = useEav();
  const { createUrl, navigate, recordUrl, getParam, setParam } = useNavigation();
  const list = useRecordList({ entityName: 'task', start: { search: getParam('search') ?? '' } });
  const { columns, records, total = 0, page, pageSize } = list;
  const pages = pageSize ? Math.max(1, Math.ceil(total / pageSize)) : 1;
  const search = (text: string) => {
    list.setSearch(text);
    // In the address too, so it is still there after Back.
    setParam('search', text);
  };
  if (list.isHidden) return <p>{texts.noAccess}</p>;
  return (
    <main>
      <h1>{model.title(list.entity, true)}</h1>
      <button type="button" onClick={() => navigate(createUrl('task'))}>
        {texts.commands.create}
      </button>
      <input
        type="search"
        aria-label={texts.search(model.title(list.entity, true))}
        value={list.search}
        onChange={(event) => search(event.target.value)}
      />
      {list.error && <p role="alert">{list.error.message}</p>}
      {list.isLoading && <p role="status">{texts.loading}</p>}
      {!list.isLoading && !list.error && records.length === 0 && <p>{texts.noRecords}</p>}
      {records.length > 0 && (
        <table>
          <thead>
            <tr>
              {columns.map(({ key, label }) => (
                <th key={key} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                {columns.map(({ key, field, isPrimary }) => {
                  const text = formatValue(model, field, record, texts);
                  const href = recordUrl('task', record.id);
                  return (
                    <td key={key}>
                      {isPrimary ? (
                        <a href={href} onClick={followLink(() => navigate(href))}>
                          {text || texts.unnamed}
                        </a>
                      ) : (
                        text
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {pages > 1 && (
        <nav aria-label="Pages">
          <button type="button" disabled={page === 0} onClick={() => list.setPage(page - 1)}>
            {texts.commands.previousPage}
          </button>
          <span>{`${page + 1} / ${pages}`}</span>
          <button type="button" disabled={page + 1 >= pages} onClick={() => list.setPage(page + 1)}>
            {texts.commands.nextPage}
          </button>
        </nav>
      )}
    </main>
  );
}
```

`listAddress.ts` in the example keeps the order, the page and the filters in the address too.

## A form

```tsx
// TaskForm.tsx
import { useEffect, useId, useRef } from 'react';
import { useEav, useRecordForm, useSaveAndGo, useUnsavedChanges } from '@eavfw/core';
import type { RecordFormState, UnsavedChanges } from '@eavfw/core';

import { Field } from './Field';

export function TaskForm({ recordId }: { recordId?: string }) {
  const { model, texts } = useEav();
  const form = useRecordForm({ entityName: 'task', recordId });
  const saveAndGo = useSaveAndGo(form);
  const unsaved = useUnsavedChanges(form);
  const fields = useFocusOnError(form);
  if (form.isLoading) return <p role="status">{texts.loading}</p>;
  if (form.loadError && !form.record) return <p role="alert">{form.loadError.message}</p>;
  const name = form.record?.[model.primaryField(form.entity)];
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void saveAndGo(recordId ? null : 'record');
      }}
    >
      <h1>{String(name ?? texts.newRecord(model.title(form.entity)))}</h1>
      <WhatHappened form={form} />
      <div ref={fields}>
        {form.tabs.map((tab) => (
          <fieldset key={tab.key}>
            <legend>{tab.title}</legend>
            {tab.columns
              .flatMap(({ sections }) => sections)
              .flatMap((section) => section.fields)
              .map((field) => (
                <Field key={field.key} field={field} form={form} />
              ))}
          </fieldset>
        ))}
      </div>
      <button type="submit" disabled={form.isSaving || !form.isDirty}>
        {texts.commands.save}
      </button>
      <UnsavedQuestion unsaved={unsaved} />
    </form>
  );
}

/** Goes to the first field that is wrong when a save has failed. */
export function useFocusOnError({ outcome, isSaving }: RecordFormState) {
  const fields = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (outcome !== 'failed' || isSaving) return;
    fields.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [outcome, isSaving]);
  return fields;
}

/** That it is saved, or what is wrong and is not at a field that is drawn. */
export function WhatHappened({ form }: { form: RecordFormState }) {
  const { model, texts } = useEav();
  if (form.outcome === 'saved' && !form.isDirty) return <p role="status">{texts.saved}</p>;
  if (form.outcome !== 'failed') return null;
  const drawn = form.tabs
    .flatMap(({ columns }) => columns)
    .flatMap(({ sections }) => sections)
    .flatMap(({ fields }) => fields.map((field) => field.logicalName));
  const elsewhere = Object.entries(form.errors.fields)
    .filter(([name]) => !drawn.includes(name))
    .map(([name, errors]) => [model.findField(form.entity, name)?.label, ...errors].join(' '));
  return (
    <p role="alert">{[`${texts.notSaved}.`, ...form.errors.general, ...elsewhere].join(' ')}</p>
  );
}

export function UnsavedQuestion({ unsaved }: { unsaved: UnsavedChanges }) {
  return unsaved.isAsking ? <Leaving unsaved={unsaved} /> : null;
}

/** `showModal` keeps the focus in the question, and gives it back afterwards. */
function Leaving({ unsaved }: { unsaved: UnsavedChanges }) {
  const { texts } = useEav();
  const { isSaving, saveAndContinue, leave, stay } = unsaved;
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const { current } = dialog;
    current?.showModal();
    return () => current?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isSaving) stay();
      }}
    >
      <h2 id={titleId}>{texts.leaveTitle}</h2>
      <p>{texts.leaveText}</p>
      <button type="button" disabled={isSaving} onClick={() => void saveAndContinue()}>
        {texts.saveAndContinue}
      </button>
      <button type="button" disabled={isSaving} onClick={leave}>
        {texts.leave}
      </button>
      <button type="button" disabled={isSaving} onClick={stay}>
        {texts.stay}
      </button>
    </dialog>
  );
}
```

Every button in the form that does not save has `type="button"`, also one in a field, such as Clear in a lookup. Without it Enter in a text field presses the first of them, and that one saves too.

The key on `<TaskForm>` in `Pages` makes another record begin with its own form.

To write in one record after the other, save with `saveAndGo('new')`, and draw an empty form afterwards. The form that said "Saved" is then gone, so the message must be outside it:

```tsx
// NewTasks.tsx
import { useState } from 'react';
import { useEav, useMessages } from '@eavfw/core';

import { NewTask } from './NewTask';

export function NewTasks() {
  const { texts } = useEav();
  const { messages, show } = useMessages();
  const [turn, setTurn] = useState(0);
  const startOver = () => {
    show({ key: 'saved', intent: 'success', title: texts.saved, timeout: 4000 });
    setTurn((old) => old + 1);
  };
  return (
    <>
      <div role="status">
        {messages.map(({ key, title }) => (
          <p key={key}>{title}</p>
        ))}
      </div>
      <NewTask key={turn} onStartOver={startOver} />
    </>
  );
}
```

`NewTask` is `TaskForm` without a `recordId`, with `useSaveAndGo(form, { onStartOver })`. Give `useRecordForm` what the record begins with as `defaults: { status: 0 }`.

The commands of the manifest, such as **Finish**, are not in this form. When the form has a `ribbon`, take `Toolbar.tsx` and `useCommandScope` from the example.

## A field

One element for each `field.kind`. Leave the kinds your entity does not have, and let `default` be a text.

```tsx
// Field.tsx
import { useId } from 'react';
import { toNumberText, useEav, useLookup, useLookupFilter } from '@eavfw/core';
import type { FieldModel, RecordFormState } from '@eavfw/core';
import {
  controlProps,
  focusProps,
  fromDateInput,
  toDateInput,
  useLookupKeys,
} from '@eavfw/core/kit';
import type { AnyField } from '@eavfw/core/kit';

interface FieldProps {
  field: FieldModel;
  form: RecordFormState;
}

export function Field({ field, form }: FieldProps) {
  const id = useId();
  const errors = form.errors.fields[field.logicalName] ?? [];
  const shared: AnyField = {
    id,
    errors,
    label: field.label,
    isLabelHidden: field.isLabelHidden,
    description: null,
    placeholder: null,
    required: field.required,
    readOnly: field.readOnly,
    onFocusChange: (hasFocus) => form.setFocus(field, hasFocus),
  };
  const Control = field.kind === 'lookup' ? LookupControl : PlainControl;
  return (
    <div {...focusProps(shared)}>
      <label htmlFor={id}>
        {field.label}
        {field.required && <span aria-hidden> *</span>}
      </label>
      <Control shared={shared} field={field} form={form} />
      <span id={`${id}-errors`}>{errors.join(' ')}</span>
    </div>
  );
}

interface ControlProps extends FieldProps {
  shared: AnyField;
}

function PlainControl({ shared, field, form }: ControlProps) {
  const { model } = useEav();
  const value = form.values[field.logicalName];
  const text = String(value ?? '');
  const change = (next: unknown) => form.setValue(field, next);
  const props = { ...controlProps(shared), disabled: field.readOnly };
  switch (field.kind) {
    case 'boolean':
      return (
        <input
          {...props}
          type="checkbox"
          checked={value === true}
          onChange={(event) => change(event.target.checked)}
        />
      );
    case 'choice':
      return (
        <select
          {...props}
          value={text}
          onChange={(event) =>
            change(event.target.value === '' ? null : Number(event.target.value))
          }
        >
          <option value="" />
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    case 'date':
    case 'datetime': {
      const withTime = field.kind === 'datetime';
      return (
        <input
          {...props}
          type={withTime ? 'datetime-local' : 'date'}
          value={toDateInput(text, withTime)}
          onChange={(event) => change(fromDateInput(event.target.value, withTime))}
        />
      );
    }
    case 'integer':
    case 'decimal': {
      // Not `type="number"`: it loses what cannot be read, and then the user is not told.
      const number = typeof value === 'number' ? toNumberText(value, model.locale) : text;
      return (
        <input
          {...props}
          inputMode={field.kind === 'integer' ? 'numeric' : 'decimal'}
          value={form.typed[field.logicalName] ?? number}
          onChange={(event) => change(event.target.value || null)}
        />
      );
    }
    case 'multiline':
      return (
        <textarea
          {...props}
          rows={field.rows}
          value={text}
          onChange={(event) => change(event.target.value || null)}
        />
      );
    default:
      return (
        <input {...props} value={text} onChange={(event) => change(event.target.value || null)} />
      );
  }
}

/**
 * Offers what the filter in the manifest lets through. Type to search, and choose with the mouse or
 * the arrows and Enter. Empty it to clear it.
 */
function LookupControl({ shared, field, form }: ControlProps) {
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
```

Give `li[data-active='true']` a look of its own, or nobody can see where the arrows are. The value of a `file` or a `choices` field cannot be typed: use a part of a kit, or say that it is missing.
