/** What a scenario can see of what an app's own code did. */
export const post = (path: string, body: object): Promise<Response> =>
  fetch(`/api/${path}`, { method: 'POST', body: JSON.stringify(body) });
