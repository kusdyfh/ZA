'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { cn } from '@za/shared';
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
  isRevealed,
}: {
  packed: readonly PackedPiece[];
  /** Outfits wait outside until the box is opened for the first time. */
  isRevealed: boolean;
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
      <div className="absolute inset-x-[1.4%] inset-y-[1.6%] isolate overflow-hidden">
        {shown.map((item) => {
          const index = packed.findIndex(
            (other) => keyOf(other) === keyOf(item),
          );
          return (
            <PackedOutfit
              key={keyOf(item)}
              outfit={item.outfit}
              place={places[index] ?? null}
              order={index}
              isIn={index >= 0 && isRevealed}
              isLate={item.piece.isSuggestion}
            />
          );
        })}
      </div>
      <Image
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
  const [shown, setShown] = useState(packed);
  useEffect(() => {
    setShown((before) => [
      ...packed,
      ...before.filter(
        (item) => !packed.some((other) => keyOf(other) === keyOf(item)),
      ),
    ]);
    const timer = window.setTimeout(() => setShown(packed), LIFT_MS);
    return () => window.clearTimeout(timer);
  }, [packed]);
  return shown;
}

function PackedOutfit({
  outfit: { photos, color },
  place,
  order,
  isIn,
  isLate,
}: {
  outfit: Outfit;
  /** Null once it is on its way out. */
  place: Place | null;
  order: number;
  isIn: boolean;
  /** The suggestion waits for the door to swing out of its way. */
  isLate: boolean;
}) {
  const [isLoaded, setLoaded] = useState(false);
  const [isMissing, setMissing] = useState(false);
  const [lastPlace, setLastPlace] = useState(place ?? PLACES[0]![0]!);
  if (place && place !== lastPlace) setLastPlace(place);

  const isLying = isIn && (isLoaded || isMissing);
  const at = place ?? lastPlace;
  const style: CSSProperties = {
    width: `${OUTFIT_WIDTH}%`,
    zIndex: Math.max(order, 0),
    transform: `translate(${(at.left / OUTFIT_WIDTH) * 100}%, ${(at.top / OUTFIT_HEIGHT) * 100 - (isLying ? 0 : 14)}%) rotate(${at.turn}deg) scale(${isLying ? at.scale : at.scale * 1.05})`,
    transitionDelay: isLate && isLying ? '450ms' : undefined,
  };

  const className = cn(
    'ease-brand absolute left-0 top-0 h-auto max-w-none motion-reduce:transition-opacity',
    isLying
      ? 'opacity-100 transition-[transform,opacity] duration-500'
      : 'opacity-0 transition-[transform,opacity] duration-200',
  );

  if (isMissing) {
    return (
      <OutfitShape
        size="box"
        hex={color?.hex}
        className={className}
        style={style}
      />
    );
  }
  return (
    <Image
      src={outfitPictureUrl('box', photos)}
      {...OUTFIT_PICTURE_PIXELS.box}
      alt=""
      unoptimized
      loading="eager"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => setMissing(true)}
      style={style}
      className={className}
    />
  );
}
