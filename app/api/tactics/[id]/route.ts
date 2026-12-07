import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase, MongoConfigError } from '@/lib/mongodb';
import { TacticModel } from '@/models/Tactic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || id.trim().length === 0) {
      return NextResponse.json({ error: 'Invalid tactic ID.' }, { status: 400 });
    }

    await connectToDatabase();

    const doc = await TacticModel.findOne({ slug: id.trim() }).lean();

    if (!doc) {
      return NextResponse.json({ error: 'Tactic not found.' }, { status: 404 });
    }

    return NextResponse.json(
      {
        tactic: {
          slug: doc.slug,
          title: doc.title,
          isCurated: doc.isCurated,
          manager: doc.manager,
          defaultCamera: doc.defaultCamera,
          defaultOverlays: doc.defaultOverlays,
          phases: doc.phases,
          createdAt: doc.createdAt,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 }
      );
    }
    console.error('[GET /api/tactics/[id]] Error:', error);
    return NextResponse.json(
      { error: 'Failed to load tactic from database.' },
      { status: 500 }
    );
  }
}
