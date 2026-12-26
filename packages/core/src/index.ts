// Set up the UI
export { EavProvider, useEav } from './EavProvider';
export type { EavProviderProps, EavUser } from './EavProvider';
export { classicPreset, modernPreset } from './preset';
export type { Preset } from './preset';
export type { Navigation, NavigationAttempt } from './navigation';
export { readUser } from './model/readUser';
export { getSignOutHref, toSignOutHref } from './signOut';
export type { Texts } from './texts';

// Add the app's own code
export { mergeExtensions, knownNames } from './extensions';
export type {
  CellProps,
  ControlRegistry,
  CustomControlProps,
  Extensions,
  FormScript,
  ListViewProps,
  PanelProps,
  RefineForm,
  RefineListQuery,
  RegisteredCommandProps,
  SaveCheck,
} from './extensions';
export { findGaps } from './model/gaps';
export type { Gap, GapKind, KnownNames } from './model/gaps';
export type { LayoutProps } from './layouts/layouts';
export type { IconDrawing, IconName, KitPart, UiKit } from './kit';

// Whole pages, and parts of them drawn by the kit
export { EavPage } from './components/EavPage';
export type { EavPageProps } from './components/EavPage';
export { AppFrame, PageServices } from './components/AppFrame';
export type { AppFrameProps } from './components/AppFrame';
export { AppPicker } from './layouts/AppPicker';
export { AreaPage } from './panels/AreaPage';
export { DashboardPage } from './panels/DashboardPage';
export { RecordList } from './components/RecordList';
export { RecordTable } from './components/RecordTable';
export type { RecordTableProps } from './components/RecordTable';
export { RelatedList } from './components/RelatedList';
export type { RelatedListProps } from './components/RelatedList';
export { RecordForm } from './components/RecordForm';
export type { RecordFormProps } from './components/RecordForm';
export { RecordField } from './components/RecordField';
export type { RecordFieldProps } from './components/RecordField';
export { RecordDialog } from './components/RecordDialog';
export type { RecordDialogProps } from './components/RecordDialog';
export { ActionDialog } from './components/ActionDialog';
export type { ActionDialogProps, DialogAction } from './components/ActionDialog';
export { HtmlBlock } from './components/HtmlBlock';
export { ManifestCommand } from './commands/ManifestCommand';
export type { ManifestCommandProps } from './commands/ManifestCommand';
export { WorkflowCommand } from './commands/WorkflowCommand';
export type { WorkflowCommandProps } from './commands/WorkflowCommand';

// Work with what is around a component
export {
  CurrentListContext,
  CurrentRecordContext,
  toCurrentList,
  toCurrentRecord,
  useAddedRecords,
  useAppInfo,
  useApps,
  useCommand,
  useConfirm,
  useCurrentList,
  useCurrentRecord,
  useMessages,
  useNavigation,
  useOpenQuestion,
  useReload,
  useTask,
  useWizard,
  useWizardForNew,
  useWorkflow,
} from './hooks';
export type {
  AddedRecords,
  AppInfo,
  AppLink,
  CommandOptions,
  ConfirmOptions,
  CurrentList,
  CurrentRecord,
  MessageOptions,
  Messages,
  WizardOpener,
  WorkflowOptions,
} from './hooks';
export { usePageContent } from './useSession';
export type { OpenQuestion, PageContent } from './session';

// Draw a page yourself: lists
export { useRecordList } from './data/useRecordList';
export type { RecordListOptions, RecordListState } from './data/useRecordList';
export type { ListStart } from './data/useListChoices';
export { useRecordCount } from './data/useRecordCount';
export type { RecordCount, RecordCountOptions } from './data/useRecordCount';
export { useRecordChanges } from './data/useRecordChanges';
export type { RecordChanges } from './data/useRecordChanges';
export { useDelete } from './data/useDelete';
export type { DeleteState } from './data/useDelete';
export type { ListQuery, ListSort } from './model/listModel';
export { getOperators, needsValue } from './model/filterModel';
export type { ColumnFilter, FilterOperator } from './model/filterModel';
export { formatValue } from './model/formatValue';
export { getTextLink } from './fields/textLink';

// Draw a page yourself: forms
export { useRecordForm } from './data/useRecordForm';
export type { RecordFormOptions, RecordFormState } from './data/useRecordForm';
export { useSaveAndGo } from './components/useSaveAndGo';
export type { Goal, SaveAndGoOptions } from './components/useSaveAndGo';
export { useUnsavedChanges } from './data/useUnsavedChanges';
export type { UnsavedChanges } from './data/useUnsavedChanges';
export { useFormScripts } from './data/useFormCode';
export { useLookup } from './data/useLookup';
export type { LookupOptions } from './data/useLookup';
export { useLookupFilter } from './fields/useLookupFilter';
export { usePolyLookup } from './fields/usePolyLookup';
export type { PolyLookup } from './fields/usePolyLookup';
export type { ChoiceOption, FieldLink } from './kit';
export { useChoices } from './fields/useChoices';
export type { ChoicesState } from './fields/useChoices';
export { useDescription } from './hooks/useDescription';
export { parseNumber, toNumberText } from './model/numberText';
export type { ParsedNumber } from './model/numberText';
export type { FieldErrors, SaveErrors } from './data/serverErrors';

// Draw a page yourself: commands, menus and wizards
export { CommandScope, useCommandScope } from './commands/useCommandScope';
export type {
  CommandScopeOptions,
  CommandScopeProps,
  CommandScopeState,
} from './commands/useCommandScope';
export type { StandardCommand } from './model/commands';
export type { Command } from './kit';
export { useWorkflowCommand } from './commands/useWorkflowCommand';
export type { WorkflowCommandOptions, WorkflowCommandState } from './commands/useWorkflowCommand';
export { useWizardSteps } from './wizards/useWizardSteps';
export type { WizardAction, WizardOptions, WizardState } from './wizards/useWizardSteps';
export { buildNavigation } from './model/navigationModel';
export type {
  SitemapGroup,
  SitemapItem,
  SitemapModel,
  SitemapOptions,
} from './model/navigationModel';

// Talk to the server without a form
export { saveRecord } from './data/saveRecord';
export type { SaveRequest, SaveResult } from './data/saveRecord';
export { deleteRecords } from './data/deleteRecords';
export type { DeleteRequest, RecordFailure } from './data/deleteRecords';
export { runWorkflow } from './data/runWorkflow';
export type { WorkflowAction, WorkflowRequest, WorkflowResult } from './data/runWorkflow';
export type { Values } from './data/values';

// Read the manifest
export { readManifest } from './model/readManifest';
export { EntityModel, getNavigationName, getTypeInfo } from './model/EntityModel';
export { getPolyStorage } from './model/polyLookup';
export type { PolyStorage } from './model/polyLookup';
export { isAllowed } from './model/roles';
export type { RoleRule } from './model/roles';
export { evaluate, isExpression, resolveFlag, resolveText } from './expressions';
export type {
  Evaluation,
  ExpressionFunction,
  ExpressionFunctions,
  ExpressionScope,
} from './expressions';
export { useExpressionScope } from './hooks/useExpressionScope';
export type {
  ColumnModel,
  FieldKind,
  FieldModel,
  FormModel,
  ListColumnModel,
  RelatedModel,
  SectionModel,
  Settings,
  TabModel,
  TextFormat,
} from './model/types';
