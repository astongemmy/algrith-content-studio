import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

import type { Challenge } from '@/lib/ai/challenge';

export type ChallengeStatus = 'pending' | 'approved' | 'rejected' | 'deleted';

export interface ChallengeRecord {
  id: string;
  challenge: Challenge;
  teaserUrl: string;
  status: ChallengeStatus;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIRECTORY = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIRECTORY, 'challenges.json');

// Kept on globalThis so every route shares one queue, even if Next.js
// loads this module more than once.
const globalStore = globalThis as typeof globalThis & {
  __challengeQueue?: Promise<unknown>;
};

/** Runs read-modify-write tasks one at a time, in the order requested. */
function withLock<T>(task: () => Promise<T>): Promise<T> {
  const result = (globalStore.__challengeQueue ?? Promise.resolve()).then(task);

  // A failed task must not block the ones queued after it.
  globalStore.__challengeQueue = result.catch(() => {});

  return result;
}

async function readChallenges(): Promise<ChallengeRecord[]> {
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
}

async function writeChallenges(records: ChallengeRecord[]): Promise<void> {
  await mkdir(DATA_DIRECTORY, { recursive: true });

  const temporaryFile = `${DATA_FILE}.${randomUUID()}.tmp`;

  await writeFile(temporaryFile, JSON.stringify(records, null, 2), 'utf8');
  await rename(temporaryFile, DATA_FILE);
}

export async function getChallenges(): Promise<ChallengeRecord[]> {
  const records = await readChallenges();

  return records.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function saveChallenge(
  challenge: Challenge,
  teaserUrl: string,
): Promise<ChallengeRecord> {
  return withLock(async () => {
    const records = await readChallenges();
    const now = new Date().toISOString();

    const record: ChallengeRecord = {
      id: randomUUID(),
      challenge,
      teaserUrl,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    records.push(record);
    await writeChallenges(records);

    return record;
  });
}

export function updateChallengeStatus(
  id: string,
  status: ChallengeStatus,
): Promise<ChallengeRecord | null> {
  return withLock(async () => {
    const records = await readChallenges();
    const record = records.find((item) => item.id === id);

    if (!record) {
      return null;
    }

    record.status = status;
    record.updatedAt = new Date().toISOString();

    await writeChallenges(records);

    return record;
  });
}