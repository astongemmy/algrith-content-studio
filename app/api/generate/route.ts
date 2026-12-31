import { NextResponse } from 'next/server';

import { createTeaser } from '@/lib/teaser';

export const POST = async () => {
  try {
    return NextResponse.json({
      record: await createTeaser(),
      success: true
    });
  } catch (error) {
    console.error('Challenge generation failed:', error);

    return NextResponse.json({
      error: 'Failed to generate challenge.',
      success: false
    }, { status: 500 });
  }
};
