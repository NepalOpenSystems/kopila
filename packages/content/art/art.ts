// Original artwork. Each item is drawn in a 100 x 100 box.
// To add an item: draw it here, give it a name in both languages, then use its key in a lesson.
// Use plain shapes, paths, groups and gradients only. CSS, classes and filters do not work on phones.
import type { Both } from '@kopila/core';

export const ART: Record<string, Both & { svg: string }> = {
  kite: { ne: 'चङ्गा', en: 'kite', svg: `
    <path d="M50 88q10 5 3 10" fill="none" stroke="#7a1230" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M50 5 93 46 50 89 7 46Z" fill="#e0243f"/><path d="M50 5 93 46 50 89Z" fill="#b5132f"/>
    <path d="M50 5 71.500 25.500 28.500 25.500Z" fill="#ffc21a"/><path d="M50 5 71.500 25.500H50Z" fill="#eda000"/>
    <path d="M36 89 50 76l14 13Z" fill="#ffc21a"/>
    <path d="M7 46Q50 12 93 46M50 5V89" fill="none" stroke="#5c0c22" stroke-width="2"/>` },
  momo: { ne: 'मोमो', en: 'momo', svg: `
    <ellipse cx="50" cy="83" rx="40" ry="8" fill="#1d2340" opacity=".18"/>
    <path d="M8 66C8 44 32 27 50 21c18 6 42 23 42 45 0 13-20 19-42 19S8 79 8 66Z" fill="#fff3dc"/>
    <path d="M50 21c18 6 42 23 42 45 0 13-20 19-42 19 22-8 26-38 0-64Z" fill="#f0d5a8"/>
    <path d="M50 24C38 34 28 46 25 62M50 24C46 38 42 50 42 66M50 24c5 14 9 26 9 42M50 24c12 10 21 22 25 37" fill="none" stroke="#cfa670" stroke-width="3" stroke-linecap="round"/>
    <path d="M41 24q-1-10 9-11 10 1 9 11-9 7-18 0Z" fill="#fff9ec" stroke="#cfa670" stroke-width="2"/>` },
  gurans: { ne: 'गुराँस', en: 'flower', svg: `
    <g fill="#23713f"><path d="M50 62Q16 60 5 82q30 12 45-20Z"/><path d="M50 62q34-2 45 20-30 12-45-20Z"/><path d="M50 60q-13 22 0 38 13-16 0-38Z" fill="#2f8c50"/></g>
    ${[[28,48],[72,48],[38,25],[63,25],[50,50]].map(([x,y]) => `<g transform="translate(${x} ${y})">
      ${[0,72,144,216,288].map(a => `<ellipse cy="-11" rx="9.500" ry="12" fill="${a > 60 && a < 200 ? '#b80f33' : '#e5254a'}" transform="rotate(${a})"/>`).join('')}
      <circle r="5" fill="#7d0a26"/><path d="M0 0-4-9M0 0 4-9M0 0V-11" stroke="#ffd9a0" stroke-width="1.800" stroke-linecap="round"/></g>`).join('')}` },
  danphe: { ne: 'डाँफे', en: 'danphe bird', svg: `
    <path d="M42 80v14m-7 0h12M57 80v14m-7 0h12" stroke="#8a5a1c" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M64 58 98 50q0 22-28 24Z" fill="#d9701f"/><path d="M66 68 97 58q-3 15-27 16Z" fill="#b04f10"/>
    <path d="M22 52c0-14 20-16 34-8 14 6 20 14 18 24-3 14-18 18-30 16-14-2-22-16-22-32Z" fill="#24368f"/>
    <path d="M40 54c14-8 32 0 36 12-12 10-30 6-36-12Z" fill="#1192a6"/><path d="M48 58c8-3 18 1 22 8-8 4-17 1-22-8Z" fill="#5a3bb0"/>
    <path d="M22 54C18 44 20 34 24 28l20 4c0 8 4 12 8 14-8 10-22 14-30 8Z" fill="#e2852a"/>
    <circle cx="32" cy="24" r="14" fill="#16805a"/><path d="M32 10a14 14 0 0 1 8 25q-8-8-8-25Z" fill="#0f6346"/>
    <path d="M36 12Q40 2 48 3M37 13q6-7 14-5M38 15q7-3 13 0" stroke="#16805a" stroke-width="2.500" fill="none" stroke-linecap="round"/>
    <path d="M19 22 6 28l14 3Z" fill="#f0b43c"/><ellipse cx="29" cy="23" rx="6" ry="5" fill="#59b9e6"/><circle cx="28" cy="23" r="3" fill="#14182e"/><circle cx="27" cy="22" r="1" fill="#fff"/>` }
};

