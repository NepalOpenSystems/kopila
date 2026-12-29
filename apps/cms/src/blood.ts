// A data-only contract for a future Blood editor. Never evaluate generated text as code.
export interface BloodProject {
  title: string;
  transcript?: string;
  language?: string;
  cues?: { at: number; text: string }[];
  timeline?: { start: number; step: string }[];
  assets?: string[];
  characters?: string[];
  model?: string;
  durationSeconds?: number;
  width?: number;
  height?: number;
  fps?: number;
}

function required(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw Error(`Expected non-empty ${field}`);
  return value;
}

function ids(values: string[] = []): string[] {
  if (!Array.isArray(values)) throw Error('Expected a list of references');
  return values.map(value => required(value, 'reference'));
}

/** Emit a deterministic UTF-8 JSON document. Only explicitly supported fields leave the CMS. */
export function exportBloodProject(project: BloodProject): string {
  const { title, language, model, durationSeconds, width, height, fps, cues = [] } = project;
  for (const [key, value] of Object.entries({ durationSeconds, width, height, fps })) {
    if (value === undefined) continue;
    if (!Number.isFinite(value) || value <= 0) throw Error(`Expected positive ${key}`);
    if ((key === 'width' || key === 'height') && !Number.isSafeInteger(value)) {
      throw Error(`Expected an integer ${key} in pixels`);
    }
  }
  if (!Array.isArray(cues)) throw Error('Expected a list of cues');
  let previous = -1;
  const captions = cues.map(({ at, text }, i) => {
    if (!Number.isFinite(at) || at < 0 || at <= previous || (durationSeconds !== undefined && at >= durationSeconds)) {
      throw Error(`Cue ${i + 1} must start after the previous cue and within the video`);
    }
    previous = at;
    return { at, text: required(text, 'cue text') };
  });
  const timeline = project.timeline ?? [];
  if (!Array.isArray(timeline)) throw Error('Expected a list of timeline markers');
  previous = -1;
  const markers = timeline.map(({ start, step }, i) => {
    if (!Number.isFinite(start) || start < 0 || start <= previous || (durationSeconds !== undefined && start >= durationSeconds)) {
      throw Error(`Invalid start for timeline marker ${i + 1}`);
    }
    previous = start;
    return { start, step: required(step, 'step ID') };
  });
  const transcript = captions.length ? captions.map(cue => cue.text).join('\n') : required(project.transcript, 'transcript');
  return JSON.stringify({
    format: 'kopila.video-project',
    version: 1,
    title: required(title, 'title'),
    language: language === undefined ? undefined : required(language, 'language'),
    transcript,
    cues: captions,
    timeline: markers,
    assets: ids(project.assets),
    characters: ids(project.characters),
    model: model === undefined ? undefined : required(model, 'model'),
    durationSeconds, width, height, fps,
  }, null, 2) + '\n';
}
