import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';

import { authorizeUrl } from '@/lib/tiktok';

/** Starts the one-time TikTok login. Open it on your PUBLIC_URL address. */
export const GET = async () => {
  const state = randomUUID();
  const response = NextResponse.redirect(authorizeUrl(state));

  response.cookies.set('tiktok_state', state, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 600,
  });

  return response;
};
