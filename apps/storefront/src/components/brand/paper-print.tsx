import type { StaticImageData } from 'next/image';
import { preload } from 'react-dom';
import { cn } from '@za/shared';
import paperPrintFile from './paper-print.svg';

// Next types an imported SVG as `any`; it is the same object as for a photo.
const PAPER_PRINT = paperPrintFile as StaticImageData;

export interface PaperPrintProps {
  className?: string;
}

/**
 * The tissue paper that lines the shipping box, redrawn as a backdrop: the
 * same scrubs, coat, stethoscopes, first-aid case, bottles and stars. The
 * photographed paper itself lies in the 3D box (features/box).
 *
 * `paper-print.svg` is one repeat of it, in full colours. The opacity below
 * is how strongly it shows. The client chose it from three strengths: a
 * headline and a figure stand out over it with nothing behind them. The blue
 * is stronger than on the paper because it turns grey when thinned over cream.
 * The sizes keep the repeat's shape and land on whole pixels on common
 * screens, so the repeats meet without a line between them.
 *
 * Purely decorative: put it as the first child of a `relative isolate
 * overflow-hidden` section with a `bg-brand-cream` surface.
 */
export function PaperPrint({ className }: PaperPrintProps) {
  // Asked for in the page's head and ahead of the photos: at 5 kB it costs
  // them nothing, and it doesn't pop in after the page on a slow connection.
  preload(PAPER_PRINT.src, { as: 'image', fetchPriority: 'high' });

  return (
    <div
      aria-hidden="true"
      data-paper-print=""
      className={cn(
        'pointer-events-none absolute inset-0 bg-[length:480px_324px] opacity-30 sm:bg-[length:640px_432px]',
        className,
      )}
      style={{ backgroundImage: `url(${PAPER_PRINT.src})` }}
    />
  );
}
