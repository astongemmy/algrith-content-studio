import { NextResponse } from 'next/server';

import { getChallenges } from '@/lib/storage/challenges';

export const GET = async () => {
  try {
    const challenges = await getChallenges();

    return NextResponse.json({
      success: true,
      challenges,
    });
  } catch (error) {
    console.error('Failed to retrieve challenges:', error);

    return NextResponse.json({
      error: 'Failed to retrieve challenges.',
      success: false
    }, { status: 500 });
  }
};
