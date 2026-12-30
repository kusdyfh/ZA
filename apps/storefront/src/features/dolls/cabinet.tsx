'use client';

import { cn, type DollSettings } from '@za/shared';
import { ShelfDoll } from './doll-picture';
import { CabinetDoors, type Doors } from './doors';
import { tagOf, toShelves, type ShownDoll } from './dolls';

/**
 * The medicine cabinet the dolls stand in, each over a tag with her name.
 * It is locked until the visitor reaches it (doors.tsx). The one she picks
 * comes out of it, in front (doll-cabinet-section.tsx), and leaves her tag
 * behind.
 */
export function Cabinet({
  dolls,
  chosenId,
  doors,
  settings,
  labelledBy,
  onChoose,
}: {
  dolls: readonly ShownDoll[];
  /** Null until she has picked one. */
  chosenId: string | null;
  doors: Doors;
  settings: DollSettings;
  labelledBy: string;
  /** `isByHand` is false for a doll picked by keyboard. */
  onChoose: (doll: ShownDoll, isByHand: boolean) => void;
}) {
  return (
    <div className="relative pt-[17%]">
      <Crown />
      <div className="relative rounded-[20px] bg-[linear-gradient(#f7bccb,#e796ae)] p-[4.4%] shadow-[0_26px_40px_rgba(112,64,96,.26),inset_0_2px_0_rgba(255,255,255,.65),inset_0_-6px_0_rgba(150,70,100,.22)] md:rounded-[30px]">
        <div className="relative">
          <div
            role="group"
            aria-labelledby={labelledBy}
            onFocus={doors.isOpen ? undefined : doors.hurry}
            className="overflow-hidden rounded-[14px] bg-[linear-gradient(#fff6ee,#fbe6e4)] shadow-[inset_0_14px_26px_rgba(120,60,85,.34),inset_12px_0_18px_rgba(120,60,85,.16),inset_-12px_0_18px_rgba(120,60,85,.16)]"
          >
            {toShelves(dolls).map((shelf, index) => (
              <ul
                key={index}
                className="relative flex justify-center px-[1%] pt-[3%] before:absolute before:inset-x-0 before:bottom-[23px] before:h-[10px] before:bg-[linear-gradient(rgba(255,255,255,.95),rgba(236,190,202,.75)_40%,rgba(205,130,152,.8))] before:shadow-[0_9px_14px_rgba(120,60,85,.22)] md:before:bottom-[32px] md:before:h-[15px]"
              >
                {shelf.map((doll) => (
                  <li
                    key={doll.id}
                    className={cn(
                      'relative',
                      shelf.length > 3 ? 'w-1/4' : 'w-1/3',
                    )}
                  >
                    <ShelfPlace
                      doll={doll}
                      tag={tagOf(doll, settings)}
                      soldOut={settings.texts.soldOut}
                      isChosen={doll.id === chosenId}
                      // An only doll stays where she is, or the cabinet would be empty.
                      isOut={
                        doll.id === chosenId && doors.isOpen && dolls.length > 1
                      }
                      onChoose={onChoose}
                    />
                  </li>
                ))}
              </ul>
            ))}
          </div>
          <CabinetDoors doors={doors} />
        </div>
      </div>
    </div>
  );
}

function ShelfPlace({
  doll,
  tag,
  soldOut,
  isChosen,
  isOut,
  onChoose,
}: {
  doll: ShownDoll;
  tag: string;
  soldOut: string;
  isChosen: boolean;
  isOut: boolean;
  onChoose: (doll: ShownDoll, isByHand: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      data-doll={doll.id}
      onClick={(event) => onChoose(doll, event.detail > 0)}
      className="focus-visible:outline-brand-plum rounded-brand-sm group block w-full select-none pb-[33px] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 md:pb-[47px]"
    >
      <span
        className={cn(
          'ease-brand block origin-bottom transition-transform duration-200 motion-reduce:transition-none',
          !isOut &&
            'group-active:scale-[.97] [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-[2.5%]',
        )}
      >
        <ShelfDoll
          photos={doll.photos}
          className={cn(
            // Her feet are on the shelf, a little in front of its back edge.
            'mx-auto h-auto w-[86%] translate-y-[5%] transition-opacity duration-200',
            isOut ? 'opacity-0' : !doll.inStock && 'opacity-50 saturate-50',
          )}
        />
      </span>
      <span className="relative block h-0">
        <span
          dir="auto"
          style={{ borderTopColor: doll.color?.hex }}
          className={cn(
            'text-brand-berry absolute left-1/2 top-2 max-w-[96%] -translate-x-1/2 truncate rounded border-t-[3px] bg-[#fffcf7] px-[7px] pb-[5px] pt-1 text-[11.5px] font-bold leading-none shadow-[0_2px_4px_rgba(112,64,96,.3)] md:top-3 md:px-[11px] md:pb-[7px] md:pt-1.5 md:text-sm md:leading-none',
          )}
        >
          {tag}
        </span>
      </span>
      {!doll.inStock && <span className="sr-only"> {soldOut}</span>}
    </button>
  );
}

/** The round top of the cabinet, with a capsule where a pharmacy has its cross. */
function Crown() {
  return (
    <span
      aria-hidden="true"
      className="absolute left-1/2 top-0 block aspect-[2/1] w-[34%] -translate-x-1/2 rounded-t-full bg-[linear-gradient(#fac9d5,#f5b7c7)] shadow-[inset_0_2px_0_rgba(255,255,255,.7)]"
    >
      <span className="absolute left-1/2 top-[14%] grid aspect-square w-[33%] -translate-x-1/2 place-items-center rounded-full bg-[#fffcfa] shadow-[0_2px_5px_rgba(112,64,96,.25)]">
        <svg viewBox="0 0 46 46" fill="none" className="w-[74%]">
          <g transform="rotate(-42 23 23)">
            <path d="M23 13.5H12.5a9.5 9.5 0 0 0 0 19H23Z" fill="#E0718F" />
            <path d="M23 13.5h10.5a9.5 9.5 0 0 1 0 19H23Z" fill="#CFE0EA" />
            <g stroke="#7B4D6D" strokeWidth="2">
              <rect x="3" y="13.5" width="40" height="19" rx="9.5" />
              <path d="M23 13.5v19" />
            </g>
            <path
              d="M9.5 18.2h9M27 18.2h7"
              stroke="#fff"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity=".85"
            />
          </g>
        </svg>
      </span>
    </span>
  );
}
