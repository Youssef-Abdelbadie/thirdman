import { notFound } from 'next/navigation';
import { CURATED_TACTICS, getCuratedMetaBySlug } from '@/data/curated';
import { BreakdownViewer } from '@/components/breakdown/BreakdownViewer';

export function generateStaticParams() {
  return CURATED_TACTICS.map((item) => ({ slug: item.slug }));
}

export default async function TacticBreakdownPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = getCuratedMetaBySlug(slug);

  if (!meta) {
    notFound();
  }

  return <BreakdownViewer meta={meta} />;
}
