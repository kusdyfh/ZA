import { Truck, RotateCcw, ShieldCheck, Heart } from 'lucide-react';
import { DEFAULT_HOMEPAGE_TEXTS, type HomepageTexts } from '@za/shared';

/** Each badge's icon, and which homepage texts are its words. */
const BADGES = [
  { icon: Truck, label: 'trust.1.title', description: 'trust.1.text' },
  { icon: RotateCcw, label: 'trust.2.title', description: 'trust.2.text' },
  { icon: ShieldCheck, label: 'trust.3.title', description: 'trust.3.text' },
  { icon: Heart, label: 'trust.4.title', description: 'trust.4.text' },
] as const;

export function TrustBadges({
  texts = DEFAULT_HOMEPAGE_TEXTS,
}: {
  /** The homepage texts; the badges read its `trust.*` fields. */
  texts?: Readonly<HomepageTexts>;
}) {
  return (
    <section className="border-t border-neutral-200 dark:border-neutral-800">
      <div className="mx-auto grid max-w-4xl grid-cols-2 gap-6 px-4 py-12 sm:px-6 md:grid-cols-4">
        {BADGES.map((badge) => (
          <div
            key={badge.label}
            className="flex flex-col items-center gap-2 text-center"
          >
            <badge.icon
              className="h-6 w-6 text-pink-600 dark:text-pink-300"
              aria-hidden="true"
            />
            <p
              dir="auto"
              className="text-sm font-medium text-neutral-900 dark:text-neutral-100"
            >
              {texts[badge.label]}
            </p>
            <p
              dir="auto"
              className="text-xs text-neutral-500 dark:text-neutral-400"
            >
              {texts[badge.description]}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
