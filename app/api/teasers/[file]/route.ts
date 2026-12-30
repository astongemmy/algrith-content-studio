import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const GET = async (_request: Request, { params }: { params: Promise<{ file: string }> }) => {
  const { file } = await params;
  if (!/^[0-9a-f-]{36}\.png$/.test(file)) return new Response('Not found', { status: 404 });
  
  try {
    const data = await readFile(path.join(process.cwd(), 'storage', 'generated', file));
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': 'image/png'
      }
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}