
// import sharp from 'sharp';
// import { mkdir } from 'node:fs/promises';
// import path from 'node:path';

// export type TeaserContent = {
//   title?: string;
//   category?: string;
//   code: string;
//   question?: string;
//   hint?: string;
//   outputPrompt?: string;
// };

// const WIDTH = 940;
// const HEIGHT = 1672;

// const FONTS = {
//   heading: "'Arial Rounded MT Bold', 'Nunito', Arial, sans-serif",
//   body: "'Arial Rounded MT Bold', 'Nunito', Arial, sans-serif",
//   code: "'Cascadia Code', 'JetBrains Mono', Menlo, monospace",
//   handwritten: "'Chalkboard', 'Comic Sans MS', cursive",
// };

// const CODE = {
//   x: 175,
//   y: 656,
//   width: 670,
//   height: 300,
//   maxFontSize: 34,
//   minFontSize: 18,
// };

// const escapeXml = (value: string) =>
//   value
//     .replace(/&/g, '&amp;')
//     .replace(/</g, '&lt;')
//     .replace(/>/g, '&gt;')
//     .replace(/"/g, '&quot;')
//     .replace(/'/g, '&apos;');

// function wrapLine(line: string, maxChars: number): string[] {
//   if (!line.length) return [''];

//   const result: string[] = [];
//   const indentation = line.match(/^\s*/)?.[0] ?? '';
//   let remaining = line.trimStart();
//   const continuationIndent = `${indentation}  `;

//   while (remaining.length > maxChars) {
//     const availableWidth = Math.max(
//       1,
//       maxChars - continuationIndent.length,
//     );

//     let splitAt = remaining.lastIndexOf(' ', availableWidth);

//     if (splitAt < Math.floor(availableWidth * 0.55)) {
//       splitAt = availableWidth;
//     }

//     result.push(`${indentation}${remaining.slice(0, splitAt)}`);
//     remaining = remaining.slice(splitAt).trimStart();
//   }

//   result.push(`${result.length ? continuationIndent : indentation}${remaining}`);

//   return result;
// }

// function layoutCode(source: string) {
//   const sourceLines = source.replace(/\r\n/g, '\n').split('\n');

//   const MIN_FONT_SIZE = 13;
//   const MIN_LINE_HEIGHT = 1.25;
//   const CHAR_WIDTH_RATIO = 0.61;

//   for (
//     let fontSize = CODE.maxFontSize;
//     fontSize >= MIN_FONT_SIZE;
//     fontSize--
//   ) {
//     const maxChars = Math.floor(
//       CODE.width / (fontSize * CHAR_WIDTH_RATIO),
//     );

//     const lines = sourceLines.flatMap((line) =>
//       wrapLine(line, maxChars),
//     );

//     const lineHeight = fontSize * MIN_LINE_HEIGHT;
//     const totalHeight = lines.length * lineHeight;

//     if (totalHeight <= CODE.height) {
//       return { lines, fontSize, lineHeight };
//     }
//   }

//   throw new Error(
//     `Code snippet is too long for the teaser editor (${sourceLines.length} source lines). Simplify the generated code.`,
//   );
// }

// function wrapWords(
//   text: string,
//   maxChars: number,
//   maxLines = 2,
// ): string[] {
//   const words = text.split(/\s+/).filter(Boolean);
//   const lines: string[] = [];
//   let current = '';

//   for (const word of words) {
//     if (word.length > maxChars) {
//       throw new Error(`Text contains a word that is too long: ${word}`);
//     }

//     const candidate = current ? `${current} ${word}` : word;

//     if (candidate.length > maxChars && current) {
//       lines.push(current);
//       current = word;
//     } else {
//       current = candidate;
//     }
//   }

//   if (current) lines.push(current);

//   if (lines.length > maxLines) {
//     throw new Error('Text is too long for the teaser text area.');
//   }

//   return [...lines, ...Array(maxLines - lines.length).fill('')];
// }

// function highlightLine(
//   line: string,
//   x: number,
//   y: number,
//   fontSize: number,
// ): string {
//   const pattern =
//     /(\b(?:const|let|var|return|new|function|if|else|true|false|null|undefined|class|extends|this|typeof|instanceof)\b|\bconsole\b|\b(?:log|map|filter|reduce|forEach|push|keys|values|entries|toUpperCase|toLowerCase)\b|`[^`]*`|'[^']*'|"[^"]*"|\b\d+(?:\.\d+)?\b|=>|===|!==|==|!=|[{}()[\].,;:+*/=<>])/g;

//   let cursor = 0;
//   let output = '';

//   for (const match of line.matchAll(pattern)) {
//     const token = match[0];
//     const index = match.index ?? 0;

//     if (index > cursor) {
//       output += `<tspan fill="#f0f2ff">${escapeXml(
//         line.slice(cursor, index),
//       )}</tspan>`;
//     }

//     let color = '#f0f2ff';

