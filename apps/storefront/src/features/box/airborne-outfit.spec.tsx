import { render, waitFor } from '@testing-library/react';
import {
  AirborneOutfit,
  hangingPose,
  poseInBox,
  type Flight,
} from './airborne-outfit';
import type { Outfit } from './outfits';

const PINK: Outfit = {
  id: 'pink',
  color: { name: 'pink', hex: '#f4b8cf', note: null },
  photos: 'photo',
  sizes: [{ variantId: 'pink-M', label: 'M', price: 60_000 }],
};
const START = hangingPose({ x: 40, y: 80 }, 60);

function fly(flight: Flight) {
  const onLand = jest.fn();
  render(
    <AirborneOutfit
      outfit={PINK}
      start={START}
      largest={120}
      hand={() => ({ at: START.middle, width: 60, fold: 0 })}
      flight={flight}
      onLand={onLand}
    />,
  );
  return onLand;
}
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

describe('an outfit on its way', () => {
  it('lands once the picture that takes its place is there', async () => {
    let isAwaited = true;
    const onLand = fly({
      to: () => hangingPose({ x: 200, y: 400 }, 120),
      ms: 20,
      isAwaited: () => isAwaited,
    });
    await wait(150);
    expect(onLand).not.toHaveBeenCalled();
    isAwaited = false;
    await waitFor(() => expect(onLand).toHaveBeenCalledTimes(1));
  });

  it('only leaves once there is somewhere to go', async () => {
    let box: ReturnType<Flight['to']> = null;
    const onLand = fly({ to: () => box, ms: 100 });
    await wait(150);
    box = hangingPose({ x: 200, y: 400 }, 120);
    // It still takes its time: it doesn't jump there.
    await wait(50);
    expect(onLand).not.toHaveBeenCalled();
    await waitFor(() => expect(onLand).toHaveBeenCalledTimes(1));
  });
});

it('lies in the box as its picture does, down to the paper over it', () => {
  const pose = poseInBox(
    [
      { x: 0, y: 30 },
      { x: 100, y: 30 },
      { x: 50, y: 0 },
      { x: 50, y: 60 },
    ],
    { top: 66, height: 100 } as DOMRect,
  );
  expect(pose).toMatchObject({
    middle: { x: 50, y: 50 },
    across: { x: 100, y: 0 },
    down: { x: 0, y: 100 },
    fold: 1,
  });
  expect(pose.tuck).toBeCloseTo(0.2);
});
