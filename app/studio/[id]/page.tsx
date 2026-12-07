import { connectToDatabase, MongoConfigError } from '@/lib/mongodb';
import { TacticModel } from '@/models/Tactic';
import { TacticalStudioClient } from '@/components/studio/TacticalStudioClient';
import type { TacticDocument } from '@/types/tactics';

export const dynamic = 'force-dynamic';

export default async function SharedStudioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let loadedTactic: TacticDocument | null = null;
  let loadError: string | null = null;

  try {
    await connectToDatabase();
    const doc = await TacticModel.findOne({ slug: id }).lean();
    if (!doc) {
      loadError = `No saved tactic found for ID "${id}"`;
    } else {
      loadedTactic = JSON.parse(
        JSON.stringify({
          slug: doc.slug,
          title: doc.title,
          isCurated: doc.isCurated,
          manager: doc.manager,
          defaultCamera: doc.defaultCamera,
          defaultOverlays: doc.defaultOverlays,
          phases: doc.phases,
          createdAt: doc.createdAt,
        })
      ) as TacticDocument;
    }
  } catch (err) {
    if (err instanceof MongoConfigError) {
      loadError =
        'MongoDB is not configured yet (MONGODB_URI missing in .env.local)';
    } else {
      loadError = `Unable to fetch shared tactic "${id}" from database`;
    }
  }

  return (
    <TacticalStudioClient
      initialTactic={loadedTactic}
      loadError={loadError}
      sharedId={loadedTactic ? id : null}
    />
  );
}
