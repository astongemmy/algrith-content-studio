
// import { z } from 'zod';
// import { generateWithAI } from './ollama';
// import {
//   validateJavaScriptSyntax,
//   executeJavaScript,
// } from '../validation/execute-javascript';

// const challengeSchema = z.object({
//   title: z.string().min(1),
//   category: z.string().min(1),

//   difficulty: z
//     .string()
//     .transform((value) => value.toLowerCase().trim())
//     .pipe(z.enum(['intermediate', 'advanced'])),

//   code: z.string().min(1),
//   question: z.string().min(1),

//   explanation: z.string().default(
//     'Review the JavaScript execution rules to understand the result.',
//   ),

//   caption: z.string().min(1),

//   hashtags: z
//     .union([
//       z.array(z.string()),
//       z.string().transform((value) =>
//         value.split(/\s+/).filter(Boolean),
//       ),
//     ])
//     .default([]),
// });

// type GeneratedChallenge = z.infer<typeof challengeSchema>;

// export type Challenge = GeneratedChallenge & {
//   answer: string;
// };

// function normalizeOutput(value: string): string {
//   return value
//     .replace(/\r\n/g, '\n')
//     .replace(/\\\s*\n/g, '\n')
//     .split('\n')
//     .map((line) => line.trim())
//     .join('\n')
//     .trim();
// }

// export async function generateChallenge(): Promise<Challenge> {
//   let feedback = '';

//   for (let attempt = 1; attempt <= 3; attempt++) {
//     let generatedChallenge: GeneratedChallenge | null = null;

//     try {
//       console.log(`Generating challenge: attempt ${attempt}/3`);

//       const result = await generateWithAI<Record<string, unknown>>(`
//         Create one original, intermediate-to-advanced JavaScript challenge.

//         FOCUS AREAS:
//         - Closures and lexical environments
//         - Prototypes and inheritance
//         - Type coercion
//         - Execution context
//         - References and mutation
//         - Scope and variable shadowing
//         - Hoisting and temporal dead zones
//         - Function execution and recursion

//         CHALLENGE REQUIREMENTS:
//         - Choose one or two related JavaScript concepts.
//         - Avoid beginner-level trivia.
//         - Make the challenge interesting and thought-provoking.
//         - The question should ask what gets logged.
//         - Do not reveal the answer in the question.
//         - Use console.log() to demonstrate the concept.
//         - Generate a complete, independently executable script.
//         - Keep the code between 5 and 10 non-empty lines.
//         - Keep individual lines reasonably short.
//         - Avoid unnecessary comments and blank lines.

//         JAVASCRIPT RESTRICTIONS:
//         - Use synchronous JavaScript only.
//         - Do not use Promise, async, await, timers or generators.
//         - Do not use browser APIs or Node.js APIs.
//         - Do not use imports, require, eval or Function constructors.
//         - Do not use network or filesystem operations.

//         RUNTIME SAFETY:
//         - The complete script must execute without throwing errors.
//         - Never reference undeclared variables.
//         - Never access variables outside their lexical scope.
//         - Never intentionally trigger ReferenceError, TypeError
//           or other runtime exceptions.
//         - Do not reassign variables declared with const.
//         - Use let when reassignment is necessary.
//         - Ensure every function call is valid.
//         - Ensure every console.log() call executes successfully.
//         - Do not rely on external variables or runtime state.

//         IMPORTANT EXECUTION REQUIREMENTS:
//         - Every generated challenge MUST produce at least one console.log output.
//         - Do not merely define functions; execute the code paths that produce the output.
//         - If a function returns another function, invoke the returned function.
//         - If using closures, ensure the inner function is actually called.
//         - Do not leave returned functions, callbacks, or expressions unexecuted.
//         - Before returning the challenge, mentally trace execution and confirm
//           that at least one console.log statement runs.

