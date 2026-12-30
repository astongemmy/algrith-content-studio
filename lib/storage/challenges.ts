import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import type { Challenge } from '@/lib/ai/challenge';

export type ChallengeStatus = 'pending' | 'approved' | 'rejected' | 'deleted';

export interface ChallengeRecord {
  status: ChallengeStatus;
  challenge: Challenge;
  teaserUrl: string;
  createdAt: string;
  updatedAt: string;
  id: string;
  tiktok?: {
    publish_id: string;
    sent_at: string;
  };
}

const DATA_DIRECTORY = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIRECTORY, 'challenges.json');

// Kept on globalThis so every route shares one queue, even if Next.js
// loads this module more than once.
const globalStore = globalThis as typeof globalThis & {
  __challengeQueue?: Promise<unknown>;
};

export const updateChallengeStatus = (id: string, status: ChallengeStatus): Promise<ChallengeRecord | null> => {
  return withLock(async () => {
    const records = await readChallenges();
    const record = records.find((item) => item.id === id);

    if (!record) return null;
    record.status = status;
    record.updatedAt = new Date().toISOString();

    await writeChallenges(records);

    return record;
  });
};

export const saveTikTokDraft = (id: string, publish_id: string): Promise<ChallengeRecord | null> => {
  return withLock(async () => {
    const records = await readChallenges();
    const record = records.find((item) => item.id === id);

    if (!record) return null;
    record.tiktok = { publish_id, sent_at: new Date().toISOString() };

    await writeChallenges(records);

    return record;
  });
};

export const saveChallenge = (challenge: Challenge, teaserUrl: string): Promise<ChallengeRecord> => {
  return withLock(async () => {
    const records = await readChallenges();
    const now = new Date().toISOString();

    const record: ChallengeRecord = {
      id: randomUUID(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      challenge,
      teaserUrl
    };

    records.push(record);
    await writeChallenges(records);

    return record;
  });
};

const writeChallenges = async (records: ChallengeRecord[]): Promise<void> => {
  await mkdir(DATA_DIRECTORY, { recursive: true });

  const temporaryFile = `${DATA_FILE}.${randomUUID()}.tmp`;

  await writeFile(temporaryFile, JSON.stringify(records, null, 2), 'utf8');
  await rename(temporaryFile, DATA_FILE);
};

export const getChallenges = async (): Promise<ChallengeRecord[]> => {
  const records = await readChallenges();

  return records.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
};

const readChallenges = async (): Promise<ChallengeRecord[]> => {
  await mkdir(DATA_DIRECTORY, { recursive: true });

  try {
    const content = await readFile(DATA_FILE, 'utf8');
    return JSON.parse(content) as ChallengeRecord[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }

    throw error;
  }
};

/** Runs read-modify-write tasks one at a time, in the order requested. */
const withLock = <T>(task: () => Promise<T>): Promise<T> => {
  const result = (globalStore.__challengeQueue ?? Promise.resolve()).then(task);

  // A failed task must not block the ones queued after it.
  globalStore.__challengeQueue = result.catch(() => {});

  return result;
};