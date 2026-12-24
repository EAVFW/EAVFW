import { useEav } from '../EavProvider';
import type { Navigation } from '../navigation';

/**
 * The app's addresses. Asks before unsaved changes are lost.
 *
 * @example
 * ```ts
 * const navigation = useNavigation();
 * navigation.navigate(navigation.recordUrl('order', id));
 * ```
 */
export const useNavigation = (): Navigation => useEav().navigation;
