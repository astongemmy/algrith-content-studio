import { NextResponse, type NextRequest } from 'next/server';

import { connect, publicUrl } from '@/lib/tiktok';

export const GET = async (request: NextRequest) => {
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');

  if (!code || !state || state !== request.cookies.get('tiktok_state')?.value) {
    return new Response('TikTok login was cancelled or expired. Try again.', { status: 400 });
  }

  try {
    await connect(code);
    return NextResponse.redirect(publicUrl('/dashboard'));
  } catch (error) {
    console.error('TikTok login failed:', error);
    return new Response('TikTok login failed. Check the server log.', { status: 500 });
  }
};
