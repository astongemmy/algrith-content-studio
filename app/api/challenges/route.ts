
import { NextResponse } from 'next/server';
import { getChallenges } from '@/lib/storage/challenges';

export async function GET() {
  try {
    const challenges = await getChallenges();

    return NextResponse.json({
      success: true,
      challenges,
    });
  } catch (error) {
    console.error('Failed to retrieve challenges:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to retrieve challenges.',
      },
      { status: 500 },
    );
  }
}
