import AsyncStorage from '@react-native-async-storage/async-storage';
import { appWords, world } from '@kopila/content/bundled';
import { otherLang, writeNumber, type Both, type Lang, type Title } from '@kopila/core';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

const FIRST_LANG: Lang = 'ne';
const SAVED_AS = 'lang';

const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (slot, name: string) => values[name] ?? slot);

function helpers(lang: Lang) {
  const { digits, words } = world.numbers;
  const ui = appWords[lang];
  const num = (n: number) => writeNumber(n, digits[lang]);
  const word = (n: number) => words[lang][n];
  return {
    lang,
    /** The app's own words: packages/content/shared/app-words.json. */
    ui,
    num,
    word,
    gradeName: (grade: number) => fill(ui.grade, { n: num(grade) }),
    stepName: (step: number, of: number) => fill(ui.step, { step: num(step), of: num(of) }),
    /** A title may exist in one language only. */
    t: (title: Title) => title[lang] ?? title.en ?? title.ne ?? '',
    /** Lesson text with {n} written as a numeral, for reading. */
    written: (text: Both, n: number) => fill(text[lang], { n: num(n) }),
    /** Lesson text with {n} written as a word, for speaking. */
    spoken: (text: Both, n: number) => fill(text[lang], { n: word(n) }),
  };
}

type Value = ReturnType<typeof helpers> & { toggle: () => void; setLang: (lang: Lang) => void };
const Context = createContext<Value | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(FIRST_LANG);

  useEffect(() => {
    AsyncStorage.getItem(SAVED_AS)
      .then(saved => {
        if (saved === 'en' || saved === 'ne') setLang(saved);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = lang;
  }, [lang]);

  const choose = useCallback((next: Lang) => {
    setLang(next);
    AsyncStorage.setItem(SAVED_AS, next).catch(() => {});
  }, []);
  const toggle = () => choose(otherLang(lang));
  return <Context value={{ ...helpers(lang), toggle, setLang: choose }}>{children}</Context>;
}

export function useLanguage() {
  const value = use(Context);
  if (!value) throw new Error('useLanguage needs LanguageProvider above it');
  return value;
}
