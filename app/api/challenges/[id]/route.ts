
import { NextRequest, NextResponse } from 'next/server';

import {
  updateChallengeStatus,
  type ChallengeStatus,
} from '@/lib/storage/challenges';

const VALID_STATUSES: ChallengeStatus[] = [
  'pending',
  'approved',
  'rejected',
];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid challenge status.' },
        { status: 400 },
      );
    }

    const record = await updateChallengeStatus(
      id,
      body.status,
    );

    if (!record) {
      return NextResponse.json(
        { success: false, error: 'Challenge not found.' },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error) {
    console.error('Failed to update challenge:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update challenge.',
      },
      { status: 500 },
    );
  }
}
