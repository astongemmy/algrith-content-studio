
import { NextRequest, NextResponse } from 'next/server';

import { updateChallengeStatus, type ChallengeStatus } from '@/lib/storage/challenges';

const VALID_STATUSES: ChallengeStatus[] = [
  'approved',
  'rejected',
  'pending',
  'deleted'
];

export const DELETE = async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const record = await updateChallengeStatus(id, 'deleted');
    
    if (!record) return NextResponse.json({
      error: 'Challenge not found.',
      success: false
    }, { status: 404 });

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error) {
    console.error('Failed to delete challenge:', error);

    return NextResponse.json({
      error: 'Failed to delete challenge.',
      success: false
    }, { status: 500 });
  }
};

export const PATCH = async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const body = await request.json();
    const { id } = await params;

    if (!VALID_STATUSES.includes(body.status)) return NextResponse.json({
      error: 'Invalid challenge status.',
      success: false
    }, { status: 400 });

    const record = await updateChallengeStatus(id, body.status);

    if (!record) return NextResponse.json({
      error: 'Challenge not found.',
      success: false
    }, { status: 404 });

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error) {
    console.error('Failed to update challenge:', error);

    return NextResponse.json({
      error: 'Failed to update challenge.',
      success: false
    }, { status: 500 });
  }
};
