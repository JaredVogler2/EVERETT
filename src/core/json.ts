/** Nesting outside quoted strings in UTF-8 JSON. Skip the byte after a backslash, including an escaped quote. */
export function depthOf(json: Uint8Array): number {
  let depth = 0, most = 0;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (c === 34) { while (++i < json.length && json[i] !== 34) if (json[i] === 92) i++; }
    else if (c === 123 || c === 91) { if (++depth > most) most = depth; }
    else if (c === 125 || c === 93) depth--;
  }
  return most;
}
