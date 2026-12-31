import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { getChallenges, saveTikTokDraft } from '@/lib/storage/challenges';
import { draftStatus, uploadTeaser } from '@/lib/tiktok';
import { createTeaser } from '@/lib/teaser';

type State = {
  last_sent_day: string;
  last_slot: number;
};

// Lagos has no daylight saving, so it is always UTC+1.
const STATE_FILE = path.join(process.cwd(), 'storage', 'schedule.json');
const RETRY_GENERATE = 30 * 60 * 1000;
const RETRY_SEND = 15 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const OFFSET = 60 * 60 * 1000;

const minutes = (value: string | undefined, fallback: string): number => {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value ?? '');
  const [, hour, minute] = match ?? /^(\d+):(\d+)$/.exec(fallback)!;
  return Number(hour) * 60 + Number(minute);
};

/** The calendar day in Lagos, as YYYY-MM-DD. */
export const lagosDay = (time: number) => new Date(time + OFFSET).toISOString().slice(0, 10);

/** Sends the oldest approved, unsent teaser if a send is due. */
export const sendDueDraft = async (now = Date.now(), wait = 10_000): Promise<string> => {
  const slot = dueSlot(now);
  const state = await readState();

  // First run: start from the next slot instead of sending immediately.
  if (!state) {
    await writeState({ last_slot: slot, last_sent_day: '' });
    return 'started';
  }

  // At most one scheduled draft a day, however many slots were missed.
  if (state.last_slot >= slot || state.last_sent_day === lagosDay(now)) return 'not due';

  const next = (await getChallenges())
  .filter((item) => item.status === 'approved' && !item.tiktok)
  .at(-1); // getChallenges() lists the newest first

  if (!next) return 'nothing approved';

  const publish_id = await uploadTeaser(next);
  await confirmDelivery(publish_id, wait);
  await saveTikTokDraft(next.id, publish_id);
  await writeState({ last_slot: slot, last_sent_day: lagosDay(now) });

  return next.id;
};

/** TikTok downloads the image after accepting the request, so check that it did. */
const confirmDelivery = async (publish_id: string, wait: number) => {
  for (let attempt = 0; attempt < 12; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, wait));
    const { status, fail_reason } = await draftStatus(publish_id);

    if (status === 'FAILED') throw new Error(`TikTok could not take the draft: ${fail_reason}`);
    if (status === 'SEND_TO_USER_INBOX' || status === 'PUBLISH_COMPLETE') return;
  }
  // Still processing after two minutes: treat it as sent, to avoid a duplicate.
};

const readState = async (): Promise<State | null> => {
  try {
    return JSON.parse(await readFile(STATE_FILE, 'utf8'));
  } catch {
    return null;
  }
};

/** The most recent scheduled send time that has already arrived. */
export const dueSlot = (now: number): number => {
  const slotFor = (time: number) => {
    const local = new Date(time + OFFSET);
    const weekend = local.getUTCDay() === 0 || local.getUTCDay() === 6;
    const at = weekend
      ? minutes(process.env.DRAFT_TIME_WEEKEND, '11:45')
      : minutes(process.env.DRAFT_TIME_WEEKDAY, '18:45');
    const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());

    return midnight + at * 60_000 - OFFSET;
  };

  const today = slotFor(now);
  return today <= now ? today : slotFor(now - DAY);
};

const writeState = async (state: State) => {
  await mkdir(path.dirname(STATE_FILE), { recursive: true });
  await writeFile(STATE_FILE, JSON.stringify(state));
};

export const startScheduler = () => {
  let sending = false;
  let generating = false;
  let sendAfter = 0;
  let generateAfter = 0;

  const send = async () => {
    if (sending || Date.now() < sendAfter) return;
    sending = true;

    try {
      const result = await sendDueDraft();
      if (result !== 'not due' && result !== 'nothing approved') console.log(`Scheduler: ${result}`);
    } catch (error) {
      console.error('Scheduler: send failed, retrying in 15 minutes.', error);
      sendAfter = Date.now() + RETRY_SEND;
    } finally {
      sending = false;
    }
  };

  // Adds one teaser per tick until enough are waiting for review.
  const topUp = async () => {
    if (generating || Date.now() < generateAfter) return;
    generating = true;

    try {
      const pending = (await getChallenges()).filter((item) => item.status === 'pending').length;
      if (pending < pendingTarget()) await createTeaser();
    } catch (error) {
      console.error('Scheduler: generation failed, retrying in 30 minutes.', error);
      generateAfter = Date.now() + RETRY_GENERATE;
    } finally {
      generating = false;
    }
  };

  const tick = () => {
    void send();
    void topUp();
  };

  setInterval(tick, 60_000);
  tick();
};

const pendingTarget = () => {
  const value = Number(process.env.PENDING_TARGET ?? 7);
  return Number.isInteger(value) && value >= 0 ? value : 7;
};