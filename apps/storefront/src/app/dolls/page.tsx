import { notFound } from 'next/navigation';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';
import {
  dollSettingsQueryOptions,
  dollsQueryOptions,
} from '@/features/dolls/api';
import { DollCabinetPage } from '@/features/dolls/doll-cabinet-section';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'ZA dolls',
  description:
    'Small dolls in scrubs and a white coat, in the colors of our scrubs.',
  path: '/dolls',
});

/** The dolls' cabinet on a page of its own. `?doll=` names the one out in front (features/dolls/twin-offer.tsx). */
export default async function DollsPage({
  searchParams,
}: {
  searchParams: Promise<{ doll?: string | string[] }>;
}) {
  const { doll } = await searchParams;
  const dollId = typeof doll === 'string' ? doll : undefined;
  const queryClient = new QueryClient();
  const [dolls] = await Promise.all([
    queryClient.fetchQuery(dollsQueryOptions()),
    queryClient.prefetchQuery(dollSettingsQueryOptions()),
  ]);
  if (dolls.length === 0) notFound();

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="bg-brand-cream">
        <DollCabinetPage key={dollId} dollId={dollId} />
      </div>
    </HydrationBoundary>
  );
}
