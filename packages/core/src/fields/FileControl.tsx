import { useRef, useState } from 'react';

import { useEav } from '../EavProvider';
import type { FieldControlProps } from './fieldControlProps';
import { readAsBase64 } from './readAsBase64';

/** A file that is a value on the record itself. Its name is known only right after it is chosen. */
export function FileControl({ shared }: FieldControlProps<string>) {
  const { kit, texts } = useEav();
  const { value, onChange } = shared;
  const [picked, setPicked] = useState<{ name: string; content: string } | null>(null);
  const [isUnreadable, setIsUnreadable] = useState(false);
  const latest = useRef<File | null>(null);
  const pick = async (file: File) => {
    latest.current = file;
    const content = await readAsBase64(file).catch(() => null);
    if (latest.current !== file) return;
    setIsUnreadable(content === null);
    if (content === null) return;
    setPicked({ name: file.name, content });
    onChange(content);
  };
  const remove = () => {
    latest.current = null;
    onChange(null);
  };
  const name = picked?.content === value ? picked?.name : undefined;
  return (
    <kit.FileField
      {...shared}
      errors={isUnreadable ? [...shared.errors, texts.notLoaded] : shared.errors}
      accept={null}
      value={
        value
          ? {
              name: name ?? texts.fields.file,
              href: name ? null : `data:application/octet-stream;base64,${value}`,
            }
          : null
      }
      onChange={remove}
      onPick={(file) => void pick(file)}
      texts={{ choose: texts.fields.chooseFile, remove: texts.fields.removeFile }}
    />
  );
}
