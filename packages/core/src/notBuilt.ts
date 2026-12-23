/** Stands in for a function or component that is agreed but not written yet. */
export const notBuilt = (name: string) => (): never => {
  throw new Error(`${name} is not built yet`);
};
