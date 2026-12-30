import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';

const API = 'https://open.tiktokapis.com/v2';
// Matches `.env*` in .gitignore, so the tokens are never committed.
const TOKEN_FILE = path.join(process.cwd(), '.env.tiktok.json');
export const MEDIA_DIRECTORY = path.join(process.cwd(), 'storage', 'media');

type Tokens = { access_token: string; refresh_token: string; expires_at: number };

const env = (name: 'TIKTOK_CLIENT_KEY' | 'TIKTOK_CLIENT_SECRET' | 'PUBLIC_URL'): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing from .env.local`);
  return value.replace(/\/$/, '');
};

export const publicUrl = (pathname: string) => `${env('PUBLIC_URL')}${pathname}`;

export const authorizeUrl = (state: string) => {
  const query = new URLSearchParams({
    client_key: env('TIKTOK_CLIENT_KEY'),
    redirect_uri: publicUrl('/api/tiktok/callback'),
    scope: 'user.info.basic,video.upload',
    response_type: 'code',
    state,
  });
  return `https://www.tiktok.com/v2/auth/authorize/?${query}`;
};

const requestTokens = async (grant: Record<string, string>): Promise<Tokens> => {
  const response = await fetch(`${API}/oauth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: env('TIKTOK_CLIENT_KEY'),
      client_secret: env('TIKTOK_CLIENT_SECRET'),
      ...grant,
    }),
  });
  const result = await response.json();

  if (!response.ok || !result.access_token) {
    throw new Error(`TikTok login failed: ${result.error_description ?? response.status}`);
  }

  const tokens: Tokens = {
    access_token: result.access_token,
    refresh_token: result.refresh_token,
    expires_at: Date.now() + result.expires_in * 1000,
  };

  await writeFile(TOKEN_FILE, JSON.stringify(tokens), { mode: 0o600 });
  return tokens;
};

export const connect = (code: string) =>
  requestTokens({
    grant_type: 'authorization_code',
    redirect_uri: publicUrl('/api/tiktok/callback'),
    code,
  });

const accessToken = async (): Promise<string> => {
  let tokens: Tokens;

  try {
    tokens = JSON.parse(await readFile(TOKEN_FILE, 'utf8'));
  } catch {
    throw new Error('TikTok is not connected. Open /api/tiktok first.');
  }

  // Refresh five minutes early.
  if (Date.now() > tokens.expires_at - 300_000) {
    tokens = await requestTokens({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token });
  }

  return tokens.access_token;
};

const call = async (endpoint: string, body: unknown) => {
  const response = await fetch(`${API}${endpoint}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify(body),
  });
  const result = await response.json();

  if (result.error?.code !== 'ok') {
    throw new Error(`TikTok: ${result.error?.code} ${result.error?.message ?? ''}`);
  }

  return result.data;
};

/** Sends a teaser to your TikTok inbox as a photo draft. */
export const uploadDraft = async (pngPath: string, title: string, description: string): Promise<string> => {
  // TikTok takes JPEG or WebP, and downloads it from a public address.
  const filename = `${randomUUID()}.jpg`;
  await mkdir(MEDIA_DIRECTORY, { recursive: true });
  await sharp(pngPath).jpeg({ quality: 92 }).toFile(path.join(MEDIA_DIRECTORY, filename));

  const data = await call('/post/publish/content/init/', {
    post_mode: 'MEDIA_UPLOAD',
    media_type: 'PHOTO',
    post_info: { title: title.slice(0, 90), description: description.slice(0, 4000) },
    source_info: {
      source: 'PULL_FROM_URL',
      photo_cover_index: 0,
      photo_images: [publicUrl(`/api/media/${filename}`)],
    },
  });

  return data.publish_id;
};

export const draftStatus = (publish_id: string) => call('/post/publish/status/fetch/', { publish_id });
