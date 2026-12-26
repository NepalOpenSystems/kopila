// The words on the review page.
export const TEXTS = {
  en: {
    about:
      'Tap a lesson to play it. The arrows at the bottom jump between steps, so you can look through quickly. Most pictures are simple stand-ins, and the voice is your device’s own until the lessons are recorded. If your device has no Nepali voice, you hear soft tones and read the words.',
    step: (n: number, of: number) => `Step ${n} of ${of}`,
    doko: 'Everyone under the doko',
    dokoNote: 'The first lesson, with recorded voices. Opens by itself',
  },
  ne: {
    about:
      'पाठ छानेर खेल्नुहोस्। तलका तीरले एक चरणबाट अर्कोमा लैजान्छ। धेरैजसो चित्र अस्थायी हुन्। रेकर्ड नहुँदासम्म आवाज यही यन्त्रको हो। नेपाली आवाज नभए मधुर धुन बज्छ र शब्द देखिन्छ।',
    step: (n: number, of: number) => `चरण ${n}/${of}`,
    doko: 'सबै डोकोभित्र',
    dokoNote: 'पहिलो पाठ, रेकर्ड गरिएको आवाजसहित। छुट्टै खुल्छ',
  },
};

/** Subjects in the order of the school day. Others come after these. */
export const SUBJECT_ORDER = ['nepali', 'english', 'maths', 'serofero'];
