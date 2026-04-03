export const BANNED_WORDS = ['kys', 'nigger', 'fag', 'retard'];

export function hasRiskyWord(input: string) {
  const lowered = input.toLowerCase();
  return BANNED_WORDS.some((word) => lowered.includes(word));
}
