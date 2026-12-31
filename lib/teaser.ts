import { mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import { saveChallenge, type ChallengeRecord } from '@/lib/storage/challenges';
import { generateTeaserImage } from '@/lib/generators/teaser-template';
import { generateChallenge } from '@/lib/ai/challenge';

// One generation at a time, shared by the button and the scheduler.
const store = globalThis as typeof globalThis & { __teaserQueue?: Promise<unknown> };

export const createTeaser = (): Promise<ChallengeRecord> => {
  const result = (store.__teaserQueue ?? Promise.resolve()).then(build);
  store.__teaserQueue = result.catch(() => {});
  return result;
};


const build = async (): Promise<ChallengeRecord> => {
  const challenge = await generateChallenge();
  const directory = path.join(process.cwd(), 'storage', 'generated');
  const filename = `${randomUUID()}.png`;

  await mkdir(directory, { recursive: true });
  await generateTeaserImage(challenge, path.join(directory, filename));

  return saveChallenge(challenge, `/api/teasers/${filename}`);
};