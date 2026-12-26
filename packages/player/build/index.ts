// Packs the lesson player for the app: generated/pages.ts. `npm run player` runs this, and so does every command that
// starts or builds the app. Run it by hand after changing the player, a character, a drawing or the theme.
import { mkdirSync, writeFileSync } from 'node:fs';
import { guidePicture, inPlayer, playerPage } from './pages.ts';

const [doko, steps, guide] = await Promise.all([playerPage('doko'), playerPage('steps'), guidePicture()]);
mkdirSync(inPlayer('generated'), { recursive: true });
writeFileSync(
  inPlayer('generated', 'pages.ts'),
  `// Made by packages/player/build. Do not edit.
export const DOKO_PAGE = ${JSON.stringify(doko)};
export const STEPS_PAGE = ${JSON.stringify(steps)};
export const GUIDE: { size: [number, number]; xml: string } = ${JSON.stringify(guide)};
`,
);
console.log('Packed the lesson player');