//     if (
//       /^(const|let|var|return|new|function|if|else|class|extends|this|typeof|instanceof)$/.test(
//         token,
//       )
//     ) {
//       color = '#d43aff';
//     } else if (
//       token === 'console' ||
//       /^(log|keys|values|entries|toUpperCase|toLowerCase)$/.test(token)
//     ) {
//       color = '#38d8ed';
//     } else if (/^(map|filter|reduce|forEach|push)$/.test(token)) {
//       color = '#38aaff';
//     } else if (/^['"`]/.test(token)) {
//       color = '#ffca35';
//     } else if (/^\d/.test(token)) {
//       color = '#ffca35';
//     } else if (token === '=>') {
//       color = '#e43aff';
//     } else if (/^(===|!==|==|!=|[=<>])$/.test(token)) {
//       color = '#d43aff';
//     }

//     output += `<tspan fill="${color}">${escapeXml(token)}</tspan>`;
//     cursor = index + token.length;
//   }

//   if (cursor < line.length) {
//     output += `<tspan fill="#f0f2ff">${escapeXml(
//       line.slice(cursor),
//     )}</tspan>`;
//   }

//   return `<text
//     x="${x}"
//     y="${y}"
//     font-family="${FONTS.code}"
//     font-size="${fontSize}"
//     font-weight="600"
//     xml:space="preserve"
//   >${output}</text>`;
// }

// function svgFor(content: TeaserContent): string {
//   const hint =
//     content.hint ?? 'Think about how the function is being passed...';

//   const question = content.question ?? 'What is this called?';

//   const hintLines = wrapWords(hint, 30);
//   const questionLines = wrapWords(question, 19);

//   const codeLayout = layoutCode(content.code);

//   const codeSvg = codeLayout.lines
//     .map((line, index) => {
//       const y = CODE.y + index * codeLayout.lineHeight;

//       return `
//         <text
//           x="102"
//           y="${y}"
//           fill="#647fc0"
//           font-family="${FONTS.code}"
//           font-size="${codeLayout.fontSize * 0.87}"
//           font-weight="600"
//         >${index + 1}</text>

//         ${highlightLine(line, CODE.x, y, codeLayout.fontSize)}
//       `;
//     })
//     .join('');

//   const hintFontSize = Math.max(
//     25,
//     Math.min(31, 31 - Math.max(0, hintLines[0].length - 25) * 0.5),
//   );

//   const questionFontSize = Math.max(
//     43,
//     Math.min(59, 59 - Math.max(0, question.length - 18) * 0.45),
//   );

//   const outputPrompt = escapeXml(
//     content.outputPrompt ?? 'DROP YOUR ANSWER IN THE COMMENTS',
//   );

//   return `<svg
//     xmlns="http://www.w3.org/2000/svg"
//     width="${WIDTH}"
//     height="${HEIGHT}"
//     viewBox="0 0 ${WIDTH} ${HEIGHT}"
//   >
//     <defs>
//       <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
//         <stop stop-color="#020b1b"/>
//         <stop offset=".55" stop-color="#030c24"/>
//         <stop offset="1" stop-color="#020a20"/>
//       </linearGradient>

//       <linearGradient id="logoGradient" x1="0" y1="0" x2="1" y2="1">
//         <stop stop-color="#00c9ff"/>
//         <stop offset=".48" stop-color="#1765ff"/>
//         <stop offset="1" stop-color="#a52bff"/>
//       </linearGradient>

//       <linearGradient id="headlineGradient" x1="0" y1="0" x2="1" y2="0">
//         <stop stop-color="#ffcf32"/>
//         <stop offset=".38" stop-color="#ff9a91"/>
//         <stop offset=".72" stop-color="#df36df"/>
//         <stop offset="1" stop-color="#a92bff"/>
//       </linearGradient>

//       <linearGradient id="editor" x1="0" y1="0" x2="0" y2="1">
//         <stop stop-color="#101e3a"/>
//         <stop offset="1" stop-color="#031329"/>
//       </linearGradient>

//       <linearGradient id="questionBrush" x1="0" y1="0" x2="1" y2="1">
//         <stop stop-color="#ffdf50"/>
//         <stop offset="1" stop-color="#ffc928"/>
//       </linearGradient>

//       <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
//         <feGaussianBlur stdDeviation="24"/>
//       </filter>

//       <clipPath id="codeClip">
//         <rect x="62" y="600" width="816" height="362" rx="8"/>
//       </clipPath>
//     </defs>

//     <!-- Background -->
//     <rect width="940" height="1672" fill="url(#background)"/>

//     <!-- Top-right decoration -->
//     <path
//       d="M754 -35 C785 8 835 34 897 52 C928 62 952 60 970 48 L970 -30Z"
//       fill="#3b20e8"
//     />

//     <path
//       d="M691 -20 C683 39 717 76 775 93 C831 109 875 97 919 143"
//       fill="none"
//       stroke="#7035ff"
//       stroke-width="5"
//     />

//     <!-- Bottom-left decoration -->
//     <path
//       d="M-25 1397 C55 1394 74 1448 106 1490 C146 1542 208 1555 285 1568 L337 1690 H-25Z"
//       fill="#2915dc"
//     />

