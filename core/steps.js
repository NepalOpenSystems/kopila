// The step types a lesson may use. `needs` are required fields, `may` are optional ones.
// `plays` lists where the app can play the type today: "doko" is that one scene, "yard" is every lesson without a scene.
// An empty list means: write it now, the app cannot play it yet.
'use strict';
const COMMON = ['id', 'type', 'help', 'check', 'say', 'ask', 'show', 'about', 'hint'];
const STEPS = {
  tell: { needs: ['say|show'], may: [], plays: ['yard'] },
  example: { needs: ['lines'], may: [], plays: ['yard'] },
  count: { needs: ['thing', 'groups'], may: ['touch', 'from'], plays: ['doko', 'yard'], notYet: ['from'] },
  join: { needs: ['play', 'thing|draws', 'groups|draws'], may: ['arrive', 'firstIn', 'touch', 'tieBreak'], plays: ['doko', 'yard'] },
  takeaway: { needs: ['thing', 'groups', 'take'], may: ['touch', 'draws'], plays: ['yard'] },
  make: { needs: ['thing', 'groups', 'target'], may: ['more', 'fewer'], plays: ['doko', 'yard'] },
  choose: { needs: ['ask', 'options'], may: ['shuffle'], plays: ['yard'] },
  match: { needs: ['ask', 'pairs'], may: ['reply'], plays: ['yard'] },
  sort: { needs: ['ask', 'bins', 'items'], may: ['reply'], plays: ['yard'] },
  order: { needs: ['ask', 'items'], may: ['reply'], plays: ['yard'] },
  trace: { needs: ['glyph'], may: ['size'], plays: ['yard'] },
  read: { needs: ['passage'], may: [], plays: [] },
  answer: { needs: ['ask', 'accept'], may: ['kind', 'tolerance', 'unit', 'replies', 'reply'], plays: [] },
  explore: { needs: ['model', 'ask'], may: ['settings', 'finding'], plays: ['yard'] },
  do: { needs: ['say'], may: ['materials'], plays: ['yard'] },
  end: { needs: ['say'], may: ['thing', 'groups'], plays: ['doko', 'yard'] },
};
/** Models that an `explore` step can use today. */
const MODELS = ['in-and-out'];
/** The first thing in a lesson that the app cannot play yet, in words, or nothing when it can play it all. */
function cannotPlay(l) {
  const where = l.scene || 'yard';
  for (const s of l.steps) {
    const t = STEPS[s.type];
    if (!t || !t.plays.includes(where)) return `${s.id}: "${s.type}"`;
    const f = (t.notYet || []).find(k => s[k] !== undefined); if (f) return `${s.id}: "${f}"`;
    if (l.scene && s.show) return `${s.id}: "show" in the ${l.scene} scene`;
    if (!l.scene && (s.draws || (s.type === 'join' && s.play !== 'send'))) return `${s.id}: "${s.draws ? 'draws' : 'play: ' + s.play}"`;
    if (s.type === 'explore' && !MODELS.includes(s.model)) return `${s.id}: the model "${s.model}"`;
    if (/"(math|table)":/.test(JSON.stringify(s))) return `${s.id}: a formula or a table`;
  }
}
const canPlay = l => !cannotPlay(l);
module.exports = { COMMON, STEPS, MODELS, canPlay, cannotPlay };