//         OUTPUT REQUIREMENTS:
//         - Return exactly one valid JSON object.
//         - Do not include markdown code fences.
//         - Do not include reasoning, commentary or self-corrections.
//         - Keep the explanation under 100 words.
//         - Make the explanation accurately describe the JavaScript
//           behavior demonstrated by the code.
//         - Do not generate an answer field. The application
//           calculates the answer by executing the code.

//         Return this JSON structure:

//         {
//           "title": "Short, interesting challenge title",
//           "category": "JavaScript concept",
//           "difficulty": "intermediate",
//           "code": "Complete executable JavaScript code",
//           "question": "What gets logged?",
//           "explanation": "Concise explanation",
//           "caption": "Engaging TikTok caption",
//           "hashtags": ["JavaScript", "Algrith"]
//         }

//         difficulty must be exactly "intermediate" or "advanced".
//         hashtags must be an array of strings.
//         explanation must be a string.

//         ${feedback}
//       `);

//       generatedChallenge = challengeSchema.parse(result);

//       validateJavaScriptSyntax(generatedChallenge.code);

//       const actualOutput = await executeJavaScript(
//         generatedChallenge.code,
//       );

//       const answer = normalizeOutput(actualOutput);

//       if (!answer) {
//         throw new Error(
//           'Challenge produced no console output.',
//         );
//       }

//       const challenge: Challenge = {
//         ...generatedChallenge,
//         answer,
//       };

//       console.log(
//         `Challenge attempt ${attempt} passed validation.`,
//       );

//       return challenge;
//     } catch (error) {
//       const message =
//         error instanceof Error
//           ? `${error.name}: ${error.message}`
//           : String(error);

//       console.error(
//         `Challenge attempt ${attempt} failed: ${message}`,
//       );

//       if (generatedChallenge) {
//         console.error(
//           'Generated code:\n',
//           generatedChallenge.code,
//         );
//       }

//       const feedback = `
//         The previous challenge failed validation.

//         Error: ${message}

//         IMPORTANT:
//         The generated JavaScript must execute successfully and produce
//         at least one console.log output.

//         If a function returns another function, you must invoke the
//         returned function. Defining or returning a function is not
//         enough.

//         Generate a completely new challenge that satisfies these requirements.
//       `;
//     }
//   }

//   throw new Error(
//     'Unable to generate a JavaScript challenge with a verified answer after three attempts.',
//   );
// }



import { z } from 'zod';
import { generateWithAI } from './ollama';
import {
  validateJavaScriptSyntax,
  executeJavaScript,
} from '../validation/execute-javascript';

const challengeSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  headline: z.string().min(1).max(30),
  question: z.string().min(1).max(40),
  hint: z.string().min(1).max(70),

  difficulty: z
    .string()
    .transform((value) => value.toLowerCase().trim())
    .pipe(z.enum(['intermediate', 'advanced'])),

  code: z.string().min(1),

  explanation: z.string().default(
    'Review the JavaScript execution rules to understand the result.',
  ),

  caption: z.string().min(1),

  hashtags: z
    .union([
      z.array(z.string()),
      z.string().transform((value) =>
        value.split(/\s+/).filter(Boolean),
      ),
    ])
    .default([]),
});

type GeneratedChallenge = z.infer<typeof challengeSchema>;

export type Challenge = GeneratedChallenge & {
  answer: string;
};

