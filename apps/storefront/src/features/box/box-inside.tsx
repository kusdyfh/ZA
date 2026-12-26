'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { cn } from '@za/shared';
import { MARKS } from './airborne-outfit';
import type { PackedPiece } from './contents';
import { OUTFIT_PICTURE_PIXELS, outfitPictureUrl } from './outfit-photos';
import { OutfitShape } from './outfit-shape';
import type { Outfit } from './outfits';
import { OUTFIT_HEIGHT, OUTFIT_WIDTH, PLACES, type Place } from './places';

/** How long an outfit takes to be lifted out. */
const LIFT_MS = 200;

/**
 * What is seen in the open box: the outfits in the store's own printed
 * paper, one sheet behind them and one folded over them, as they ship. It
 * fills whatever frame it is given, all in shares of it.
 */
export function BoxInside({
  packed,
  awayIds,
}: {
  packed: readonly PackedPiece[];
  /** Pieces that are still on their way here, or in her hand (use-moves.ts). */
  awayIds: ReadonlySet<string | null>;
}) {
  const shown = useLingering(packed);
  const places = PLACES[packed.length - 1] ?? [];

  return (
    <div aria-hidden="true" className="absolute inset-0">
      <Image
        src="/brand/za-box/paper-back.webp"
        alt=""
        width={827}
        height={882}
        unoptimized
        className="absolute inset-0 h-full w-full"
      />
      <div
        data-inside
        className="absolute inset-x-[1.4%] inset-y-[1.6%] isolate overflow-hidden"
      >
        {shown.map((item) => {
          const index = packed.findIndex(
            (other) => keyOf(other) === keyOf(item),
          );
          return (
            <PackedOutfit
              key={keyOf(item)}
              pieceId={item.piece.id}
              outfit={item.outfit}
              place={places[index] ?? null}
              order={index}
              isAway={awayIds.has(item.piece.id)}
            />
          );
        })}
      </div>
      <Image
        data-paper
        src="/brand/za-box/paper-front.webp"
        alt=""
        width={1034}
        height={412}
        unoptimized
        className="absolute inset-x-0 bottom-0 h-[37.4%] w-full"
      />
    </div>
  );
}

/** Another color in a piece's place is another outfit: one is lifted out as the other goes in. */
const keyOf = ({ piece, outfit }: PackedPiece) => `${piece.id} ${outfit.id}`;

/** The pieces, and for a moment those just taken out, so they can be seen leaving. */
function useLingering(packed: readonly PackedPiece[]): readonly PackedPiece[] {
  const [before, setBefore] = useState(packed);
  const [leaving, setLeaving] = useState<readonly PackedPiece[]>([]);
  if (packed !== before) {
    setBefore(packed);
    setLeaving(
      [...before, ...leaving].filter(
        (item) => !packed.some((other) => keyOf(other) === keyOf(item)),
      ),
    );
  }
  useEffect(() => {
    if (leaving.length === 0) return;
    const timer = window.setTimeout(() => setLeaving([]), LIFT_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  return [...packed, ...leaving];
}

function PackedOutfit({
  pieceId,
  outfit: { photos, color },
  place,
  order,
  isAway,
}: {
  pieceId: string;
  outfit: Outfit;
  /** Null once it is on its way out. */
  place: Place | null;
  order: number;
  isAway: boolean;
}) {
  const [isLoaded, setLoaded] = useState(false);
  const [isMissing, setMissing] = useState(false);
  const [lastPlace, setLastPlace] = useState(place ?? PLACES[0]![0]!);
  if (place && place !== lastPlace) setLastPlace(place);

  const isLying = place !== null && (isLoaded || isMissing);
  const { left, top, turn, scale } = place ?? lastPlace;
  const { width, height } = OUTFIT_PICTURE_PIXELS.box;
  const picture = {
    style: {
      transform: isLying ? 'none' : 'translateY(-14%) scale(1.05)',
    },
    className: cn(
      'ease-brand block h-auto w-full max-w-none transition-[transform,opacity] motion-reduce:transition-opacity',
      isLying ? 'opacity-100 duration-500' : 'opacity-0 duration-200',
      // At once: the one she sees on its way has just left from here, or arrived.
      isAway && 'invisible transition-none motion-reduce:transition-none',
    ),
  };

  return (
    <span
      data-place-of={place ? pieceId : undefined}
      data-lying={isLying ? '' : undefined}
      className="ease-brand absolute left-0 top-0 transition-transform duration-500 motion-reduce:transition-none"
      style={{
        width: `${OUTFIT_WIDTH}%`,
        aspectRatio: `${width} / ${height}`,
        zIndex: Math.max(order, 0),
        transform: `translate(${(left / OUTFIT_WIDTH) * 100}%, ${(top / OUTFIT_HEIGHT) * 100}%) rotate(${turn}deg) scale(${scale})`,
      }}
    >
      {MARKS.map(({ x, y }) => (
        <i
          key={`${x} ${y}`}
          data-mark
          className="absolute"
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
        />
      ))}
      {isMissing ? (
        <OutfitShape size="box" hex={color?.hex} {...picture} />
      ) : (
        <Image
          src={outfitPictureUrl('box', photos)}
          width={width}
          height={height}
          alt=""
          unoptimized
          loading="eager"
          decoding="sync"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setMissing(true)}
          {...picture}
        />
      )}
    </span>
  );
}
