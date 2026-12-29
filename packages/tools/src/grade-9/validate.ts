import { cannotPlay, type Lesson } from '@kopila/core';
import { parseDocument } from 'yaml';
import { z } from 'zod';
import type { Plan } from './schema.ts';

export function parseYaml<T>(source: string, schema: z.ZodType<T>): T {
  const doc = parseDocument(source, { stringKeys: true });
  for (const issue of [...doc.errors, ...doc.warnings]) throw issue;
  const result = schema.safeParse(doc.toJS({ maxAliasCount: 0 }));
  if (!result.success) throw Error(z.prettifyError(result.error));
  return result.data;
}

export function validatePlans(plans: Plan[], lessons: Lesson[], chapters: Set<string>) {
  const planned = new Map<string, Plan['lessons'][number]>();
  const seen = new Set<string>();
  const written = new Map(lessons.map(lesson => [lesson.id, lesson]));
  if (written.size !== lessons.length) throw Error('Duplicate lesson ID');
  for (const { chapterId, lessons: items } of plans) {
    if (!chapters.has(chapterId)) throw Error('Unknown chapter ' + chapterId);
    if (seen.has(chapterId)) throw Error('Duplicate chapter ' + chapterId);
    seen.add(chapterId);
    for (const item of items) {
      const { id, video, asset, assessment, qa } = item;
      if (planned.has(id)) throw Error('Duplicate planned ID ' + id);
      if (id !== chapterId && !id.startsWith(chapterId + '-')) throw Error(id + ' must start with ' + chapterId);
      planned.set(id, item);
      const lesson = written.get(id);
      if (lesson && lesson.chapterId !== chapterId) throw Error('Chapter mismatch for ' + id);
      if (lesson && cannotPlay(lesson)) throw Error(id + ' cannot play ' + cannotPlay(lesson));
      if (['recorded', 'verified'].includes(video) && !asset) throw Error('Missing video asset ID for ' + id);
      if (lesson?.video) {
        if (lesson.video.asset !== asset || !['recorded', 'verified'].includes(video)) {
          throw Error('Video must match a recorded or verified asset for ' + id);
        }
        validateSegments(lesson);
      } else if (video === 'verified') throw Error('Missing playable video for ' + id);
      if (assessment === 'verified' && !lesson?.steps.some(s => s.check && s.help === 'alone' &&
          ['choose', 'match', 'sort', 'order', 'make'].includes(s.type))) {
        throw Error('Verified assessment needs an independent task for ' + id);
      }
      if (qa && (lesson?.review !== 'approved' || video !== 'verified' || assessment !== 'verified')) {
        throw Error('QA requires teacher approval, verified video and assessment for ' + id);
      }
    }
  }
  for (const id of written.keys()) if (!planned.has(id)) throw Error('Missing chapter plan entry for ' + id);

  const done = new Set<string>();
  const visiting = new Set<string>();
  function visit(id: string) {
    if (done.has(id)) return;
    if (visiting.has(id)) throw Error('Circular prerequisites at ' + id);
    const item = planned.get(id);
    if (!item) throw Error('Unknown prerequisite ' + id);
    visiting.add(id);
    item.prerequisites.forEach(visit);
    visiting.delete(id);
    done.add(id);
  }
  planned.forEach(item => visit(item.id));
}

function validateSegments(lesson: Lesson) {
  let previousStep = -1;
  let previousTime = -1;
  for (const segment of lesson.video!.segments) {
    const index = lesson.steps.findIndex(step => step.id === segment.step);
    const where = lesson.id + ' / ' + segment.step;
    if (index <= previousStep || !['tell', 'example', 'choose'].includes(lesson.steps[index].type)) {
      throw Error('Unknown, unsupported or out-of-order video step ' + where);
    }
    if ((previousStep === -1 && segment.start !== 0) || segment.captions[0].at !== segment.start) {
      throw Error('Check first caption and segment start for ' + where);
    }
    for (const caption of segment.captions) {
      if (caption.at <= previousTime) throw Error('Video timestamps must increase at ' + where);
      previousTime = caption.at;
    }
    previousStep = index;
  }
}

export function chapterState(plan?: Plan) {
  if (!plan) return 'Remaining';
  return plan.scopeReviewed && plan.lessons.length && plan.lessons.every(item => item.qa) ? 'Done' : 'Ongoing';
}
