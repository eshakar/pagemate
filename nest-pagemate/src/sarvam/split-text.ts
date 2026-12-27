/** A sentence with its closing marks (also the Hindi and Bengali danda) and spaces, or a rest. */
const SENTENCES = /[^.!?।॥\n]+[.!?।॥\n]*\s*|[.!?।॥\n]+\s*/gu;

/**
 * Cuts text into parts of at most `maxLength`, between sentences where possible. A longer
 * sentence is cut between words, and a longer word anywhere.
 */
export function splitText(text: string, maxLength: number): string[] {
  const pieces = (text.match(SENTENCES) ?? [])
    .flatMap((sentence) => (sentence.length > maxLength ? sentence.split(/(?<=\s)/u) : [sentence]))
    .flatMap((piece) => cut(piece, maxLength));

  const parts: string[] = [];
  let part = '';
  for (const piece of pieces) {
    if ((part + piece).length > maxLength) {
      parts.push(part);
      part = '';
    }
    part += piece;
  }
  return [...parts, part].map((p) => p.trim()).filter((p) => p !== '');
}

function cut(piece: string, maxLength: number): string[] {
  const slices: string[] = [];
  for (let i = 0; i < piece.length; i += maxLength) slices.push(piece.slice(i, i + maxLength));
  return slices;
}
