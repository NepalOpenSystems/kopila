import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import type { Both } from '../../content/art/art';

export type Lang = 'ne' | 'en';

const WORDS = {
  ne: ['शून्य', 'एक', 'दुई', 'तीन', 'चार', 'पाँच', 'छ', 'सात', 'आठ', 'नौ'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
};

const UI = {
  ne: {
    other: 'English', play: 'खेलौँ', home: 'गृहपृष्ठ', hear: 'फेरि सुन', next: 'अर्को', done: 'भयो', again: 'फेरि खेलौँ',
    good: 'स्याबास!', retry: 'फेरि सँगै गनौँ।', more: 'अझै चाहिन्छ।', less: 'धेरै भयो।',
    step: (a: string, b: string) => `${b} मध्ये ${a}`,
    grade: (n: string) => `कक्षा ${n}`,
    missing: 'यो पाठ भेटिएन।',
    note: 'यो अध्याय सूची पाठ्यक्रम विकास केन्द्रको साइटसँग भिडाउन बाँकी छ।',
    voice: 'यो उपकरणमा नेपाली आवाज भेटिएन। पाठ आवाजविना पनि चल्छ; ठूलो मान्छेले पढेर सुनाउन सक्नुहुन्छ।',
  },
  en: {
    other: 'नेपाली', play: 'Play', home: 'Home', hear: 'Hear it again', next: 'Next', done: 'Done', again: 'Play again',
    good: 'Well done!', retry: 'Let us count together.', more: 'A few more, please.', less: 'That is too many.',
    step: (a: string, b: string) => `Step ${a} of ${b}`,
    grade: (n: string) => `Grade ${n}`,
    missing: 'This lesson was not found.',
    note: 'This chapter list has not been checked against the Curriculum Development Centre site yet.',
    voice: 'No English voice was found on this device. The lesson still works without speech, and a grown-up can read it aloud.',
  },
};

function helpers(lang: Lang) {
  const num = (n: number) => (lang === 'ne' ? String(n).replace(/\d/g, d => '०१२३४५६७८९'[+d]) : String(n));
  return {
    lang, ui: UI[lang], num,
    /** A title may exist in one language only. */
    t: (o: Partial<Both>) => o[lang] ?? o.en ?? o.ne ?? '',
    word: (n: number) => WORDS[lang][n],
    /** Lesson text with {n} written as a numeral, for reading. */
    written: (o: Both, n: number) => o[lang].replaceAll('{n}', num(n)),
    /** Lesson text with {n} written as a word, for speaking. */
    spoken: (o: Both, n: number) => o[lang].replaceAll('{n}', WORDS[lang][n]),
  };
}

type Value = ReturnType<typeof helpers> & { toggle: () => void; setLang: (l: Lang) => void };
const Context = createContext<Value | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('ne');

  useEffect(() => {
    AsyncStorage.getItem('lang').then(saved => { if (saved === 'en') setLang('en'); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = lang;
  }, [lang]);

  const choose = useCallback((next: Lang) => {
    setLang(next);
    AsyncStorage.setItem('lang', next).catch(() => {});
  }, []);
  const toggle = () => choose(lang === 'ne' ? 'en' : 'ne');
  return <Context value={{ ...helpers(lang), toggle, setLang: choose }}>{children}</Context>;
}

export function useLanguage() {
  const value = use(Context);
  if (!value) throw new Error('useLanguage needs LanguageProvider above it');
  return value;
}
