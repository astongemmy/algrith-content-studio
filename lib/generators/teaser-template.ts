import { parse, type Font } from 'opentype.js';
import { mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/** Everything that changes per teaser. All of it comes from the AI challenge. */
export type TeaserContent = {
  question: string;
  headline: string;
  code: string;
  hint: string;
};

type TextOptions = {
  letterSpacing?: number;
  anchor?: 'middle';
  attrs?: string;
};

type Segment = {
  color: string;
  text: string;
};

const TOKEN = /(\/\/.*)|(`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|(\b(?:const|let|var|return|new|function|if|else|for|while|class|extends|this|typeof|instanceof|delete|of|in)\b)|(\b(?:\d+(?:\.\d+)?|true|false|null|undefined)\b)|((?<=\.)[A-Za-z_$][\w$]*(?=\s*\())|([A-Za-z_$][\w$]*)|(=>|[=!<>+\-*/&|?]+|\.)|(\s+|.)/g;

// Static copy: the same on every teaser.
const FOOTNOTE = 'DROP YOUR ANSWER IN THE COMMENTS';
const BRAND_LABEL = 'ALGRITH TEASER';

const HEIGHT = 1672;
const WIDTH = 941;

// Fonts are read from node_modules and drawn as SVG paths, so the output
// is the same on any machine and nothing needs to be installed on the system.
const loadFont = (family: string, weight: number) => {
  const file = path.join(
    process.cwd(),
    'node_modules/@fontsource',
    family,
    'files',
    `${family}-latin-${weight}-normal.woff`,
  );

  const buffer = readFileSync(file);
  return parse(
    buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
  );
};

const COLORS: Record<string, string> = {
  comment: '#6f82b5', string: '#f7cd47', keyword: '#b23cf5', number: '#f7cd47',
  method: '#f9d34a', name: '#27c3fa', operator: '#cc3cf0', other: '#d3dbff'
};

const FONTS = {
  code: loadFont('source-code-pro', 700),
  handLight: loadFont('kalam', 400),
  heading: loadFont('figtree', 900),
  label: loadFont('figtree', 700),
  hand: loadFont('kalam', 700)
};

const CODE = {
  numberX: 111,
  maxExtra: 90,
  maxFont: 37,
  minFont: 15,
  width: 676,
  span: 190,
  y: 717,
  x: 182
};

/** The path equivalent of an SVG <text> element. */
const draw = (text: string, font: Font, size: number, x: number, y: number, options: TextOptions = {}) => {
  const { anchor, letterSpacing = 0, attrs = '' } = options;
  const start = anchor ? x - layoutText(text, font, size, 0, 0, letterSpacing).width / 2 : x;
  return `<path ${attrs} d="${layoutText(text, font, size, start, y, letterSpacing).d}"/>`;
};

/** Lays text out glyph by glyph and returns its path data and width. */
const layoutText = (text: string, font: Font, size: number, x = 0, y = 0, letterSpacing = 0) => {
  const scale = size / font.unitsPerEm;
  const glyphs = [...text].map((char) => font.charToGlyph(char));
  let cursor = x;
  let d = '';

  glyphs.forEach((glyph, i) => {
    d += glyph.getPath(cursor, y, size).toPathData(2);
    cursor += (glyph.advanceWidth ?? 0) * scale + letterSpacing;
    if (glyphs[i + 1]) cursor += font.getKerningValue(glyph, glyphs[i + 1]) * scale;
  });
  
  return { d, width: cursor - x - (text.length ? letterSpacing : 0) };
}

export const generateTeaserImage = async (content: TeaserContent, outputPath: string) => {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await sharp(Buffer.from(svgFor(content))).png().toFile(outputPath);
  return outputPath;
};

/** Letter spacing that makes a static label exactly `width` wide. */
const spacing = (text: string, font: Font, size: number, width: number) => {
  return (width - layoutText(text, font, size).width) / (text.length - 1);
};

const drawCodeLine = (line: string, x: number, y: number, size: number) => {
  let cursor = x;

  return highlight(line).map(({ text, color }) => {
    const { d, width } = layoutText(text, FONTS.code, size, cursor, y);
    cursor += width;
    return d ? `<path fill="${color}" d="${d}"/>` : '';
  }).join('');
};

/** Returns the font size (at most `size`) at which `text` fits in `maxWidth`. */
const fit = (text: string, font: Font, size: number, maxWidth: number) => {
  const { width } = layoutText(text, font, size);
  return width > maxWidth ? (size * maxWidth) / width : size;
};

/** Splits text into two lines of similar length. */
const twoLines = (text: string): [string, string] => {
  const words = text.trim().split(/\s+/);
  let best: [string, string] = [words.join(' '), ''];
  
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    if (Math.max(a.length, b.length) < Math.max(best[0].length, best[1].length)) best = [a, b];
  }

  return best;
};

const svgFor = (content: TeaserContent): string => {
  const { lines, fontSize, lineHeight, extra } = layoutCode(content.code);
  
  const code = lines.map(({ text, label }, i) => {
    const y = CODE.y + i * lineHeight;

    const guide = /^\s/.test(text) ?
      `<path d="M181 ${y - lineHeight * 0.68}v${lineHeight * 0.85}" stroke="#263c73" stroke-width="3"/>`
    :
      ''
    ;
    
    return `${guide}
    ${draw(label, FONTS.code, fontSize, CODE.numberX, y, { attrs: 'fill="#5f6fb0"' })}
    ${drawCodeLine(text, CODE.x, y, fontSize)}`;
  }).join('');

  const qWords = (content.question).trim().split(/\s+/);
  const last = qWords.pop()!;
  const [q1, q2] = qWords.length ? [qWords.join(' '), last] : [last, ''];
  const qSize = Math.min(fit(q1, FONTS.hand, 82, 405), fit(q2 || q1, FONTS.hand, 82, 405));

  const [h1, h2] = twoLines(content.hint.replace(/^hint:\s*/i, ''));
  const hSize = Math.min(fit(h1, FONTS.handLight, 36, 390), fit(h2 || h1, FONTS.handLight, 36, 390));

  const labelSpacing = spacing(BRAND_LABEL, FONTS.label, 23, 313);
  const footSpacing = spacing(FOOTNOTE, FONTS.label, 18, 472);

  const words = content.headline.trim().split(/\s+/);
  const big = words.pop()!;
  const top = words.join(' ');

  const s1 = fit(top || big, FONTS.heading, 100, 626);
  const s2 = fit(big, FONTS.heading, 138, 473);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    <defs>
      <linearGradient id="leg" gradientUnits="userSpaceOnUse" x1="110" y1="381" x2="270" y2="48">
        <stop stop-color="#a30df5"/><stop offset=".45" stop-color="#8a45ff"/><stop offset="1" stop-color="#2cc8ff"/>
      </linearGradient>
      <linearGradient id="cyan" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#00d5ff"/><stop offset="1" stop-color="#1a27d8"/></linearGradient>
      <linearGradient id="purple" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#2b1fe0"/><stop offset="1" stop-color="#b026ff"/></linearGradient>
      <linearGradient id="blue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1590ff"/><stop offset="1" stop-color="#10168f"/></linearGradient>
      <linearGradient id="head" gradientUnits="userSpaceOnUse" x1="92" y1="0" x2="565" y2="0">
        <stop stop-color="#3fd0ff"/><stop offset=".22" stop-color="#62b4ff"/><stop offset=".46" stop-color="#9b55f5"/><stop offset=".68" stop-color="#d32cf5"/><stop offset="1" stop-color="#e61ff0"/>
      </linearGradient>
      <radialGradient id="haze"><stop stop-color="#1535c8" stop-opacity=".6"/><stop offset="1" stop-color="#1535c8" stop-opacity="0"/></radialGradient>
    </defs>

    <rect width="${WIDTH}" height="${HEIGHT}" fill="#020a1a"/>
    <ellipse cx="470" cy="40" rx="420" ry="220" fill="url(#haze)" opacity=".4"/>
    <ellipse cx="0" cy="900" rx="120" ry="420" fill="url(#haze)" opacity=".5"/>
    <ellipse cx="900" cy="1672" rx="300" ry="190" fill="url(#haze)" opacity=".7"/>
    <path d="M770 0C790 30 840 50 885 55C915 60 925 85 941 105V0Z" fill="url(#purple)"/>
    <path d="M720 0C705 55 730 90 790 102C850 112 895 120 941 188" fill="none" stroke="#3b28d8" stroke-width="4"/>
    <path d="M0 1500C45 1525 55 1580 110 1615C160 1645 215 1620 245 1672H0Z" fill="url(#purple)" opacity=".85"/>
    <path d="M0 1457C70 1475 75 1555 140 1590C200 1625 265 1600 305 1672" fill="none" stroke="#3b28d8" stroke-width="4"/>

    <g transform="translate(78 70) scale(.185)">
      <path d="M304 103L346 187L281 240L261 192Z" fill="#1746fb"/>
      <path d="M55 381L228 48H277L304 103L163 381Z" fill="url(#leg)"/>
      <path d="M403 204L387 250L452 381H341L307 318L354 232Z" fill="#28a5ff"/>
      <path d="M218 298C262 275 310 250 354 232L309 326L290 335H243Z" fill="#3430f0"/>
      <g fill="none" stroke="#fff" stroke-width="43">
        <circle cx="645" cy="229" r="60.5"/><path d="M706 149V308M772 96V308"/>
        <circle cx="894" cy="229" r="60.5"/><path d="M955 149V285C955 366 875 370 836 340"/>
        <path d="M1025 308V149M1025 228C1025 185 1055 169 1095 171M1137 150V308"/>
        <path d="M1216 112V251C1216 287 1240 291 1274 286M1175 171H1272"/>
        <path d="M1315 96V308M1315 225C1315 152 1423 152 1423 225V308"/>
      </g>
      <circle cx="1137" cy="110" r="26" fill="#fff"/>
    </g>
    ${draw(BRAND_LABEL, FONTS.label, 23, 87, 192, { letterSpacing: labelSpacing, attrs: 'fill="#8f97d8"' })}
    <path d="M430 184H505" stroke="#7d86ff" stroke-width="4" stroke-linecap="round"/>

    <path d="M754 207C752 172 824 174 820 213C818 242 790 245 792 281" fill="none" stroke="#5a2bf0" stroke-width="28" stroke-linecap="round"/>
    <circle cx="792" cy="318" r="17" fill="#5a2bf0"/>
    <path d="M754 207C752 172 824 174 820 213C818 242 790 245 792 281" fill="none" stroke="#8d6bff" stroke-width="2" stroke-dasharray="14 9 4 11" transform="translate(-6 -2)" opacity=".8"/>
    <path d="M697 215l20 14M708 271l17-9M857 170l-12 17M860 228l18-3M849 271l19 12" stroke="#5b2bec" stroke-width="8" stroke-linecap="round"/>

    <g transform="translate(85 376) rotate(-2.4)">${draw(top, FONTS.heading, s1, 0, 0, { attrs: 'fill="#fff" stroke="#fff" stroke-width=".4"' })}</g>
    <g transform="translate(90 492) rotate(-2.4)">${draw(big, FONTS.heading, s2, 0, 0, { attrs: 'fill="url(#head)" stroke="url(#head)" stroke-width=".6"' })}</g>
    <path d="M100 543Q230 510 428 509Q250 522 101 547Z" fill="#cd27f5" stroke="#cd27f5" stroke-width="3" stroke-linejoin="round"/>

    <rect x="63" y="578" width="815" height="${363 + extra}" rx="26" fill="#030d20" stroke="#1d3570" stroke-width="3"/>
    <path d="M65 657V604Q65 580 89 580H852Q876 580 876 604V657Z" fill="#111d38"/>
    <circle cx="110" cy="619" r="14" fill="#ff1c25"/><circle cx="152" cy="619" r="14" fill="#ffbf10"/><circle cx="194" cy="619" r="14" fill="#14e052"/>
    ${code}

    <g transform="translate(0 ${extra})">
    <path d="M205 1088C160 1075 140 1035 169 983M135 999L171 979L181 1015" fill="none" stroke="#ffd238" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <path transform="translate(200 970) scale(.35714)" fill="#ffd04a" d="M150 232C520 112 1000 48 1390 63Q1448 70 1446 106L1402 117L1446 120Q1444 155 1396 170Q1494 180 1490 240Q1492 292 1432 311Q1462 326 1436 337L1458 345Q1452 388 1420 395L1355 408L1428 413Q1432 430 1405 436L1422 442Q1415 472 1380 478L1352 492L1386 491Q1362 506 1320 508L1356 513Q1338 536 1290 537L1205 545L1290 549C980 580 640 634 334 676L372 658Q320 672 272 671Q232 666 235 630Q228 604 266 585Q204 588 208 545Q198 524 233 499Q152 516 142 470L166 458L142 453Q146 426 170 420Q96 424 95 376Q96 330 162 307L126 300L172 282L126 277Q112 268 118 247L176 240L134 238Z"/>
    <g fill="#050d24" stroke="#050d24" stroke-width="1.6" transform="rotate(-7 482 1105)">
      ${draw(q1, FONTS.hand, qSize, 482, q2 ? 1086 : 1122, { anchor: 'middle' })}${draw(q2, FONTS.hand, fit(q2 || q1, FONTS.hand, qSize * 1.14, 405), 486, 1160, { anchor: 'middle' })}
    </g>
    <path d="M759 1069l31-22M761 1103l35 4M742 1140l27 26M189 1197l27-26M165 1153l26-6" stroke="#ffd04a" stroke-width="9" stroke-linecap="round"/>

    <rect x="112" y="1263" width="715" height="143" rx="71" fill="#040e28" stroke="#1d3570" stroke-width="3"/>
    <path d="M192 1352C192 1343 182 1338 182 1326C182 1297 226 1297 226 1326C226 1338 216 1343 216 1352Z" fill="#ffd44a"/>
    <path d="M189 1322C190 1312 196 1308 202 1307" fill="none" stroke="#fff3b0" stroke-width="4" stroke-linecap="round"/>
    <path d="M199 1351L196 1329M209 1351L212 1329M196 1329Q200 1323 204 1329Q208 1323 212 1329" fill="none" stroke="#8a5a00" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M193 1357h22M194 1364h20" stroke="#bfd2ff" stroke-width="5" stroke-linecap="round"/><path d="M198 1369h12l-3 5h-6Z" fill="#7f9be8"/>
    <path d="M204 1293v-11M176 1304l-8-8M232 1304l8-8M172 1330h-11M236 1330h11M178 1352l-8 7M230 1352l8 7" stroke="#ffd44a" stroke-width="4" stroke-linecap="round"/>
    <path d="M281 1296V1374" stroke="#1d3f85" stroke-width="3"/>
    <g fill="#dbe4ff" stroke="#dbe4ff" stroke-width=".5">
      ${draw(h1, FONTS.handLight, hSize, 315, 1320)}${draw(h2, FONTS.handLight, hSize, 315, 1366)}
    </g>

    <g transform="translate(753 1343) scale(.74)">
      <circle r="37" fill="#ffc72e"/><circle cx="-4" cy="-5" r="30" fill="#ffd94d"/>
      <path d="M-21 -17Q-13 -25 -4 -20M6 -13Q14 -17 22 -12M-7 13Q3 8 12 11" fill="none" stroke="#6b3d12" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="-11" cy="-7" rx="4" ry="5.5" fill="#5a3410"/><ellipse cx="13" cy="-4" rx="4" ry="5.5" fill="#5a3410"/>
      <path d="M-30 38Q-33 17 -17 19L9 22Q18 26 8 29L-7 29Q-1 42 -16 45Z" fill="#f29a1f" stroke="#a85c0c" stroke-width="2" stroke-linejoin="round"/>
    </g>

    <path d="M141 1493h28M762 1493h28" stroke="#4f5cb8" stroke-width="3" stroke-linecap="round"/>
    <path d="M221 1471C190 1471 190 1508 208 1511L204 1520L223 1514C252 1514 252 1471 221 1471Z" fill="none" stroke="#6a2ce8" stroke-width="4" stroke-linejoin="round"/>
    <path d="M211 1493h1M221 1493h1M231 1493h1" stroke="#8a4cf5" stroke-width="6" stroke-linecap="round"/>
    ${draw(FOOTNOTE, FONTS.label, 18, 267, 1499, { letterSpacing: footSpacing, attrs: 'fill="#7d86c8"' })}
    </g>
  </svg>`;
};

const highlight = (line: string): Segment[] => {
  return [...line.matchAll(TOKEN)].flatMap((m) => {
    // COLORS keys are in the same order as the TOKEN capture groups.
    const type = Object.keys(COLORS)[m.slice(1).findIndex((group) => group !== undefined)];

    if (type === 'string' && m[0][0] === '`') {
      return m[0].split(/(\$\{[^}]*\})/).flatMap((part) =>
        part.startsWith('${')
          ? [
              { text: '${', color: '#7fd8ff' },
              ...highlight(part.slice(2, -1)),
              { text: '}', color: '#7fd8ff' },
            ]
          : [{ text: part, color: COLORS.string }],
      );
    }

    return [{ text: m[0], color: m[0] === 'console' ? '#93dcf8' : COLORS[type] }];
  });
};

