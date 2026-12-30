import { generateTeaserImage } from '../lib/generators/teaser-template';

const main = async () => {
  const outputPath = 'public/generated/test-teaser.png';
  
  await generateTeaserImage({
    hint: 'Think about what happens when the array is empty...',
    question: 'What would be logged?',
    headline: 'What would be logged?',
    code: `const array = [];
      array.map(({ id }) =>
        console.log(\`This is the value of id: \${id}\`)
      );`
    },
    outputPath
  );

  console.log(`Teaser generated: ${outputPath}`);
};

main().catch(console.error);