import { notFound } from 'next/navigation';
import {
  TACTIC_CATEGORIES,
  getCategoryMeta,
  getTacticsByCategory,
} from '@/data/curated';
import { CategoryLibraryClient } from '@/components/library/CategoryLibraryClient';

export function generateStaticParams() {
  return TACTIC_CATEGORIES.map((cat) => ({ category: cat.id }));
}

export default async function CategoryLibraryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const categoryMeta = getCategoryMeta(category);

  if (!categoryMeta) {
    notFound();
  }

  const concepts = getTacticsByCategory(categoryMeta.id);

  return (
    <CategoryLibraryClient categoryMeta={categoryMeta} concepts={concepts} />
  );
}
