import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { clampPhotoFraming, PHOTO_ZOOM_MAX, PHOTO_ZOOM_MIN } from '@za/shared';
import type { Framing, FramingRules } from './framing-math';
import { FramingStage } from './framing-stage';

const RULES: FramingRules = {
  zoomMin: PHOTO_ZOOM_MIN,
  zoomMax: PHOTO_ZOOM_MAX,
  zoomUnit: 1,
  clamp: clampPhotoFraming,
};

let framing: Framing;

/** A 200 × 200 frame at the page's top-left corner, so 2 px are 1% of it. */
function Stage() {
  const [current, setCurrent] = useState<Framing>({
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  });
  framing = current;
  return (
    <>
      <FramingStage
        framing={current}
        rules={RULES}
        onChange={setCurrent}
        label="Photo"
        describedBy="help"
        className="aspect-square"
      >
        <span />
      </FramingStage>
      <button onClick={() => setCurrent({ zoom: 2, offsetX: 0, offsetY: 0 })}>
        Reset to 200%
      </button>
    </>
  );
}

function renderStage() {
  render(<Stage />);
  const stage = screen.getByTestId('framing-stage');
  stage.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200);
  return stage;
}

/** jsdom's pointer events carry no position, so these are mouse events under a pointer event's name. */
function pointer(stage: HTMLElement, type: string, id: number, x = 0, y = 0) {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX: x,
    clientY: y,
  });
  Object.defineProperty(event, 'pointerId', { value: id });
  fireEvent(stage, event);
}

function wheel(stage: HTMLElement, deltaY: number, x = 100, y = 100) {
  const event = new WheelEvent('wheel', {
    deltaY,
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
  });
  act(() => {
    stage.dispatchEvent(event);
  });
  return event;
}

describe('FramingStage', () => {
  beforeAll(() => {
    // Missing from jsdom.
    global.DOMRect ??= class {
      constructor(
        public x = 0,
        public y = 0,
        public width = 0,
        public height = 0,
      ) {}
      get left() {
        return this.x;
      }
      get top() {
        return this.y;
      }
    } as unknown as typeof DOMRect;
  });

  it('moves the photo with the pointer, and stops when it lifts', () => {
    const stage = renderStage();

    pointer(stage, 'pointermove', 1, 50, 50);
    expect(framing.offsetX).toBe(0);

    pointer(stage, 'pointerdown', 1, 50, 50);
    pointer(stage, 'pointermove', 1, 70, 40);
    expect(framing).toEqual({ zoom: 1, offsetX: 10, offsetY: -5 });
    pointer(stage, 'pointermove', 1, 60, 40);
    expect(framing).toEqual({ zoom: 1, offsetX: 5, offsetY: -5 });

    pointer(stage, 'pointerup', 1, 60, 40);
    pointer(stage, 'pointermove', 1, 150, 150);
    expect(framing).toEqual({ zoom: 1, offsetX: 5, offsetY: -5 });
  });

  it('zooms with two fingers, then moves with the one left, without a jump', () => {
    const stage = renderStage();

    pointer(stage, 'pointerdown', 1, 80, 100);
    pointer(stage, 'pointerdown', 2, 120, 100);
    pointer(stage, 'pointermove', 1, 60, 100);
    pointer(stage, 'pointermove', 2, 140, 100);
    expect(framing).toEqual({ zoom: 2, offsetX: 0, offsetY: 0 });

    pointer(stage, 'pointerup', 2, 140, 100);
    expect(framing).toEqual({ zoom: 2, offsetX: 0, offsetY: 0 });
    pointer(stage, 'pointermove', 1, 60, 120);
    expect(framing).toEqual({ zoom: 2, offsetX: 0, offsetY: 10 });
  });

  it('zooms with the wheel about the pointer, keeping the page still', () => {
    const stage = renderStage();

    const event = wheel(stage, -100, 150, 100);
    expect(event.defaultPrevented).toBe(true);
    expect(framing.zoom).toBe(1.22);
    // The part of the photo under the pointer, 25% right of the middle, stays there.
    expect((25 - framing.offsetX) / framing.zoom).toBeCloseTo(25, 0);
  });

  it('adds up small wheel steps that would each round to nothing', () => {
    const stage = renderStage();

    for (let step = 0; step < 50; step += 1) wheel(stage, -2);
    expect(framing.zoom).toBe(1.22);
  });

  it('zooms from the framing as it is now after something else changed it', () => {
    const stage = renderStage();

    wheel(stage, -100);
    fireEvent.click(screen.getByText('Reset to 200%'));
    wheel(stage, -100);
    expect(framing.zoom).toBe(2.44);
  });
});
