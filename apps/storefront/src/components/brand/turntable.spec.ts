import { createTurntable } from './turntable';

const TURN = Math.PI * 2;

/** Drags `pixels` in ten moves 16ms apart, and lets go; returns the time then. */
function drag(
  table: ReturnType<typeof createTurntable>,
  pixels: number,
  from = 1000,
): number {
  table.grab();
  for (let i = 1; i <= 10; i++) table.move(pixels / 10, from + i * 16);
  table.release(from + 160);
  return from + 160;
}

describe('the doll’s turntable', () => {
  it('stands still, facing the visitor, until something turns it', () => {
    expect(createTurntable({ isCalm: false }).at(5000)).toEqual({
      angle: 0,
      isMoving: false,
    });
  });

  it('follows the finger to the right and to the left', () => {
    const table = createTurntable({ isCalm: true });
    drag(table, 105);
    expect(table.at(2000).angle).toBeCloseTo(TURN / 4);
    drag(table, -210);
    expect(table.at(3000).angle).toBeCloseTo(-TURN / 4);
  });

  it('glides on after a flick, then faces the visitor again', () => {
    const table = createTurntable({ isCalm: false });
    const letGo = drag(table, 80);
    const left = table.at(letGo).angle;
    expect(table.at(letGo + 300).angle).toBeGreaterThan(left);

    let now = letGo + 300;
    while (table.at(now).isMoving && now < letGo + 20_000) now += 16;
    expect(now).toBeLessThan(letGo + 8000);
    expect(table.at(now).angle).toBeCloseTo(0);
  });

  it('does not glide when the finger rested before letting go', () => {
    const table = createTurntable({ isCalm: false });
    table.grab();
    table.move(20, 1000);
    table.move(20, 1016);
    table.release(1500);
    const { angle } = table.at(1500);
    expect(table.at(1900).angle).toBeCloseTo(angle);
  });

  it('can be caught in the middle of a glide', () => {
    const table = createTurntable({ isCalm: false });
    const letGo = drag(table, 200);
    const { angle } = table.at(letGo + 100);
    table.grab();
    expect(table.at(letGo + 400).angle).toBe(angle);
  });

  it('looks around once to greet, ending where it began', () => {
    const table = createTurntable({ isCalm: false });
    table.greet(1000);
    expect(table.at(900)).toEqual({ angle: 0, isMoving: true });
    expect(table.at(1800).angle).toBeGreaterThan(0.2);
    expect(table.at(2800).angle).toBeLessThan(-0.2);
    expect(table.at(3700)).toEqual({ angle: 0, isMoving: false });
  });

  it('does not greet someone already turning it', () => {
    const table = createTurntable({ isCalm: false });
    table.grab();
    table.move(40, 1000);
    table.greet(1010);
    expect(table.at(1400).angle).toBeCloseTo((40 / 420) * TURN);
  });

  it('moves only with the finger for visitors who asked for less motion', () => {
    const table = createTurntable({ isCalm: true });
    table.greet(0);
    expect(table.at(800)).toEqual({ angle: 0, isMoving: false });
    const letGo = drag(table, 105);
    const { angle, isMoving } = table.at(letGo + 5000);
    expect(angle).toBeCloseTo(TURN / 4);
    expect(isMoving).toBe(false);
  });
});
