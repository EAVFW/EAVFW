const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** A whole id. The server refuses a filter that compares an id with anything else. */
export const isId = (text: string): boolean => ID.test(text);
