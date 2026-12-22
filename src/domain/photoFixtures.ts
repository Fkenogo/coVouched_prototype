/**
 * Fictional profile pictures for the prototype: flat illustrations, not photographs of anyone.
 * Choosing one stores only its id. No file is uploaded or read.
 */
const art = (bg: string, fg: string, hair: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${bg}"/><circle cx="48" cy="38" r="20" fill="${hair}"/><circle cx="48" cy="42" r="16" fill="${fg}"/><path d="M16 96c2-22 16-32 32-32s30 10 32 32z" fill="${hair}"/></svg>`
  )}`;

export const PHOTO_FIXTURES: readonly { id: string; en: string; fr: string; src: string }[] = [
  { id: 'fixture-blue', en: 'Fictional picture 1 (blue)', fr: 'Image fictive 1 (bleu)', src: art('#D6EAF2', '#C98F6B', '#176480') },
  { id: 'fixture-green', en: 'Fictional picture 2 (green)', fr: 'Image fictive 2 (vert)', src: art('#E3F0DF', '#8D5A3B', '#35642B') },
  { id: 'fixture-amber', en: 'Fictional picture 3 (amber)', fr: 'Image fictive 3 (ambre)', src: art('#FBEBD3', '#B87A52', '#8A4B00') },
];

export const photoSrc = (id: string | undefined): string | undefined => PHOTO_FIXTURES.find((p) => p.id === id)?.src;
