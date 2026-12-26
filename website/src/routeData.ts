import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

import { BANNER } from '../banner.mjs';

/** Puts the banner on every page of the documentation that has none of its own. */
export const onRequest = defineRouteMiddleware(({ locals }) => {
  const { data } = locals.starlightRoute.entry;
  if (BANNER) data.banner ??= { content: BANNER };
});
