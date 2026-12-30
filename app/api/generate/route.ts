
import { NextResponse } from 'next/server';
import { mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import { generateTeaserImage } from '@/lib/generators/teaser-template';
import { saveChallenge } from '@/lib/storage/challenges';
import { generateChallenge } from '@/lib/ai/challenge';

export const POST = async () => {
  try {
    const challenge = await generateChallenge();
    
    const outputDirectory = path.join(
      process.cwd(),
      'storage',
      'generated',
    );

    await mkdir(outputDirectory, { recursive: true });

    const filename = `${randomUUID()}.png`;
    const outputPath = path.join(outputDirectory, filename);
    const teaserUrl = `/api/teasers/${filename}`;

    await generateTeaserImage(challenge, outputPath);
    const record = await saveChallenge(challenge, teaserUrl);

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error) {
    console.error('Challenge generation failed:', error);

    return NextResponse.json({
      error: 'Failed to generate challenge.',
      success: false
    }, { status: 500 });
  }
};