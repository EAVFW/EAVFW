export interface Hold {
  isOver: Promise<void>;
  release: () => void;
}

/** For an answer that waits until the test lets it go. */
export function makeHold(): Hold {
  let release = () => {};
  const isOver = new Promise<void>((resolve) => (release = resolve));
  return { isOver, release };
}
