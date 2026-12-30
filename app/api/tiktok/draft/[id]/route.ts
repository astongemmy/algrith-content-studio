import { NextResponse, type NextRequest } from 'next/server';
import path from 'node:path';

import { getChallenges, saveTikTokDraft } from '@/lib/storage/challenges';
import { draftStatus, uploadDraft } from '@/lib/tiktok';

type Context = { params: Promise<{ id: string }> };

const fail = (error: string, status: number) =>
  NextResponse.json({ success: false, error }, { status });

const find = async (id: string) => (await getChallenges()).find((item) => item.id === id);

/** Sends an approved teaser to TikTok as a draft. */
export const POST = async (_request: NextRequest, { params }: Context) => {
  try {
    const record = await find((await params).id);

    if (!record) return fail('Challenge not found.', 404);
    if (record.status !== 'approved') return fail('Approve the challenge first.', 409);

    const { title, caption, hashtags } = record.challenge;
    const tags = hashtags.map((tag) => (tag.startsWith('#') ? tag : `#${tag}`)).join(' ');
    const png = path.join(process.cwd(), 'storage', 'generated', path.basename(record.teaserUrl));

    const publish_id = await uploadDraft(png, title, `${caption}\n\n${tags}`);

    return NextResponse.json({ success: true, record: await saveTikTokDraft(record.id, publish_id) });
  } catch (error) {
    console.error('TikTok upload failed:', error);
    return fail(error instanceof Error ? error.message : 'TikTok upload failed.', 500);
  }
};

/** Reports how far TikTok got with the draft. */
export const GET = async (_request: NextRequest, { params }: Context) => {
  try {
    const record = await find((await params).id);

    if (!record?.tiktok) return fail('No draft has been sent for this challenge.', 404);

    return NextResponse.json({ success: true, data: await draftStatus(record.tiktok.publish_id) });
  } catch (error) {
    console.error('TikTok status check failed:', error);
    return fail(error instanceof Error ? error.message : 'Status check failed.', 500);
  }
};
