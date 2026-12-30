/** Loose text comparison: ignores case, accents, punctuation and spacing, in any script. */
export const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const words = (v: string) => norm(v).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
/** Whole words only. A needle with no letter or digit matches nothing. */
export const has = (haystack: string, needle: string) => words(needle) !== '' && ` ${words(haystack)} `.includes(` ${words(needle)} `);

const squash = (v: string) => words(v).replace(/ /g, '');
/**
 * Whether text gives a name away: plurals, run-together spellings and scripts written without spaces
 * count. A very short Latin name must stand as its own word or spelled-out letters ("G.I.Z."),
 * or it would refuse ordinary words.
 */
export const reveals = (text: string, name: string) => {
  const needle = squash(name);
  if (!/^[a-z0-9]{1,3}$/.test(needle)) return needle !== '' && squash(text).includes(needle);
  const tokens = words(text).split(' ');
  const exact = new RegExp(`^${needle}(s|\\d+)?$`);
  return tokens.some((_, i) => {
    let run = '';
    for (let j = i; j < tokens.length && run.length < needle.length; j++) run += tokens[j];
    return exact.test(run);
  });
};
