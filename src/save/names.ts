// Everything we keep in a browser carries the directory the game is served from.
// Another app may live next door on the same host, or a second copy of this one.
//
//   "everett /everett/ saves"
//
// A space cannot appear in a path as the browser writes it, so no two names can
// run into each other and no name of ours can be the beginning of somebody else's.

/** The directory this page came from, such as "/" or "/everett/". */
export function homePath(): string {
  const base = (globalThis as { document?: Document }).document?.baseURI;
  if (!base) throw Error('A worker cannot see where the game is served from. Pass { path } from the page, which can ask homePath().');
  return new URL('.', base).pathname || '/';
}
export const named = (what: string, path: string = homePath()): string => `everett ${path} ${what}`;
