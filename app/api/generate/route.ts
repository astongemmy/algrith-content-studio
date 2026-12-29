
import { NextResponse } from 'next/server';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

import { generateChallenge } from '@/lib/ai/challenge';
import { generateTeaserImage } from '@/lib/generators/teaser-template';
import { saveChallenge } from '@/lib/storage/challenges';

export async function POST() {
  try {
    const challenge = await generateChallenge();

    const outputDirectory = path.join(
      process.cwd(),
      'public',
      'generated',
    );

    await mkdir(outputDirectory, { recursive: true });

    const filename = `${randomUUID()}.png`;
    const outputPath = path.join(outputDirectory, filename);
    const teaserUrl = `/generated/${filename}`;

    await generateTeaserImage(
      {
        title: challenge.title,
        category: challenge.category,
        code: challenge.code,
        question: challenge.question,
        hint: 'Think carefully about how JavaScript executes this code.',
      },
      outputPath,
    );

    const record = await saveChallenge(challenge, teaserUrl);

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error) {
    console.error('Challenge generation failed:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to generate challenge.',
      },
      { status: 500 },
    );
  }
}
