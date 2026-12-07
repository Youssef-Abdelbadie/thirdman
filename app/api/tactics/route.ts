import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { connectToDatabase, isMongoConfigured, MongoConfigError } from '@/lib/mongodb';
import { TacticModel } from '@/models/Tactic';
import type { TacticDocument } from '@/types/tactics';

function generateShortId(length = 8): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(length);
  let id = '';
  for (let i = 0; i < length; i++) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return id;
}

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        tactics: [],
        message: 'MONGODB_URI is not configured in .env.local.',
      },
      { status: 200 }
    );
  }

  try {
    await connectToDatabase();
    const docs = await TacticModel.find({ isCurated: false })
      .sort({ createdAt: -1 })
      .limit(12)
      .select('slug title defaultCamera createdAt')
      .lean();

    return NextResponse.json({ configured: true, tactics: docs }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/tactics] Error:', error);
    return NextResponse.json(
      { configured: true, tactics: [], error: 'Failed to connect to MongoDB.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<TacticDocument>;

    if (!body || typeof body.title !== 'string' || !body.title.trim()) {
      return NextResponse.json(
        { error: 'Tactic title is required.' },
        { status: 400 }
      );
    }

    if (
      !body.phases ||
      !Array.isArray(body.phases.inPossession) ||
      body.phases.inPossession.length === 0
    ) {
      return NextResponse.json(
        { error: 'At least one In-Possession frame is required.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    let slug = generateShortId(8);
    // Guard against rare collision
    const existing = await TacticModel.exists({ slug });
    if (existing) {
      slug = generateShortId(10);
    }

    const outOfPossession =
      Array.isArray(body.phases.outOfPossession) && body.phases.outOfPossession.length > 0
        ? body.phases.outOfPossession
        : body.phases.inPossession;

    const created = await TacticModel.create({
      slug,
      title: body.title.trim().slice(0, 140),
      isCurated: false,
      manager: body.manager,
      defaultCamera: body.defaultCamera ?? '2d',
      defaultOverlays: Array.isArray(body.defaultOverlays) ? body.defaultOverlays : [],
      phases: {
        inPossession: body.phases.inPossession,
        outOfPossession,
      },
    });

    return NextResponse.json(
      {
        id: created.slug,
        slug: created.slug,
        tactic: {
          slug: created.slug,
          title: created.title,
          isCurated: created.isCurated,
          manager: created.manager,
          defaultCamera: created.defaultCamera,
          defaultOverlays: created.defaultOverlays,
          phases: created.phases,
          createdAt: created.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MongoConfigError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 }
      );
    }
    console.error('[POST /api/tactics] Error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Unable to save tactic: ${error.message}`
            : 'Unable to save tactic to database.',
      },
      { status: 500 }
    );
  }
}
