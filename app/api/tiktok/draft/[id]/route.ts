import { NextResponse, type NextRequest } from 'next/server';

import { getChallenges, saveTikTokDraft } from '@/lib/storage/challenges';
import { draftStatus, uploadTeaser } from '@/lib/tiktok';

type Context = { params: Promise<{ id: string }> };

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

const find = async (id: string) => (await getChallenges()).find((item) => item.id === id);

/** Sends an approved teaser to TikTok as a draft. */
export const POST = async (_request: NextRequest, { params }: Context) => {
  try {
    const record = await find((await params).id);

    if (!record) return fail('Challenge not found.', 404);
    if (record.status !== 'approved') return fail(
      'Approve the challenge first.', 409
    );

    const publish_id = await uploadTeaser(record);

    return NextResponse.json({
      record: await saveTikTokDraft(record.id, publish_id),
      success: true
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'TikTok upload failed.';
    console.error('TikTok upload failed:', error);
    return fail(message, 500);
  }
};

/** Reports how far TikTok got with the draft. */
export const GET = async (_request: NextRequest, { params }: Context) => {
  try {
    const record = await find((await params).id);

    if (!record?.tiktok) return fail('No draft has been sent for this challenge.', 404);

    return NextResponse.json({
      data: await draftStatus(record.tiktok.publish_id),
      success: true
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Status check failed.';
    console.error('TikTok status check failed:', error);
    return fail(message, 500);
  }
};
