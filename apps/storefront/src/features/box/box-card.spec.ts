import { act, renderHook } from '@testing-library/react';
import { useCardPlace } from './box-card';

const EMPTY = { hasPieces: false, isPieceComing: false, isOpen: false };
const COMING = { hasPieces: true, isPieceComing: true, isOpen: true };
const LYING = { ...COMING, isPieceComing: false };

const start = (box: typeof EMPTY) => {
  const { result, rerender } = renderHook(useCardPlace, { initialProps: box });
  return {
    place: () => result.current.place,
    land: () => act(() => result.current.land()),
    now: rerender,
  };
};

describe('useCardPlace', () => {
  it('follows the first piece into the box, once, and leaves with the last', () => {
    const card = start(EMPTY);
    expect(card.place()).toBe('away');
    card.now(COMING);
    expect(card.place()).toBe('expected');
    card.now(LYING);
    expect(card.place()).toBe('flying');
    card.land();
    expect(card.place()).toBe('in');
    // Another piece is no reason to fly again.
    card.now(COMING);
    expect(card.place()).toBe('in');
    card.now(EMPTY);
    expect(card.place()).toBe('away');
  });

  it('is simply there in a box that was packed before, or without movement', () => {
    const card = start(EMPTY);
    card.now(LYING);
    expect(card.place()).toBe('in');
  });

  it('is in the box by the time that shuts', () => {
    const card = start(COMING);
    card.now({ ...LYING, isOpen: false });
    expect(card.place()).toBe('in');
    card.now(LYING);
    expect(card.place()).toBe('in');
  });

  it('turns back when the piece it follows does', () => {
    const card = start(COMING);
    card.now({ ...COMING, hasPieces: false, isPieceComing: false });
    expect(card.place()).toBe('away');
  });
});