//     <path
//       d="M-20 1409 C50 1403 78 1455 111 1496 C156 1550 222 1565 305 1576"
//       fill="none"
//       stroke="#7334ff"
//       stroke-width="5"
//     />

//     <path
//       d="M-30 1484 C37 1490 48 1540 84 1579 C128 1625 189 1647 255 1655"
//       fill="none"
//       stroke="#572cff"
//       stroke-width="4"
//     />

//     <!-- Top-left logo -->
//     <g>
//       <!-- Angular A mark -->
//       <path
//         d="M87 138 L115 78 Q119 70 125 78 L159 138 L137 138 L121 106 L105 138Z"
//         fill="url(#logoGradient)"
//       />

//       <!-- Right leg -->
//       <path
//         d="M121 78 L159 138 L138 138 L116 99Z"
//         fill="#087dff"
//       />

//       <!-- Crossover on the right leg -->
//       <path
//         d="M105 113 L116 101 L145 126 L159 138 L139 138Z"
//         fill="#a02cff"
//       />

//       <!-- Inner diagonal accent -->
//       <path
//         d="M116 101 L126 88 L143 120 L130 110 L118 125Z"
//         fill="#14bfff"
//       />

//       <!-- Wordmark -->
//       <text
//         x="176"
//         y="125"
//         fill="#ffffff"
//         font-family="${FONTS.heading}"
//         font-size="53"
//         font-weight="700"
//         letter-spacing="-2.5"
//       >algrith</text>
//     </g>

//     <text
//       x="86"
//       y="184"
//       fill="#879cff"
//       font-family="${FONTS.body}"
//       font-size="21"
//       font-weight="700"
//       letter-spacing="8"
//     >ALGRITH TEASER</text>

//     <path
//       d="M425 176 H499"
//       stroke="#718cff"
//       stroke-width="4"
//       stroke-linecap="round"
//     />

//     <!-- Decorative question mark -->
//     <text
//       x="714"
//       y="329"
//       fill="#7928f2"
//       font-family="${FONTS.heading}"
//       font-size="184"
//       font-weight="900"
//       stroke="#9639ff"
//       stroke-width="2"
//     >?</text>

//     <path
//       d="M684 218 l-16 -10 M830 193 l-13 16 M860 244 l-20 4 M694 267 l-18 8 M842 286 l17 12"
//       stroke="#8d36ff"
//       stroke-width="9"
//       stroke-linecap="round"
//     />

//     <!-- Headline -->
//     <text
//       x="84"
//       y="333"
//       fill="#ffffff"
//       font-family="${FONTS.heading}"
//       font-size="93"
//       font-weight="900"
//       letter-spacing="-3.5"
//     >What is this</text>

//     <text
//       x="88"
//       y="453"
//       fill="url(#headlineGradient)"
//       font-family="${FONTS.heading}"
//       font-size="119"
//       font-weight="900"
//       letter-spacing="-4"
//     >called?</text>

//     <!-- Headline underline -->
//     <path
//       d="M103 493 Q260 465 438 456"
//       fill="none"
//       stroke="#c02cff"
//       stroke-width="7"
//       stroke-linecap="round"
//     />

//     <!-- Editor shadow -->
//     <rect
//       x="57"
//       y="528"
//       width="814"
//       height="450"
//       rx="27"
//       fill="#000000"
//       opacity=".3"
//       filter="url(#glow)"
//     />

//     <!-- Code editor -->
//     <rect
//       x="60"
//       y="528"
//       width="808"
//       height="448"
//       rx="25"
//       fill="url(#editor)"
//       stroke="#154b99"
//       stroke-width="3"
//     />

//     <!-- Editor toolbar -->
//     <path
//       d="M62 554 Q62 530 86 530 H842 Q866 530 866 554 V599 H62Z"
//       fill="#142341"
//     />

//     <circle cx="105" cy="564" r="15" fill="#ff1826"/>
//     <circle cx="149" cy="564" r="15" fill="#ffbd18"/>
//     <circle cx="191" cy="564" r="15" fill="#00d95a"/>

//     <!-- Code -->
//     <g clip-path="url(#codeClip)">
//       ${codeSvg}
//     </g>

//     <!-- Yellow arrow -->
//     <path
//       d="M170 1005 C176 1021 194 1036 225 1047"
//       fill="none"
//       stroke="#ffd238"
//       stroke-width="8"
//       stroke-linecap="round"
//     />

//     <path
//       d="M205 1028 L230 1049 L199 1055"
//       fill="none"
//       stroke="#ffd238"
//       stroke-width="8"
//       stroke-linecap="round"
//       stroke-linejoin="round"
//     />

//     <!-- Question brush -->
//     <path
//       d="M239 1050
//         Q220 1030 255 1020
//         L651 1014
//         Q695 1013 710 1033
//         L725 1055
//         Q739 1073 722 1091
//         Q741 1113 724 1130
//         Q743 1150 714 1171
//         L298 1230
//         Q267 1238 254 1216
//         Q230 1209 241 1187
//         Q217 1168 239 1147
//         Q218 1125 238 1104
//         Q216 1080 239 1050Z"
//       fill="url(#questionBrush)"
//     />

