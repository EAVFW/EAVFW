import { useGaps } from '../data/useGaps';
import { useEav } from '../EavProvider';

export interface GapMessageProps {
  entityName: string;
  part: 'forms' | 'views';
  /** Null when the entity has no form or view of its own. */
  name: string | null;
  /** A part of it that is not used here, e.g. `ribbon`. */
  unused?: string;
}

/** Names what the manifest asks for and the core cannot do yet, so nothing is missing in silence. */
export function GapMessage({ entityName, part, name, unused }: GapMessageProps) {
  const { kit, texts } = useEav();
  const gaps = useGaps(entityName, part, name, unused);
  if (gaps.length === 0) return null;
  return (
    <kit.Message intent="warning" title={texts.unsupported} close={null}>
      {gaps.join(', ')}
    </kit.Message>
  );
}
