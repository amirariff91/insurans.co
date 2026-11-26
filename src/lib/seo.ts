const baseTitleSuffix = ' | Insurans.co';

function truncateAtWordBoundary(text: string, max: number): string {
  const value = text.trim();
  if (max <= 0) return '';
  if (value.length <= max) return value;
  if (max === 1) return '…';

  const candidate = value.slice(0, max - 1).trimEnd();
  const boundary = Math.max(candidate.lastIndexOf(' '), candidate.lastIndexOf('\n'), candidate.lastIndexOf('\t'));
  if (boundary < 0) return '…';
  const prefix = candidate.slice(0, boundary).trimEnd();
  return `${prefix}…`;
}

export function buildTitle(
  primary: string,
  opts: { suffix?: string; max?: number } = {},
): string {
  const suffix = opts.suffix ?? baseTitleSuffix;
  const max = opts.max ?? 60;
  return truncateAtWordBoundary(primary, max - suffix.length);
}

export function buildDescription(text: string, max = 155): string {
  return truncateAtWordBoundary(text, max);
}

export const SITE_SUFFIX = baseTitleSuffix;

/** The text cut at the last word boundary within `max` characters, with no ellipsis (titles must not show "…"). */
export function cutAtWord(text: string, max: number): string {
  const value = text.trim();
  if (value.length <= max) return value;
  const candidate = value.slice(0, max + 1);
  const boundary = candidate.lastIndexOf(' ');
  return (boundary > 0 ? candidate.slice(0, boundary) : value.slice(0, max)).replace(/[\s,;:(–-]+$/, '');
}

/** First title in `candidates` that fits 60 characters with the site suffix, else the first that fits without it. */
export function fitTitle(candidates: string[], max = 60): { title: string; siteSuffix: boolean } {
  const withSuffix = candidates.find((t) => t.length <= max - baseTitleSuffix.length);
  if (withSuffix) return { title: withSuffix, siteSuffix: true };
  const bare = candidates.find((t) => t.length <= max);
  return { title: bare ?? cutAtWord(candidates[candidates.length - 1], max), siteSuffix: false };
}

// Abbreviations whose full stop does not end a sentence ("Sdn. Bhd.", "no. SSM").
const NOT_A_STOP = /(?:^|\s)(?:Sdn|no|No|Dr|St)\.$/;

/** Sentences of a text, split after . ! or ? followed by a space and a capital, digit or quote. */
function sentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (const m of text.matchAll(/[.!?](?=\s+["“(A-Z0-9])/g)) {
    const end = (m.index ?? 0) + 1;
    if (NOT_A_STOP.test(text.slice(start, end))) continue;
    out.push(text.slice(start, end).trim());
    start = end;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/**
 * A meta description that ends on a full sentence: whole trailing sentences are dropped until the text fits
 * `max`. Only when the first sentence alone is longer does it fall back to the word cut (which ends in "…").
 */
export function descriptionBySentence(text: string, max = 155): string {
  const value = text.trim().replace(/\s+/g, ' ');
  if (value.length <= max) return value;
  const parts = sentences(value);
  for (let n = parts.length - 1; n >= 1; n -= 1) {
    const joined = parts.slice(0, n).join(' ');
    if (joined.length <= max) return joined;
  }
  return truncateAtWordBoundary(value, max);
}
