import { readFileSync } from 'node:fs';
import { exportBloodProject, type BloodProject } from '../src/blood.ts';

type Entry<T> = { id?: string; slug?: string; data: T };
type Video = {
  title: string;
  script: string;
  translations?: string[];
  cast?: string[];
  asset_key?: string;
  duration_seconds?: number;
  timeline?: BloodProject['timeline'];
};
type Script = { language?: string; body?: string; cues?: BloodProject['cues']; cast?: string[] };
type Seed = { content: { videos: Entry<Video>[]; scripts: Entry<Script>[] } };

const identifier = (key: string) => key.replace(/^\$ref:/, '');

function lookup<T>(entries: Entry<T>[], key: string, kind: string): T {
  const matches = entries?.filter(entry => entry.id === key || entry.slug === key);
  if (matches?.length !== 1 || !matches[0]) throw Error(`Expected exactly one ${kind} matching ${key}`);
  return matches[0].data;
}

function fromSeed(seed: Seed, videoId: string, language?: string): BloodProject {
  const video = lookup(seed.content?.videos, videoId, 'video');
  if (!video.script) throw Error('Link a script before exporting the video');
  const tracks = language ? [video.script, ...(video.translations ?? [])] : [video.script];
  const scripts = tracks
    .map(key => lookup(seed.content.scripts, identifier(key), 'script'))
    .filter(script => !language || script.language === language);
  const [script] = scripts;
  if (!script || scripts.length !== 1) throw Error(`Expected exactly one script for language ${language}`);
  const cast = [...(video.cast ?? []), ...(script.cast ?? [])].map(identifier);
  return {
    title: video.title,
    ...(script.body != null && { transcript: script.body }),
    ...(script.cues != null && { cues: script.cues }),
    ...(script.language != null && { language: script.language }),
    ...(video.duration_seconds != null && { durationSeconds: video.duration_seconds }),
    ...(video.timeline != null && { timeline: video.timeline }),
    assets: video.asset_key ? [video.asset_key] : [],
    characters: [...new Set(cast)],
  };
}

try {
  const [file, videoId, language, extra] = process.argv.slice(2);
  if (!file || extra !== undefined) {
    throw Error('Usage: node scripts/export-blood.ts <project.json | seed.json video-id [language]>');
  }
  const input = JSON.parse(readFileSync(file, 'utf8'));
  process.stdout.write(exportBloodProject(videoId ? fromSeed(input, videoId, language) : input));
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
