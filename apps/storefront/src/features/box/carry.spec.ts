import { readMove } from './carry';

/** A finger that rested for a moment on an outfit on a phone's rail. */
const finger = {
  dx: 0,
  dy: 0,
  ms: 100,
  from: 'rail',
  isMouse: false,
  isRailLong: true,
} as const;
const mouse = { ...finger, isMouse: true };

describe('what a press on an outfit means once it has moved', () => {
  it.each([
    ['trembling', { ...finger, dx: 3, dy: 4 }, 'wait'],
    ['pulling down from the rail', { ...finger, dx: 2, dy: 8 }, 'lift'],
    ['swiping down over it', { ...finger, dy: 8, ms: 30 }, 'scroll'],
    ['going up from the rail', { ...finger, dy: -8 }, 'scroll'],
    ['swiping along the rail', { ...finger, dx: 8, dy: 5 }, 'scroll'],
    [
      'going along a rail that fits the screen',
      { ...finger, dx: 8, isRailLong: false },
      'lift',
    ],
  ] as const)('a finger %s', (_, move, meaning) => {
    expect(readMove(move)).toBe(meaning);
  });

  it.each([
    ['pulling up', { dy: -8, ms: 150 }, 'lift'],
    ['swiping up, to read on', { dy: -8, ms: 90 }, 'scroll'],
    ['going down', { dy: 8, ms: 150 }, 'scroll'],
    ['going sideways', { dx: -8, ms: 150 }, 'lift'],
  ] as const)('a finger on the box, %s', (_, move, meaning) => {
    expect(readMove({ ...finger, from: 'box', ...move })).toBe(meaning);
  });

  it('a mouse takes it along at once, and only pulls a long rail sideways', () => {
    expect(readMove({ ...mouse, dy: -8, ms: 5 })).toBe('lift');
    expect(readMove({ ...mouse, dx: 8, ms: 5 })).toBe('scroll');
    expect(readMove({ ...mouse, dx: 8, isRailLong: false })).toBe('lift');
    expect(readMove({ ...mouse, dx: 8, from: 'box' })).toBe('lift');
  });
});
