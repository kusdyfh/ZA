import { DEFAULT_HOMEPAGE_TEXTS } from '@za/shared';
import { homepageTextsQueryOptions } from '@/features/cms/homepage-texts';
import { CollaborateSection } from '@/features/collaborations/collaborate-section';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Collaborate with us',
  description:
    "For public figures, influencers and creators: leave your email and your account, and we'll contact you about advertising with ZA Store.",
  path: '/collaborate',
});

/** The homepage's invitation on a page of its own: a link to send to someone the store wants to invite. */
export default async function CollaboratePage() {
  const texts = await homepageTextsQueryOptions()
    .queryFn()
    .catch(() => DEFAULT_HOMEPAGE_TEXTS);

  return (
    <div className="bg-brand-cream px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-6xl">
        <CollaborateSection texts={texts} headingAs="h1" />
      </div>
    </div>
  );
}
