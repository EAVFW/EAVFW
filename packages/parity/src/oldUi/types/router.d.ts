import type { NextRouter } from 'next/router';

declare module 'next/router' {
  /** Next has it, but its own types leave it out. */
  export function makePublicRouterInstance(router: unknown): NextRouter;
}
