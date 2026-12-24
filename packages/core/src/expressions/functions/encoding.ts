import type { ExpressionFunctions } from '../types';
import { toText } from './text';

/** Files and texts as base64, in UTF-8. */
export const encodingFunctions: ExpressionFunctions = {
  base64: ([text]) => encode(toText(text)),
  base64ToString: ([text]) => decode(toText(text)),
  base64ToBinary: ([text]) => toBinary(toText(text)),
  binary: ([text]) => toBinary(encode(toText(text))),
  dataUri: ([text]) => `data:text/plain;charset=utf-8;base64,${encode(toText(text))}`,
  dataUriToBinary: ([uri]) => toBinary(encode(toText(uri))),
};

const toBinary = (content: string) => ({
  '$content-type': 'application/octet-stream',
  $content: content,
});

const encode = (text: string): string =>
  btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(''));

const decode = (base64: string): string =>
  new TextDecoder().decode(Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0)));