//     <path
//       d="M251 1038 Q443 1015 692 1034 M268 1212 Q469 1191 694 1170"
//       fill="none"
//       stroke="#fff18b"
//       stroke-width="4"
//       opacity=".55"
//     />

//     <!-- Brush accents -->
//     <path
//       d="M767 1081 l35 -25 M776 1131 l40 9 M751 1182 l26 27 M157 1180 l34 -8 M189 1213 l-20 19"
//       stroke="#ffd238"
//       stroke-width="9"
//       stroke-linecap="round"
//     />

//     <!-- Question text -->
//     <text
//       x="470"
//       y="1105"
//       text-anchor="middle"
//       fill="#07142d"
//       font-family="${FONTS.heading}"
//       font-size="${questionFontSize}"
//       font-weight="900"
//     >${escapeXml(questionLines[0])}</text>

//     <text
//       x="470"
//       y="1174"
//       text-anchor="middle"
//       fill="#07142d"
//       font-family="${FONTS.heading}"
//       font-size="${questionFontSize}"
//       font-weight="900"
//     >${escapeXml(questionLines[1])}</text>

//     <!-- Hint container -->
//     <rect
//       x="103"
//       y="1276"
//       width="725"
//       height="142"
//       rx="72"
//       fill="#030e26"
//       stroke="#0751aa"
//       stroke-width="3"
//     />

//     <!-- Lightbulb icon -->
//     <circle
//       cx="192"
//       cy="1347"
//       r="40"
//       fill="#ffd52c"
//       opacity=".1"
//     />

//     <path
//       d="M174 1343 C174 1318 210 1316 211 1343 C211 1355 201 1362 201 1372 H184 C184 1361 174 1354 174 1343Z"
//       fill="none"
//       stroke="#ffd32b"
//       stroke-width="5"
//     />

//     <path
//       d="M184 1378 H201 M187 1386 H198 M192 1329 V1354 M181 1342 L192 1354 L203 1342"
//       fill="none"
//       stroke="#ffd32b"
//       stroke-width="4"
//       stroke-linecap="round"
//     />

//     <path
//       d="M164 1309 l-10 -12 M219 1309 l11 -12 M154 1344 h-13 M230 1344 h13"
//       fill="none"
//       stroke="#ffd32b"
//       stroke-width="4"
//       stroke-linecap="round"
//     />

//     <!-- Hint divider -->
//     <path
//       d="M266 1309 V1386"
//       stroke="#0875ff"
//       stroke-width="4"
//     />

//     <!-- Hint text -->
//     <text
//       x="303"
//       y="1338"
//       fill="#f0f1ff"
//       font-family="${FONTS.handwritten}"
//       font-size="${hintFontSize}"
//       font-style="italic"
//       font-weight="600"
//     >${escapeXml(hintLines[0])}</text>

//     <text
//       x="303"
//       y="1381"
//       fill="#f0f1ff"
//       font-family="${FONTS.handwritten}"
//       font-size="${hintFontSize}"
//       font-style="italic"
//       font-weight="600"
//     >${escapeXml(hintLines[1])}</text>

//     <!-- Thinking face illustration -->
//     <g transform="translate(765 1347)">
//       <!-- Face -->
//       <circle
//         cx="0"
//         cy="0"
//         r="27"
//         fill="#ffd34a"
//         stroke="#e9a91d"
//         stroke-width="2"
//       />

//       <!-- Left eyebrow -->
//       <path
//         d="M-15 -10 Q-9 -16 -3 -11"
//         fill="none"
//         stroke="#70451c"
//         stroke-width="3"
//         stroke-linecap="round"
//       />

//       <!-- Right eyebrow -->
//       <path
//         d="M6 -13 Q13 -17 18 -10"
//         fill="none"
//         stroke="#70451c"
//         stroke-width="3"
//         stroke-linecap="round"
//       />

//       <!-- Eyes -->
//       <circle cx="-9" cy="-3" r="3" fill="#382b24"/>
//       <circle cx="11" cy="-3" r="3" fill="#382b24"/>

//       <!-- Mouth -->
//       <path
//         d="M-5 13 Q1 8 7 13"
//         fill="none"
//         stroke="#70451c"
//         stroke-width="3"
//         stroke-linecap="round"
//       />

//       <!-- Thinking hand -->
//       <path
//         d="M-5 27 Q-8 17 1 14 L10 12 Q15 11 16 15 Q17 19 12 20 L7 22 Q12 25 10 30"
//         fill="#f4b52f"
//         stroke="#70451c"
//         stroke-width="2.5"
//         stroke-linejoin="round"
//       />

//       <!-- Finger detail -->
//       <path
//         d="M-3 23 Q0 26 3 28"
//         fill="none"
//         stroke="#70451c"
//         stroke-width="2"
//         stroke-linecap="round"
//       />
//     </g>