function normalizeOutput(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\\\s*\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

export async function generateChallenge(): Promise<Challenge> {
  let feedback = '';

  for (let attempt = 1; attempt <= 3; attempt++) {
    let generatedChallenge: GeneratedChallenge | null = null;

    try {
      console.log(`Generating challenge: attempt ${attempt}/3`);

      const result = await generateWithAI<Record<string, unknown>>(`
        Create one original, intermediate-to-advanced JavaScript challenge.

        FOCUS AREAS:
        - Closures and lexical environments
        - Prototypes and inheritance
        - Type coercion
        - Execution context
        - References and mutation
        - Scope and variable shadowing
        - Hoisting and temporal dead zones
        - Function execution and recursion

        CHALLENGE REQUIREMENTS:
        - Choose one or two related JavaScript concepts.
        - Avoid beginner-level trivia.
        - Make the challenge interesting and thought-provoking.
        - The question should ask what gets logged.
        - Do not reveal the answer in the question.
        - Use console.log() to demonstrate the concept.
        - Generate a complete, independently executable script.
        - Keep the code between 5 and 10 non-empty lines.
        - Keep individual lines reasonably short.
        - Avoid unnecessary comments and blank lines.

        JAVASCRIPT RESTRICTIONS:
        - Use synchronous JavaScript only.
        - Do not use Promise, async, await, timers or generators.
        - Do not use browser APIs or Node.js APIs.
        - Do not use imports, require, eval or Function constructors.
        - Do not use network or filesystem operations.

        RUNTIME SAFETY:
        - The complete script must execute without throwing errors.
        - Never reference undeclared variables.
        - Never access variables outside their lexical scope.
        - Never intentionally trigger ReferenceError, TypeError
          or other runtime exceptions.
        - Do not reassign variables declared with const.
        - Use let when reassignment is necessary.
        - Ensure every function call is valid.
        - Ensure every console.log() call executes successfully.
        - Do not rely on external variables or runtime state.

        OUTPUT REQUIREMENTS:
        - Return exactly one valid JSON object.
        - Do not include markdown code fences.
        - Do not include reasoning, commentary or self-corrections.
        - Keep the explanation under 100 words.
        - Make the explanation accurately describe the JavaScript
          behavior demonstrated by the code.
        - Do not generate an answer field. The application
          calculates the answer by executing the code.

        Return this JSON structure:

        {
          "title": "Short, interesting challenge title",
          "category": "JavaScript concept",
          "difficulty": "intermediate",
          "code": "Complete executable JavaScript code",
          "question": "What gets logged?",
          "explanation": "Concise explanation",
          "caption": "Engaging TikTok caption",
          "hashtags": ["JavaScript", "Algrith"]
          "headline": "What would be logged?",
          "hint": "Think about which scope the name comes from...",
        }
        
        headline: 2 to 5 words, 30 characters at most, ending with "?".
        question: 40 characters at most.
        hint: 70 characters at most, specific to this code, without revealing the answer.
        Keep every code line at 40 characters or fewer.
        difficulty must be exactly "intermediate" or "advanced".
        hashtags must be an array of strings.
        explanation must be a string.

        ${feedback}
      `);

      generatedChallenge = challengeSchema.parse(result);

      validateJavaScriptSyntax(generatedChallenge.code);

      const actualOutput = await executeJavaScript(
        generatedChallenge.code,
      );

      const answer = normalizeOutput(actualOutput);

      if (!answer) {
        throw new Error(
          'Challenge produced no console output.',
        );
      }

      const challenge: Challenge = {
        ...generatedChallenge,
        answer,
      };

      console.log(
        `Challenge attempt ${attempt} passed validation.`,
      );

      return challenge;
    } catch (error) {
      const message =
        error instanceof Error
          ? `${error.name}: ${error.message}`
          : String(error);

      console.error(
        `Challenge attempt ${attempt} failed: ${message}`,
      );

      if (generatedChallenge) {
        console.error(
          'Generated code:\n',
          generatedChallenge.code,
        );
      }

      feedback = `
        Your previous challenge failed validation.

        Error:
        ${message}

        Previous code:
        ${generatedChallenge?.code ?? 'No valid challenge generated'}

        Generate a completely different JavaScript challenge.

        Ensure:
        - The code is syntactically valid.
        - The complete script executes without errors.
        - All variables are accessed within their scope.
        - No undeclared variables are referenced.
        - No const variables are reassigned.
        - At least one console.log() statement executes.
        - The code demonstrates an interesting JavaScript concept.
        - The code follows all previous requirements.

        Return only the final JSON object.
      `;
    }
  }

  throw new Error(
    'Unable to generate a JavaScript challenge with a verified answer after three attempts.',
  );
}