const layoutCode = (source: string) => {
  const sourceLines = source.replace(/\r\n/g, '\n').trimEnd().split('\n');

  for (let fontSize = CODE.maxFont; fontSize >= CODE.minFont; fontSize--) {
    const max = Math.floor(CODE.width / (fontSize * 0.6));
    let number = 0;

    const lines = sourceLines.flatMap((line, i) => {
      const continued = i > 0 && /=>\s*$/.test(sourceLines[i - 1]);
      const label = continued ? '' : String(++number);
      const out: { text: string; label: string }[] = [];
      const indent = `${line.match(/^\s*/)![0]}  `;
      let rest = line;
      while (rest.length > max) {
        let cut = rest.lastIndexOf(' ', max);
        if (cut <= indent.length) cut = max;
        out.push({ text: rest.slice(0, cut), label: out.length ? '' : label });
        rest = indent + rest.slice(cut).trimStart();
      }
      return [...out, { text: rest, label: out.length ? '' : label }];
    });

    const lineHeight = fontSize * (fontSize > 26 ? 1.45 : 1.32);
    const span = (lines.length - 1) * lineHeight;
    
    // Prefer growing the card over shrinking the code below a readable size.
    const wrapped = lines.length > sourceLines.length;
    
    if (wrapped && fontSize > 27) continue; // shrink before wrapping
    if (span <= CODE.span + (fontSize <= 24 ? CODE.maxExtra : 0)) {
      return { lines, fontSize, lineHeight, extra: Math.max(0, Math.ceil(span - CODE.span)) };
    }
  }

  throw new Error('Code snippet is too long for the teaser. Simplify the generated code.');
};