//     <!-- Footer -->
//     <path
//       d="M154 1487 H183 M777 1487 H806"
//       stroke="#8799ff"
//       stroke-width="3"
//       stroke-linecap="round"
//     />

//     <!-- Comment icon -->
//     <path
//       d="M235 1463 C212 1463 212 1499 235 1509 L230 1525 L249 1512 C274 1511 279 1482 261 1469 C254 1464 245 1463 235 1463Z"
//       fill="none"
//       stroke="#933bff"
//       stroke-width="5"
//       stroke-linejoin="round"
//     />

//     <circle cx="234" cy="1488" r="3.5" fill="#a35cff"/>
//     <circle cx="245" cy="1488" r="3.5" fill="#a35cff"/>
//     <circle cx="256" cy="1488" r="3.5" fill="#a35cff"/>

//     <text
//       x="282"
//       y="1498"
//       fill="#8199ff"
//       font-family="${FONTS.body}"
//       font-size="19"
//       font-weight="700"
//       letter-spacing="3.3"
//     >${outputPrompt}</text>

//   </svg>`;
// }

// export async function generateTeaserImage(
//   content: TeaserContent,
//   outputPath: string,
// ) {
//   await mkdir(path.dirname(outputPath), { recursive: true });

//   const svg = svgFor(content);

//   await sharp(Buffer.from(svg))
//     .png()
//     .toFile(outputPath);

//   return outputPath;
// }




import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

export type TeaserContent = {
  title?: string;
  category?: string;
  code: string;
  question?: string;
  hint?: string;
  outputPrompt?: string;
};

const WIDTH = 940;
const HEIGHT = 1672;

const FONTS = {
  heading: "'Arial Rounded MT Bold', 'Nunito', Arial, sans-serif",
  body: "'Arial Rounded MT Bold', 'Nunito', Arial, sans-serif",
  code: "'Cascadia Code', 'JetBrains Mono', Menlo, monospace",
  handwritten: "'Chalkboard', 'Comic Sans MS', cursive",
};

const CODE = {
  x: 175,
  y: 656,
  width: 670,
  height: 300,
  maxFontSize: 34,
  minFontSize: 18,
};

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

function wrapLine(line: string, maxChars: number): string[] {
  if (!line.length) return [''];

  const result: string[] = [];
  const indentation = line.match(/^\s*/)?.[0] ?? '';
  let remaining = line.trimStart();
  const continuationIndent = `${indentation}  `;

  while (remaining.length > maxChars) {
    const availableWidth = Math.max(
      1,
      maxChars - continuationIndent.length,
    );

    let splitAt = remaining.lastIndexOf(' ', availableWidth);

    if (splitAt < Math.floor(availableWidth * 0.55)) {
      splitAt = availableWidth;
    }

    result.push(`${indentation}${remaining.slice(0, splitAt)}`);
    remaining = remaining.slice(splitAt).trimStart();
  }

  result.push(`${result.length ? continuationIndent : indentation}${remaining}`);

  return result;
}

function layoutCode(source: string) {
  const sourceLines = source.replace(/\r\n/g, '\n').split('\n');

  for (
    let fontSize = CODE.maxFontSize;
    fontSize >= CODE.minFontSize;
    fontSize--
  ) {
    const maxChars = Math.floor(CODE.width / (fontSize * 0.61));

    const lines = sourceLines.flatMap((line) =>
      wrapLine(line, maxChars),
    );

    const lineHeight = fontSize * 1.43;
    const totalHeight = lines.length * lineHeight;

    if (totalHeight <= CODE.height) {
      return { lines, fontSize, lineHeight };
    }
  }

  throw new Error(
    'Code snippet is too long to fit inside the teaser editor. Shorten the snippet and try again.',
  );
}

function wrapWords(
  text: string,
  maxChars: number,
  maxLines = 2,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (word.length > maxChars) {
      throw new Error(`Text contains a word that is too long: ${word}`);
    }

    const candidate = current ? `${current} ${word}` : word;

    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }

  if (current) lines.push(current);

  if (lines.length > maxLines) {
    throw new Error('Text is too long for the teaser text area.');
  }

  return [...lines, ...Array(maxLines - lines.length).fill('')];
}

