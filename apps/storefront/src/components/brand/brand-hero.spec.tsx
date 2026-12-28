import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { BrandHero } from './brand-hero';

const draw = jest.fn();
const dispose = jest.fn();
const loadDoll = jest.fn<Promise<unknown>, unknown[]>();
jest.mock('./doll-3d/model', () => ({
  loadDoll: (...args: unknown[]) => loadDoll(...args),
}));
jest.mock('./doll-3d/viewer', () => ({
  createDollViewer: () => Promise.resolve({ draw, dispose }),
}));

// jsdom has no PointerEvent; a MouseEvent subclass carries clientX/clientY.
class TestPointerEvent extends MouseEvent {
  pointerId: number;
  pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? 'mouse';
  }
}

function renderHero() {
  return render(
    <BrandHero
      title="Find your fit."
      subtitle="Scrubs"
      ctaLabel="Shop now"
      ctaHref="/shop"
    />,
  );
}

const doll = (container: HTMLElement) =>
  container.querySelector('[data-live]') as HTMLElement;

async function untilLive(container: HTMLElement) {
  await waitFor(
    () => expect(doll(container)).toHaveAttribute('data-live', 'true'),
    { timeout: 3000 },
  );
}

function dragAcross(target: HTMLElement, fromX: number, toX: number) {
  fireEvent.pointerDown(target, { clientX: fromX, clientY: 100 });
  fireEvent.pointerMove(target, { clientX: (fromX + toX) / 2, clientY: 100 });
  fireEvent.pointerMove(target, { clientX: toX, clientY: 100 });
  fireEvent.pointerUp(target, { clientX: toX, clientY: 100 });
}

describe('BrandHero', () => {
  beforeAll(() => {
    Object.assign(window, { PointerEvent: TestPointerEvent });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    loadDoll.mockResolvedValue({});
    // Reduced motion: nothing moves but what the finger moves.
    window.matchMedia = jest.fn().mockReturnValue({
      matches: true,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    });
  });

  it('shows one doll, as a still picture, before the model is there', () => {
    const { container } = renderHero();
    expect(
      container.querySelectorAll('img[src*="za-doll-still"]'),
    ).toHaveLength(1);
    expect(doll(container)).toHaveAttribute('data-live', 'false');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('turns her with a drag anywhere on the scene', async () => {
    const { container } = renderHero();
    await untilLive(container);
    dragAcross(container.querySelector('section') as HTMLElement, 100, 205);
    await waitFor(() =>
      expect(draw).toHaveBeenLastCalledWith(expect.closeTo(Math.PI / 2)),
    );
  });

  it('leaves an up-and-down drag to the page', async () => {
    const { container } = renderHero();
    await untilLive(container);
    const scene = container.querySelector('section') as HTMLElement;
    fireEvent.pointerDown(scene, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(scene, { clientX: 110, clientY: 180 });
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(draw.mock.calls.every(([angle]) => angle === 0)).toBe(true);
  });

  it('does not follow a link after a turn that started on it', async () => {
    const { container } = renderHero();
    await untilLive(container);
    const link = screen.getByRole('link', { name: /Shop now/ });
    const onClick = jest.fn((event: Event) => event.preventDefault());
    link.addEventListener('click', onClick);

    dragAcross(link, 300, 150);
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps the still picture when the model cannot be loaded', async () => {
    loadDoll.mockRejectedValue(new Error('offline'));
    const { container } = renderHero();
    await waitFor(() => expect(loadDoll).toHaveBeenCalled(), { timeout: 3000 });
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(doll(container)).toHaveAttribute('data-live', 'false');
  });

  it('puts the drawing away when the page is left', async () => {
    const { container, unmount } = renderHero();
    await untilLive(container);
    unmount();
    expect(dispose).toHaveBeenCalledTimes(1);
  });
});
