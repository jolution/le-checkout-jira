// Letters without a Unicode decomposition, so NFKD alone would drop them
const TRANSLITERATIONS = Object.freeze({
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  Ä: 'Ae',
  Ö: 'Oe',
  Ü: 'Ue',
  ß: 'ss',
  ø: 'o',
  Ø: 'O',
  æ: 'ae',
  Æ: 'Ae',
  œ: 'oe',
  Œ: 'Oe',
  ł: 'l',
  Ł: 'L',
  đ: 'd',
  Đ: 'D',
  ð: 'd',
  Ð: 'D',
  þ: 'th',
  Þ: 'Th',
});
const TRANSLITERATION_PATTERN = new RegExp(
  `[${Object.keys(TRANSLITERATIONS).join('')}]`,
  'g',
);
const MAX_SLUG_LENGTH = 255;

const trimSeparators = (text) => text.replace(/^[-_]+|[-_]+$/g, '');

// Order matters: umlauts must be mapped before NFKD would reduce them to their base letter
export const slugify = (name = '') =>
  trimSeparators(
    trimSeparators(
      name
        .replace(TRANSLITERATION_PATTERN, (char) => TRANSLITERATIONS[char])
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[\s./]+/g, '-')
        .replace(/[^a-z0-9_-]/g, '')
        .replace(/[-_]{2,}/g, '-'),
    ).slice(0, MAX_SLUG_LENGTH),
  );

export const buildBranchName = (prefix, issueKey, name) => {
  const slug = slugify(name);
  return slug ? `${prefix}/${issueKey}-${slug}` : `${prefix}/${issueKey}`;
};
