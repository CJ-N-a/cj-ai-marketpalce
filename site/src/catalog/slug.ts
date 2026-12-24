/** The part of a page address or anchor that stands for a name. */
export const slug = (name: string): string =>
  name.toLowerCase().replace(/[^\p{L}\p{N}._-]+/gu, '-');
