import { splitText } from './split-text';

describe('splitText', () => {
  it('keeps short text whole', () => {
    expect(splitText('One. Two.', 20)).toEqual(['One. Two.']);
    expect(splitText('No full stop', 20)).toEqual(['No full stop']);
    expect(splitText('  ', 20)).toEqual([]);
  });

  it('cuts between sentences, also Hindi and Bengali ones', () => {
    expect(splitText('One two. Three four! Five?', 14)).toEqual([
      'One two.',
      'Three four!',
      'Five?',
    ]);
    expect(splitText('वह आया। वह गया।', 9)).toEqual(['वह आया।', 'वह गया।']);
    expect(splitText('সে এল। সে গেল।', 8)).toEqual(['সে এল।', 'সে গেল।']);
  });

  it('cuts a long sentence between words, and a long word anywhere', () => {
    expect(splitText('aaa bbb ccc ddd', 8)).toEqual(['aaa bbb', 'ccc ddd']);
    expect(splitText('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });

  it('loses nothing and respects the limit', () => {
    const text = 'Apu ran. "Wait!" cried Durga... They saw the train?! 3.5 miles away. '.repeat(20);
    const parts = splitText(text, 100);
    expect(parts.every((part) => part.length <= 100)).toBe(true);
    expect(parts.join('').replace(/\s/g, '')).toBe(text.replace(/\s/g, ''));
  });
});
