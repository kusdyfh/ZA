import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import {
  hangingPose,
  isCalm,
  poseInBox,
  poseOnRail,
  type Flight,
  type Hand,
  type Pose,
} from './airborne-outfit';
import { useCarry, type Point, type Spot } from './carry';
import type { PackedPiece } from './contents';
import type { Outfit } from './outfits';
import { OUTFIT_WIDTH, PLACES } from './places';
import type { Box } from './use-box';

/** An outfit that is neither on its hanger nor in the box: in her hand, or on its way (airborne-outfit.tsx). */
export interface Trip {
  id: number;
  outfit: Outfit;
  /** What it is in the box; null while it isn't in it. */
  pieceId: string | null;
  start: Pose;
  largest: number;
  /** Null in her hand. */
  flight: Flight | null;
}

/** How long an outfit is on its way (ms), by itself or once it is let go. */
const BY_ITSELF = 560;
const LET_GO = 340;
/** How long the door of a shut box takes to swing out of an outfit's way (ms). */
const DOOR_OPENS = 1000;

/** In her hand it is closer to her, so a little larger. */
const HELD_SCALE = 1.06;
/** How long the message about a full box stays (ms). */
const NOTICE_MS = 4500;

let lastId = 0;

/**
 * Outfits moving between the rail and the box, by a tap or carried by hand.
 * The box and the rail say where theirs are with data attributes
 * (`data-hanger`, `data-place-of`); everything is measured on the screen.
 */
