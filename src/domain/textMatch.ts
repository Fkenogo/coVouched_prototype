/** Loose text comparison: ignores case, accents, punctuation and spacing. */
export const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const has = (haystack: string, needle: string) =>
  ` ${norm(haystack).replace(/[^a-z0-9]+/g, ' ')} `.includes(` ${norm(needle).replace(/[^a-z0-9]+/g, ' ')} `);