function highlightLine(
  line: string,
  x: number,
  y: number,
  fontSize: number,
): string {
  const pattern =
    /(\b(?:const|let|var|return|new|function|if|else|true|false|null|undefined|class|extends|this|typeof|instanceof)\b|\bconsole\b|\b(?:log|map|filter|reduce|forEach|push|keys|values|entries|toUpperCase|toLowerCase)\b|`[^`]*`|'[^']*'|"[^"]*"|\b\d+(?:\.\d+)?\b|=>|===|!==|==|!=|[{}()[\].,;:+*/=<>])/g;

  let cursor = 0;
  let output = '';

  for (const match of line.matchAll(pattern)) {
    const token = match[0];
    const index = match.index ?? 0;

    if (index > cursor) {
      output += `<tspan fill="#f0f2ff">${escapeXml(
        line.slice(cursor, index),
      )}</tspan>`;
    }

    let color = '#f0f2ff';

    if (
      /^(const|let|var|return|new|function|if|else|class|extends|this|typeof|instanceof)$/.test(
        token,
      )
    ) {
      color = '#d43aff';
    } else if (
      token === 'console' ||
      /^(log|keys|values|entries|toUpperCase|toLowerCase)$/.test(token)
    ) {
      color = '#38d8ed';
    } else if (/^(map|filter|reduce|forEach|push)$/.test(token)) {
      color = '#38aaff';
    } else if (/^['"`]/.test(token)) {
      color = '#ffca35';
    } else if (/^\d/.test(token)) {
      color = '#ffca35';
    } else if (token === '=>') {
      color = '#e43aff';
    } else if (/^(===|!==|==|!=|[=<>])$/.test(token)) {
      color = '#d43aff';
    }

    output += `<tspan fill="${color}">${escapeXml(token)}</tspan>`;
    cursor = index + token.length;
  }

  if (cursor < line.length) {
    output += `<tspan fill="#f0f2ff">${escapeXml(
      line.slice(cursor),
    )}</tspan>`;
  }

  return `<text
    x="${x}"
    y="${y}"
    font-family="${FONTS.code}"
    font-size="${fontSize}"
    font-weight="600"
    xml:space="preserve"
  >${output}</text>`;
}