export function useMoves({
  box,
  rail,
  area,
}: {
  box: Box;
  rail: RefObject<HTMLElement | null>;
  /** Everything below the rail: an outfit let go anywhere in it goes into the box. */
  area: RefObject<HTMLElement | null>;
}) {
  const [trips, setTrips] = useState<readonly Trip[]>([]);
  const [isOverRail, setOverRail] = useState(false);
  const [isFull, setFull] = useState(false);
  const held = useRef<Held | null>(null);
  const at = useRef<Point>({ x: 0, y: 0 });
  const notice = useRef(0);
  useEffect(() => () => window.clearTimeout(notice.current), []);

  const pictureOnRail = (outfitId: string) =>
    rail.current?.querySelector<HTMLElement>(`[data-hanger="${outfitId}"]`) ??
    null;
  const hangerOf = (outfitId: string) =>
    pictureOnRail(outfitId)?.closest('button');
  const placeInBox = (pieceId: string | null) =>
    area.current?.querySelector<HTMLElement>(`[data-place-of="${pieceId}"]`) ??
    null;

  function onRail(outfitId: string): Pose | null {
    const picture = pictureOnRail(outfitId);
    return picture && poseOnRail(picture);
  }

  function inBox(pieceId: string | null): Pose | null {
    const marks = placeInBox(pieceId)?.querySelectorAll('[data-mark]');
    const [left, right, top, end] = Array.from(marks ?? [], (mark) => {
      const { x, y } = mark.getBoundingClientRect();
      return { x, y };
    });
    if (!left || !right || !top || !end) return null;
    return poseInBox(
      [left, right, top, end],
      area.current?.querySelector('[data-paper]')?.getBoundingClientRect(),
    );
  }

  function spotAt({ x, y }: Point): Spot | null {
    const above = rail.current?.getBoundingClientRect();
    if (above && y < above.bottom) return 'rail';
    const below = area.current?.getBoundingClientRect();
    return below && x > below.left && x < below.right && y < below.bottom
      ? 'box'
      : null;
  }

  /** How wide it is on the rail, and in the box as one of `count`. */
  function widths(count: number) {
    const picture = rail.current?.querySelector<HTMLElement>('[data-hanger]');
    const onHanger = picture ? poseOnRail(picture).across.x : 0;
    const inside = area.current?.querySelector('[data-inside]');
    const places = PLACES[Math.min(count, PLACES.length) - 1];
    const share = (places?.[0]?.scale ?? 1) * (OUTFIT_WIDTH / 100);
    return {
      rail: onHanger * HELD_SCALE,
      box: inside
        ? inside.getBoundingClientRect().width * share * HELD_SCALE
        : onHanger,
    };
  }

  /** Asked for with every frame: the box may still be opening under her hand. */
  function hand(): Hand {
    const isNew = held.current?.item === null;
    const width = widths(box.packed.length + (isNew ? 1 : 0));
    return spotAt(at.current) === 'box'
      ? { at: at.current, width: width.box, fold: 1 }
      : { at: at.current, width: width.rail, fold: 0 };
  }

  /** Where an outfit without a hanger fades: over the middle of the rail. */
  function overRail(): Pose | null {
    if (!rail.current) return null;
    const { left, top, width, height } = rail.current.getBoundingClientRect();
    return hangingPose(
      { x: left + width / 2, y: top + height / 2 },
      widths(1).rail,
    );
  }

  const tripFrom = (start: Pose, outfit: Outfit, pieceId: string | null) => {
    const width = widths(box.packed.length + 1);
    return {
      id: ++lastId,
      outfit,
      pieceId,
      start,
      largest: Math.max(start.across.x, width.rail, width.box),
    };
  };

  /** Sends an outfit on its way, from `start` or from wherever it already is in the air. */
  function send(
    outfit: Outfit,
    pieceId: string | null,
    start: Pose | null,
    flight: Flight,
  ) {
    if (isCalm()) {
      setTrips((now) => now.filter((trip) => trip.outfit.id !== outfit.id));
      return;
    }
    setTrips((now) => {
      if (now.some((trip) => trip.outfit.id === outfit.id)) {
        return now.map((trip) =>
          trip.outfit.id === outfit.id ? { ...trip, pieceId, flight } : trip,
        );
      }
      return start
        ? [...now, { ...tripFrom(start, outfit, pieceId), flight }]
        : now;
    });
  }

  const isShut = box.isClosed && trips.length === 0;
  const openedAt = useRef(-Infinity);
  useEffect(() => {
    if (!isShut) openedAt.current = performance.now();
  }, [isShut]);

  const toBox = (pieceId: string, ms: number): Flight => ({
    // It doesn't get there before the door is out of its way.
    ms: Math.max(
      ms,
      DOOR_OPENS - (isShut ? 0 : performance.now() - openedAt.current),
    ),
    to: () => inBox(pieceId),
    isAwaited: () => {
      const place = placeInBox(pieceId);
      return place !== null && !place.hasAttribute('data-lying');
    },
  });
  const toRail = (outfit: Outfit, ms: number): Flight => ({
    ms,
    to: () => onRail(outfit.id) ?? overRail(),
  });

  /** False when the box has no room for it. */
  function put(outfit: Outfit, ms: number): boolean {
    const start = onRail(outfit.id);
    const pieceId = box.put(outfit);
    window.clearTimeout(notice.current);
    setFull(pieceId === null);
    if (pieceId === null) {
      notice.current = window.setTimeout(() => setFull(false), NOTICE_MS);
      sway(hangerOf(outfit.id), [0, -5, 4, -3, 2, 0], 420);
      return false;
    }
    send(outfit, pieceId, start, toBox(pieceId, ms));
    // On a low screen the box, or the note's sizes, may be below its edge.
    area.current?.scrollIntoView?.({
      block: 'nearest',
      behavior: isCalm() ? 'auto' : 'smooth',
    });
    return true;
  }

  function takeOut(item: PackedPiece, ms = BY_ITSELF) {
    const { outfit, piece } = item;
    const start = inBox(piece.id);
    box.takeOut(item);
    setFull(false);
    showHanger(outfit.id);
    // No hanger waits for it when the rail has none in its color, or while another like it is in the box.
    const isMissed =
      pictureOnRail(outfit.id) !== null &&
      box.packed.filter((other) => other.outfit.id === outfit.id).length === 1;
    send(outfit, piece.id, start, {
      ...toRail(outfit, ms),
      isFading: !isMissed,
    });
  }

  /** Taken out on the note, where its line and its buttons go with it: the keyboard goes on from the rail. */
  function takeOutByNote(item: PackedPiece) {
    takeOut(item);
    const next =
      hangerOf(item.outfit.id) ?? rail.current?.querySelector('button');
    next?.focus({ preventScroll: true });
  }

  /** A hanger was tapped: its outfit goes into the box, or comes back. */
  function onHanger(outfit: Outfit) {
    const item = box.packed.find((other) => other.outfit.id === outfit.id);
    if (!item) put(outfit, BY_ITSELF);
    // Nobody can see into a closed box: first it opens on that piece.
    else if (box.isClosed) box.open(item.piece.id);
    else takeOut(item);
  }

  /** Scrolls the rail to an outfit's hanger. */
  function showHanger(outfitId: string) {
    const picture = pictureOnRail(outfitId);
    const row = picture?.closest('[data-rail]');
    if (!picture || !row) return;
    const seen = row.getBoundingClientRect();
    const { left, right } = picture.getBoundingClientRect();
    const by = Math.min(0, left - seen.left) + Math.max(0, right - seen.right);
    if (by !== 0) {
      row.scrollBy({
        left: by + Math.sign(by) * 12,
        behavior: isCalm() ? 'auto' : 'smooth',
      });
    }
  }

  /** The closed box was tapped with nothing in it: the outfits show that it is their turn. */
  function invite() {
    rail.current
      ?.querySelectorAll('[data-hanger]')
      .forEach((picture, index) =>
        sway(
          picture.closest('button'),
          [0, 3.4, -2.4, 1.2, 0],
          700,
          index * 40,
        ),
      );
  }

  function land({ id, outfit, flight }: Trip) {
    setTrips((now) => now.filter((trip) => trip.id !== id));
    // Back on its hanger it still has some swing in it.
    if (box.packed.some((item) => item.outfit.id === outfit.id)) return;
    if (!flight?.isFading) {
      sway(hangerOf(outfit.id), [0, 2.6, -1.8, 1, -0.4, 0], 780);
    }
  }

  const { grab, watchTouch } = useCarry<Held>({
    isRailLong: () => {
      const row = rail.current?.querySelector('[data-rail]');
      return row ? row.scrollWidth > row.clientWidth + 1 : false;
    },
    onLift: ({ outfit, item }, point) => {
      const start = item ? inBox(item.piece.id) : onRail(outfit.id);
      if (!start) return;
      held.current = { outfit, item };
      at.current = point;
      if (item) showHanger(outfit.id);
      const trip = tripFrom(start, outfit, item?.piece.id ?? null);
      setTrips((now) => [...now, { ...trip, flight: null }]);
    },
    onMove: (point) => {
      at.current = point;
      setOverRail(held.current !== null && spotAt(point) === 'rail');
    },
    onDrop: (point) => {
      if (!held.current) return;
      const { outfit, item } = held.current;
      const spot = point && spotAt(point);
      held.current = null;
      setOverRail(false);
      if (item) {
        const { id } = item.piece;
        if (spot === 'rail') takeOut(item, LET_GO);
        else send(outfit, id, null, toBox(id, LET_GO));
      } else if (spot !== 'box' || !put(outfit, LET_GO)) {
        send(outfit, null, null, toRail(outfit, LET_GO));
      }
    },
    onTap: ({ outfit, item }) =>
      item ? box.showPiece(item.piece.id) : onHanger(outfit),
  });

  /** The outfit seen at a point of the open box, from the one on top down. */
  function pieceAt({ x, y }: Point): PackedPiece | null {
    if (isShut) return null;
    const paper = area.current?.querySelector('[data-paper]');
    const edge = paper?.getBoundingClientRect().top ?? Infinity;
    if (y > edge) return null;
    return (
      [...box.packed].reverse().find(({ piece }) => {
        const place = placeInBox(piece.id)?.getBoundingClientRect();
        if (!place) return false;
        const { left, right, top, bottom, width } = place;
        // Beside the shirt its picture is empty.
        const rim = width * 0.12;
        return x > left + rim && x < right - rim && y > top && y < bottom;
      }) ?? null
    );
  }

  /** Whether an event was on the box itself, and not on the note beside it. */
  const pieceUnder = (event: MouseEvent<HTMLElement>) =>
    (event.target as Element).closest('[data-note]')
      ? null
      : pieceAt({ x: event.clientX, y: event.clientY });

  return {
    trips,
    hand,
    land,
    onHanger,
    takeOutByNote,
    invite,
    /** She has just tried to put in more than the box holds. */
    isFull,
    /** Hangers that are empty because their outfit is on its way. */
    awayOutfits: new Set(trips.map((trip) => trip.outfit.id)),
    /** Pieces that aren't in the box yet, or no longer. */
    awayPieces: new Set(trips.map((trip) => trip.pieceId)),
    /** The hanger that would get its outfit back if she let go of it now. */
    wantedOutfit: isOverRail
      ? (trips.find((trip) => trip.flight === null)?.outfit.id ?? null)
      : null,
    isCarrying: trips.some((trip) => trip.flight === null),
    /** For the parts outfits are taken from. */
    watchTouch,
    onHangerDown: (event: PointerEvent<HTMLElement>, outfit: Outfit) => {
      if (trips.every((trip) => trip.outfit.id !== outfit.id)) {
        grab(event, 'rail', { outfit, item: null });
      }
    },
    boxHandlers: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        const item = pieceUnder(event);
        if (item && trips.every((trip) => trip.pieceId !== item.piece.id)) {
          grab(event, 'box', { outfit: item.outfit, item });
        }
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== 'mouse') return;
        event.currentTarget.toggleAttribute(
          'data-over-outfit',
          pieceUnder(event) !== null,
        );
      },
      onClick: (event: MouseEvent<HTMLElement>) => {
        const item = pieceUnder(event);
        if (item) box.showPiece(item.piece.id);
      },
    },
  };
}

interface Held {
  outfit: Outfit;
  /** Null when it comes from the rail. */
  item: PackedPiece | null;
}

/** Swings a hanger through these angles (degrees). */
function sway(
  hanger: Element | null | undefined,
  turns: number[],
  duration: number,
  delay = 0,
) {
  if (!hanger || typeof hanger.animate !== 'function' || isCalm()) return;
  hanger.animate(
    turns.map((turn) => ({ transform: `rotate(${turn}deg)` })),
    { duration, delay, easing: 'ease-out' },
  );
}
