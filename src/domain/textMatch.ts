/** Loose text comparison: ignores case, accents, punctuation and spacing, in any script. */
export const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const words = (v: string) => norm(v).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
/** Whole words only. A needle with no letter or digit matches nothing. */
export const has = (haystack: string, needle: string) => words(needle) !== '' && ` ${words(haystack)} `.includes(` ${words(needle)} `);
