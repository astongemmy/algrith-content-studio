import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { MEDIA_DIRECTORY } from '@/lib/tiktok';

/** Public on purpose: TikTok downloads the image from here. Names are random. */
export const GET = async (_request: Request, { params }: { params: Promise<{ file: string }> }) => {
  const { file } = await params;
  if (!/^[0-9a-f-]{36}\.jpg$/.test(file)) return new Response('Not found', { status: 404 });

  try {
    const data = await readFile(path.join(MEDIA_DIRECTORY, file));
    return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/jpeg' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
};