function svgFor(content: TeaserContent): string {
  const hint =
    content.hint ?? 'Think about how the function is being passed...';

  const question = content.question ?? 'What is this called?';

  const hintLines = wrapWords(hint, 30);
  const questionLines = wrapWords(question, 19);

  const codeLayout = layoutCode(content.code);

  const codeSvg = codeLayout.lines
    .map((line, index) => {
      const y = CODE.y + index * codeLayout.lineHeight;

      return `
        <text
          x="102"
          y="${y}"
          fill="#647fc0"
          font-family="${FONTS.code}"
          font-size="${codeLayout.fontSize * 0.87}"
          font-weight="600"
        >${index + 1}</text>

        ${highlightLine(line, CODE.x, y, codeLayout.fontSize)}
      `;
    })
    .join('');

  const hintFontSize = Math.max(
    25,
    Math.min(31, 31 - Math.max(0, hintLines[0].length - 25) * 0.5),
  );

  const questionFontSize = Math.max(
    43,
    Math.min(59, 59 - Math.max(0, question.length - 18) * 0.45),
  );

  const outputPrompt = escapeXml(
    content.outputPrompt ?? 'DROP YOUR ANSWER IN THE COMMENTS',
  );

  return `<svg
    xmlns="http://www.w3.org/2000/svg"
    width="${WIDTH}"
    height="${HEIGHT}"
    viewBox="0 0 ${WIDTH} ${HEIGHT}"
  >
    <defs>
      <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#020b1b"/>
        <stop offset=".55" stop-color="#030c24"/>
        <stop offset="1" stop-color="#020a20"/>
      </linearGradient>

      <linearGradient id="logoGradient" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#00c9ff"/>
        <stop offset=".48" stop-color="#1765ff"/>
        <stop offset="1" stop-color="#a52bff"/>
      </linearGradient>

      <linearGradient id="headlineGradient" x1="0" y1="0" x2="1" y2="0">
        <stop stop-color="#ffcf32"/>
        <stop offset=".38" stop-color="#ff9a91"/>
        <stop offset=".72" stop-color="#df36df"/>
        <stop offset="1" stop-color="#a92bff"/>
      </linearGradient>

      <linearGradient id="editor" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#101e3a"/>
        <stop offset="1" stop-color="#031329"/>
      </linearGradient>

      <linearGradient id="questionBrush" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#ffdf50"/>
        <stop offset="1" stop-color="#ffc928"/>
      </linearGradient>

      <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="24"/>
      </filter>

      <clipPath id="codeClip">
        <rect x="62" y="600" width="816" height="362" rx="8"/>
      </clipPath>
    </defs>

    <!-- Background -->
    <rect width="940" height="1672" fill="url(#background)"/>

    <!-- Top-right decoration -->
    <path
      d="M754 -35 C785 8 835 34 897 52 C928 62 952 60 970 48 L970 -30Z"
      fill="#3b20e8"
    />

    <path
      d="M691 -20 C683 39 717 76 775 93 C831 109 875 97 919 143"
      fill="none"
      stroke="#7035ff"
      stroke-width="5"
    />

    <!-- Bottom-left decoration -->
    <path
      d="M-25 1397 C55 1394 74 1448 106 1490 C146 1542 208 1555 285 1568 L337 1690 H-25Z"
      fill="#2915dc"
    />

    <path
      d="M-20 1409 C50 1403 78 1455 111 1496 C156 1550 222 1565 305 1576"
      fill="none"
      stroke="#7334ff"
      stroke-width="5"
    />

    <path
      d="M-30 1484 C37 1490 48 1540 84 1579 C128 1625 189 1647 255 1655"
      fill="none"
      stroke="#572cff"
      stroke-width="4"
    />

    <!-- Top-left logo -->
    <g>
      <!-- Angular A mark -->
      <path
        d="M87 138 L115 78 Q119 70 125 78 L159 138 L137 138 L121 106 L105 138Z"
        fill="url(#logoGradient)"
      />

      <!-- Right leg -->
      <path
        d="M121 78 L159 138 L138 138 L116 99Z"
        fill="#087dff"
      />

      <!-- Crossover on the right leg -->
      <path
        d="M105 113 L116 101 L145 126 L159 138 L139 138Z"
        fill="#a02cff"
      />

      <!-- Inner diagonal accent -->
      <path
        d="M116 101 L126 88 L143 120 L130 110 L118 125Z"
        fill="#14bfff"
      />

      <!-- Wordmark -->
      <text
        x="176"
        y="125"
        fill="#ffffff"
        font-family="${FONTS.heading}"
        font-size="53"
        font-weight="700"
        letter-spacing="-2.5"
      >algrith</text>
    </g>

    <text
      x="86"
      y="184"
      fill="#879cff"
      font-family="${FONTS.body}"
      font-size="21"
      font-weight="700"
      letter-spacing="8"
    >ALGRITH TEASER</text>

    <path
      d="M425 176 H499"
      stroke="#718cff"
      stroke-width="4"
      stroke-linecap="round"
    />

    <!-- Decorative question mark -->
    <text
      x="714"
      y="329"
      fill="#7928f2"
      font-family="${FONTS.heading}"
      font-size="184"
      font-weight="900"
      stroke="#9639ff"
      stroke-width="2"
    >?</text>

    <path
      d="M684 218 l-16 -10 M830 193 l-13 16 M860 244 l-20 4 M694 267 l-18 8 M842 286 l17 12"
      stroke="#8d36ff"
      stroke-width="9"
      stroke-linecap="round"
    />

    <!-- Headline -->
    <text
      x="84"
      y="333"
      fill="#ffffff"
      font-family="${FONTS.heading}"
      font-size="93"
      font-weight="900"
      letter-spacing="-3.5"
    >What is this</text>

    <text
      x="88"
      y="453"
      fill="url(#headlineGradient)"
      font-family="${FONTS.heading}"
      font-size="119"
      font-weight="900"
      letter-spacing="-4"
    >called?</text>

    <!-- Headline underline -->
    <path
      d="M103 493 Q260 465 438 456"
      fill="none"
      stroke="#c02cff"
      stroke-width="7"
      stroke-linecap="round"
    />

    <!-- Editor shadow -->
    <rect
      x="57"
      y="528"
      width="814"
      height="450"
      rx="27"
      fill="#000000"
      opacity=".3"
      filter="url(#glow)"
    />

    <!-- Code editor -->
    <rect
      x="60"
      y="528"
      width="808"
      height="448"
      rx="25"
      fill="url(#editor)"
      stroke="#154b99"
      stroke-width="3"
    />

    <!-- Editor toolbar -->
    <path
      d="M62 554 Q62 530 86 530 H842 Q866 530 866 554 V599 H62Z"
      fill="#142341"
    />

    <circle cx="105" cy="564" r="15" fill="#ff1826"/>
    <circle cx="149" cy="564" r="15" fill="#ffbd18"/>
    <circle cx="191" cy="564" r="15" fill="#00d95a"/>

    <!-- Code -->
    <g clip-path="url(#codeClip)">
      ${codeSvg}
    </g>

    <!-- Yellow arrow -->
    <path
      d="M170 1005 C176 1021 194 1036 225 1047"
      fill="none"
      stroke="#ffd238"
      stroke-width="8"
      stroke-linecap="round"
    />

    <path
      d="M205 1028 L230 1049 L199 1055"
      fill="none"
      stroke="#ffd238"
      stroke-width="8"
      stroke-linecap="round"
      stroke-linejoin="round"
    />

    <!-- Question brush -->
    <path
      d="M239 1050
        Q220 1030 255 1020
        L651 1014
        Q695 1013 710 1033
        L725 1055
        Q739 1073 722 1091
        Q741 1113 724 1130
        Q743 1150 714 1171
        L298 1230
        Q267 1238 254 1216
        Q230 1209 241 1187
        Q217 1168 239 1147
        Q218 1125 238 1104
        Q216 1080 239 1050Z"
      fill="url(#questionBrush)"
    />

    <path
      d="M251 1038 Q443 1015 692 1034 M268 1212 Q469 1191 694 1170"
      fill="none"
      stroke="#fff18b"
      stroke-width="4"
      opacity=".55"
    />

    <!-- Brush accents -->
    <path
      d="M767 1081 l35 -25 M776 1131 l40 9 M751 1182 l26 27 M157 1180 l34 -8 M189 1213 l-20 19"
      stroke="#ffd238"
      stroke-width="9"
      stroke-linecap="round"
    />

    <!-- Question text -->
    <text
      x="470"
      y="1105"
      text-anchor="middle"
      fill="#07142d"
      font-family="${FONTS.heading}"
      font-size="${questionFontSize}"
      font-weight="900"
    >${escapeXml(questionLines[0])}</text>

    <text
      x="470"
      y="1174"
      text-anchor="middle"
      fill="#07142d"
      font-family="${FONTS.heading}"
      font-size="${questionFontSize}"
      font-weight="900"
    >${escapeXml(questionLines[1])}</text>

    <!-- Hint container -->
    <rect
      x="103"
      y="1276"
      width="725"
      height="142"
      rx="72"
      fill="#030e26"
      stroke="#0751aa"
      stroke-width="3"
    />

    <!-- Lightbulb icon -->
    <circle
      cx="192"
      cy="1347"
      r="40"
      fill="#ffd52c"
      opacity=".1"
    />

    <path
      d="M174 1343 C174 1318 210 1316 211 1343 C211 1355 201 1362 201 1372 H184 C184 1361 174 1354 174 1343Z"
      fill="none"
      stroke="#ffd32b"
      stroke-width="5"
    />

    <path
      d="M184 1378 H201 M187 1386 H198 M192 1329 V1354 M181 1342 L192 1354 L203 1342"
      fill="none"
      stroke="#ffd32b"
      stroke-width="4"
      stroke-linecap="round"
    />

    <path
      d="M164 1309 l-10 -12 M219 1309 l11 -12 M154 1344 h-13 M230 1344 h13"
      fill="none"
      stroke="#ffd32b"
      stroke-width="4"
      stroke-linecap="round"
    />

    <!-- Hint divider -->
    <path
      d="M266 1309 V1386"
      stroke="#0875ff"
      stroke-width="4"
    />

    <!-- Hint text -->
    <text
      x="303"
      y="1338"
      fill="#f0f1ff"
      font-family="${FONTS.handwritten}"
      font-size="${hintFontSize}"
      font-style="italic"
      font-weight="600"
    >${escapeXml(hintLines[0])}</text>

    <text
      x="303"
      y="1381"
      fill="#f0f1ff"
      font-family="${FONTS.handwritten}"
      font-size="${hintFontSize}"
      font-style="italic"
      font-weight="600"
    >${escapeXml(hintLines[1])}</text>

    <!-- Thinking face illustration -->
    <g transform="translate(765 1347)">
      <!-- Face -->
      <circle
        cx="0"
        cy="0"
        r="27"
        fill="#ffd34a"
        stroke="#e9a91d"
        stroke-width="2"
      />

      <!-- Left eyebrow -->
      <path
        d="M-15 -10 Q-9 -16 -3 -11"
        fill="none"
        stroke="#70451c"
        stroke-width="3"
        stroke-linecap="round"
      />

      <!-- Right eyebrow -->
      <path
        d="M6 -13 Q13 -17 18 -10"
        fill="none"
        stroke="#70451c"
        stroke-width="3"
        stroke-linecap="round"
      />

      <!-- Eyes -->
      <circle cx="-9" cy="-3" r="3" fill="#382b24"/>
      <circle cx="11" cy="-3" r="3" fill="#382b24"/>

      <!-- Mouth -->
      <path
        d="M-5 13 Q1 8 7 13"
        fill="none"
        stroke="#70451c"
        stroke-width="3"
        stroke-linecap="round"
      />

      <!-- Thinking hand -->
      <path
        d="M-5 27 Q-8 17 1 14 L10 12 Q15 11 16 15 Q17 19 12 20 L7 22 Q12 25 10 30"
        fill="#f4b52f"
        stroke="#70451c"
        stroke-width="2.5"
        stroke-linejoin="round"
      />

      <!-- Finger detail -->
      <path
        d="M-3 23 Q0 26 3 28"
        fill="none"
        stroke="#70451c"
        stroke-width="2"
        stroke-linecap="round"
      />
    </g>

    <!-- Footer -->
    <path
      d="M154 1487 H183 M777 1487 H806"
      stroke="#8799ff"
      stroke-width="3"
      stroke-linecap="round"
    />

    <!-- Comment icon -->
    <path
      d="M235 1463 C212 1463 212 1499 235 1509 L230 1525 L249 1512 C274 1511 279 1482 261 1469 C254 1464 245 1463 235 1463Z"
      fill="none"
      stroke="#933bff"
      stroke-width="5"
      stroke-linejoin="round"
    />

    <circle cx="234" cy="1488" r="3.5" fill="#a35cff"/>
    <circle cx="245" cy="1488" r="3.5" fill="#a35cff"/>
    <circle cx="256" cy="1488" r="3.5" fill="#a35cff"/>

    <text
      x="282"
      y="1498"
      fill="#8199ff"
      font-family="${FONTS.body}"
      font-size="19"
      font-weight="700"
      letter-spacing="3.3"
    >${outputPrompt}</text>

  </svg>`;
}

export async function generateTeaserImage(
  content: TeaserContent,
  outputPath: string,
) {
  await mkdir(path.dirname(outputPath), { recursive: true });

  const svg = svgFor(content);

  await sharp(Buffer.from(svg))
    .png()
    .toFile(outputPath);

  return outputPath;
}
