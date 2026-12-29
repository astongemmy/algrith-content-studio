import { generateTeaserImage } from '../lib/generators/teaser-template';

async function main() {
  const outputPath = 'public/generated/test-teaser.png';

  await generateTeaserImage(
    {
      title: 'What would be logged?',
      category: 'JavaScript',
      code: `const array = [];

array.map(({ id }) =>
  console.log(\`This is the value of id: \${id}\`)
);`,
      question: 'What would be logged?',
      hint: 'Think about what happens when the array is empty...',
    },
    outputPath
  );

  console.log(`Teaser generated: ${outputPath}`);
}

main().catch(console.error);