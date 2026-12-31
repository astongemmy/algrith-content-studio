import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';

import type { ChallengeRecord } from '@/lib/storage/challenges';

type Tokens = {
  refresh_token: string;
  access_token: string;
  expires_at: number;
};

export const MEDIA_DIRECTORY = path.join(process.cwd(), 'storage', 'media');
// Matches `.env*` in .gitignore, so the tokens are never committed.
const TOKEN_FILE = path.join(process.cwd(), '.env.tiktok.json');
const API = 'https://open.tiktokapis.com/v2';

/** Sends a teaser to your TikTok inbox as a photo draft. */
export const uploadDraft = async (pngPath: string, title: string, description: string): Promise<string> => {
  // TikTok takes JPEG or WebP, and downloads it from a public address.
  const filename = `${randomUUID()}.jpg`;
  await mkdir(MEDIA_DIRECTORY, { recursive: true });
  await sharp(pngPath).jpeg({
    quality: 92
  }).toFile(path.join(MEDIA_DIRECTORY, filename));

  const data = await call('/post/publish/content/init/', {
    post_mode: 'MEDIA_UPLOAD',
    media_type: 'PHOTO',
    source_info: {
      photo_images: [publicUrl(`/api/media/${filename}`)],
      source: 'PULL_FROM_URL',
      photo_cover_index: 0
    },
    post_info: {
      description: description.slice(0, 4000),
      title: title.slice(0, 90)
    }
  });

  return data.publish_id;
};

export const draftStatus = (publish_id: string) => call('/post/publish/status/fetch/', { publish_id });

const env = (name: 'TIKTOK_CLIENT_KEY' | 'TIKTOK_CLIENT_SECRET' | 'PUBLIC_URL'): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing from .env.local`);
  return value.replace(/\/$/, '');
};

const requestTokens = async (grant: Record<string, string>): Promise<Tokens> => {
  const response = await fetch(`${API}/oauth/token/`, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    method: 'POST',
    body: new URLSearchParams({
      client_secret: env('TIKTOK_CLIENT_SECRET'),
      client_key: env('TIKTOK_CLIENT_KEY'),
      ...grant,
    }),
  });

  const result = await response.json();

  if (!response.ok || !result.access_token) {
    throw new Error(`TikTok login failed: ${result.error_description ?? response.status}`);
  }

  const tokens: Tokens = {
    expires_at: Date.now() + result.expires_in * 1000,
    refresh_token: result.refresh_token,
    access_token: result.access_token
  };

  await writeFile(TOKEN_FILE, JSON.stringify(tokens), {
    mode: 0o600
  });

  return tokens;
};

export const publicUrl = (pathname: string) => `${env('PUBLIC_URL')}${pathname}`;

export const uploadTeaser = (record: ChallengeRecord) => {
  const { title, caption, hashtags } = record.challenge;
  const tags = hashtags.map((tag) => (tag.startsWith('#') ? tag : `#${tag}`)).join(' ');
  const png = path.join(process.cwd(), 'storage', 'generated', path.basename(record.teaserUrl));

  return uploadDraft(png, title, `${caption}\n\n${tags}`);
};

const call = async (endpoint: string, body: unknown) => {
  const response = await fetch(`${API}${endpoint}`, {
    body: JSON.stringify(body),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      Authorization: `Bearer ${await accessToken()}`
    }
  });

  const result = await response.json();

  if (result.error?.code !== 'ok') {
    throw new Error(`TikTok: ${result.error?.code} ${result.error?.message ?? ''}`);
  }

  return result.data;
};

export const connect = (code: string) => requestTokens({
  redirect_uri: publicUrl('/api/tiktok/callback'),
  grant_type: 'authorization_code',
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
    tokens = await requestTokens({
      refresh_token: tokens.refresh_token,
      grant_type: 'refresh_token'
    });
  }

  return tokens.access_token;
};

export const authorizeUrl = (state: string) => {
  const query = new URLSearchParams({
    redirect_uri: publicUrl('/api/tiktok/callback'),
    scope: 'user.info.basic,video.upload',
    client_key: env('TIKTOK_CLIENT_KEY'),
    response_type: 'code',
    state,
  });

  return `https://www.tiktok.com/v2/auth/authorize/?${query}`;
};