// The yak is drawn in a 240 x 230 box, in layers from back to front, so that the head and eyes can move.
export const YAK = {
  body: `
  <ellipse cx="120" cy="219" rx="104" ry="10" fill="#0e3a24" opacity=".35"/>
  <path d="M70 180h32v38H70zM138 180h32v38h-32z" fill="#2b1a17"/><path d="M68 208h36v11H68zM136 208h36v11h-36z" fill="#140c0c"/>
  <path d="M22 150C18 92 60 62 120 62s102 30 98 88l6 46-16-8-6 17-16-12-10 15-17-13-14 14-15-14-10 14-14-14-15 13-11-15-16 12-6-17-16 8Z" fill="#4a2c24"/>
  <path d="M120 62c60 0 102 30 98 88l6 46-16-8-6 17-16-12-10 15-17-13C196 150 180 88 120 62Z" fill="#33201c"/>
  `,
  face: `
    <path d="M66 72C34 72 18 50 26 22c8 20 22 28 48 30ZM174 72c32 0 48-22 40-50-8 20-22 28-48 30Z" fill="#f1e2c4"/>
    <path d="M66 72C44 72 28 62 24 42c10 14 26 20 46 20ZM174 72c22 0 38-10 42-30-10 14-26 20-46 20Z" fill="#cbb084"/>
    <path d="M66 84q-28-6-34 10 14 14 38 6ZM174 84q28-6 34 10-14 14-38 6Z" fill="#33201c"/>
    <path d="M62 88c0-34 24-50 58-50s58 16 58 50c0 44-22 76-58 76S62 132 62 88Z" fill="#5d392e"/>
    <path d="M120 38c34 0 58 16 58 50 0 44-22 76-58 76 30-20 40-80 0-126Z" fill="#4a2c24"/>
    <ellipse cx="120" cy="136" rx="37" ry="28" fill="#f6dfc8"/><path d="M120 164a37 28 0 0 0 37-28q0-8-4-14-4 30-33 42Z" fill="#e3bfa2"/>
    <ellipse cx="106" cy="128" rx="5" ry="6" fill="#5d2f2a"/><ellipse cx="134" cy="128" rx="5" ry="6" fill="#5d2f2a"/>
  `,
  smile: `
    <path d="M103 143q17 15 34 0" fill="none" stroke="#5d2f2a" stroke-width="4" stroke-linecap="round"/>
  `,
  mouth: `
    <ellipse cx="120" cy="147" rx="14" ry="10" fill="#8c2133"/>
  `,
  eyes: `
    <g><circle cx="92" cy="98" r="11" fill="#fff"/><circle cx="148" cy="98" r="11" fill="#fff"/><circle cx="94" cy="99" r="7" fill="#17121a"/><circle cx="146" cy="99" r="7" fill="#17121a"/><circle cx="96" cy="96" r="2.500" fill="#fff"/><circle cx="148" cy="96" r="2.500" fill="#fff"/></g>
  `,
  hair: `
    <path d="M80 60c6-24 24-34 42-34s36 12 40 36l-13-7-5 17-13-14-9 20-10-19-13 14-6-19Z" fill="#33201c"/>
  `,
  garland: `
  ${[[58,150],[70,163],[84,173],[101,180],[120,182],[139,180],[156,173],[170,163],[182,150]].map(([x,y], i) => `<circle cx="${x}" cy="${y}" r="11" fill="${i % 2 ? '#ff8a00' : '#ffb800'}"/><circle cx="${x}" cy="${y}" r="5" fill="${i % 2 ? '#e06c00' : '#f09a00'}"/>`).join('')}
  `,
};

export const SCENE = `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35a3df"/><stop offset=".62" stop-color="#d6f0f2"/></linearGradient>
  <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6f0f2" stop-opacity="0"/><stop offset="1" stop-color="#d6f0f2"/></linearGradient></defs>
  <path fill="url(#sky)" d="M0 0h1600v1000H0z"/>
  <path d="M0 560 130 430l90 60 150-170 130 150 110-80 120 130 140-90 120 60 130-150 140 130 120-90 220 150v240H0Z" fill="#a9d3ea"/>
  <path d="M430 700 590 520l70-40 92-190 22 34 20-20 22 52 24-22 22-44 34 74 60 116 66 30 170 200Z" fill="#fff"/>
  <path d="M752 290 774 324 794 304 816 356 806 430 832 500 812 590 840 700H1182L1022 500 956 464 896 348 862 274 840 318 816 356 800 330Z" fill="#a5bfe6"/>
  <path d="m862 274 34 74 60 116-34-20-14 46-40-90-10-70Z" fill="#dbe7fa"/>
  <path d="M0 700 180 470l60 40 80-90 110 130 60-20 160 190ZM1010 700l170-190 60 30 110-150 80 110 50-30 120 150v80Z" fill="#eef5fd"/>
  <path d="m320 420 110 130 60-20 160 190H400l-50-160ZM1350 390l80 110 50-30 120 150v80h-190l-20-170Z" fill="#b5cbea"/>
  <path d="M0 520h1600v190H0z" fill="url(#mist)"/>
  <path d="M0 690q200-90 420-30t400 0 380-20 400 10v350H0Z" fill="#7cc08a"/>
  <path d="M0 770q240-90 520-20t520-10 560-20v280H0Z" fill="#4fa365"/>
  <g fill="none" stroke="#7cc08a" stroke-width="7"><path d="M-10 812q250-80 520-16M-10 850q230-66 430-22M1610 770q-260-20-500 32M1610 812q-220-20-420 24"/></g>
  <g transform="translate(300 690)"><path d="M0 26h92v54H0z" fill="#f3e4cf"/><path d="M0 54h92v26H0z" fill="#c4562f"/><path d="M-12 28 14-8h66l26 36Z" fill="#6b4a3c"/><path d="M38 44h18v36H38z" fill="#4a2c24"/><path d="M12 38h14v12H12zM66 38h14v12H66z" fill="#355a8c"/></g>
  <g transform="translate(1210 660)"><path d="M0 26h78v50H0z" fill="#fff3df"/><path d="M0 50h78v26H0z" fill="#c4562f"/><path d="M-10 28 12-6h54l22 34Z" fill="#7a5543"/><path d="M32 40h15v36H32z" fill="#4a2c24"/></g>
  <path d="M0 880q300-70 800-30t800-20v170H0Z" fill="#25713f"/>
</svg>`;
