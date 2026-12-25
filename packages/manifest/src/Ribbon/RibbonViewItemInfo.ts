/** Configuration for a single ribbon button (visibility, disabled state, quick-create support). */
export type RibbonViewItemInfo = {
  /** An expression is written as a text, e.g. `"@equals(formvalue('status'), 0)"`. */
  visible?: boolean | string;
  disabled?: boolean;
  supportQuickCreate?: boolean;
  visibleOnCard?: boolean;
  /** What the button says. Without it the key is shown. */
  text?: string;
  /** More about it, for a tooltip. */
  title?: string;
  iconProps?: { iconName?: string };
  /** `order` places the button among the others. */
  data?: { order?: number; [key: string]: unknown };
  /** Only users with one of the roles see the button. */
  roles?: { allowed?: string[] };
  /** The name of a workflow on the server, or what the button does in the form. */
  workflow?: string | { actions: Record<string, unknown> };
  /** `text` and `title` in other languages, by locale. */
  locale?: { [locale: string]: { text?: string; title?: string } };
};
