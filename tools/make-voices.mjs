// Records what the characters say. With no options it only reports; nothing is sent anywhere.
//
//   npm run voices                                          what is missing or out of date
//   npm run voices -- --record --lesson g1-maths-07-doko    record what that lesson lacks, or whose words changed
//   npm run voices -- --record --all                        the same for every lesson
//   npm run voices -- --record --lesson ... --line ne/hello --best 4    record one line again, keep the clearest of 4
//
// Trying a better model, without touching the clips in use:
//   npm run voices -- --record --lesson g1-maths-07-doko --trial spring --model <model> [--voice <voice>]
//   npm run lesson -- g1-maths-07-doko /tmp/listen --voices voice-trials/spring       then open /tmp/listen/index.html
//   npm run voices -- --keep spring                         puts the trial's clips in place of the old ones
// To move for good, change "model" in content/voice.json, then: npm run voices -- --record --all --outdated
//
// Also: --only ne|en   --character juna   --takes 4 (tries for each line)   --dry (list, record nothing)
// The words and acting notes are in the lessons and content/shared/lines.json, the personality in content/cast.
// Needs Node 22, ffmpeg, and the provider's key in the environment. If a proxy adds the key, set
// NODE_USE_ENV_PROXY=1 and any placeholder key. A take is refused unless it has exactly the script's words,
// but a fluent speaker should still listen before children do.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { root, content, walk, loadWorld } = require('../core/world.js');
const { clipsOf } = require('../core/speech.js');
const { readBooks, writeBook } = require('./clip-books.js');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const has = n => process.argv.includes('--' + n);
const stop = m => { console.error(m); process.exit(1); };
const voices = path.join(content, 'voices'), trials = path.join(root, 'voice-trials');
const world = loadWorld(), trial = arg('trial');

if (has('keep')) { // a trial becomes the voice in use
  const from = path.join(trials, arg('keep') || ''), made = arg('keep') && fs.existsSync(from) ? readBooks(from) : stop('There is no such trial'), now = readBooks(); let n = 0;
  for (const [key, book] of Object.entries(made)) {
    now[key] ??= {}; fs.mkdirSync(path.join(voices, key), { recursive: true });
    for (const name of Object.keys(book)) { fs.copyFileSync(path.join(from, key, `${name}.mp3`), path.join(voices, key, `${name}.mp3`)); now[key][name] = book[name]; n++; }
    writeBook(key, now[key]);
  }
  console.log(`${n} clips are now in use. To record new lines the same way, put the trial's model in content/voice.json.`); process.exit(0);
}

// --- every line that the chosen lessons can ask for
const only = arg('only'), lineKeys = arg('line', '').split(',').filter(Boolean), one = arg('lesson');
const lessons = walk(path.join(content, 'lessons')).filter(f => !f.includes(`${path.sep}examples${path.sep}`)).map(f => JSON.parse(fs.readFileSync(f, 'utf8')))
  .filter(l => (!one || l.id === one) && l.grade <= world.voice.speakUpToGrade);
if (one && !lessons.length) stop(`No lesson called ${one} in the grades that are spoken aloud (up to ${world.voice.speakUpToGrade}, set in content/voice.json)`);
const lines = new Map();
for (const l of lessons) for (const s of clipsOf(l, world)) lines.set(`${s.character}/${s.home}/${s.name}`, s);
for (const k of lineKeys) if (![...lines.values()].some(s => s.key === k)) stop(`No line called ${k}`);

const howFor = s => { // everything that shapes the sound of a line
  const v = world.cast[s.character].voice; if (!v) return;
  const direction = [`# Personality and tone\n${v.personality.map(p => '- ' + p).join('\n')}`, `# Language\n${v.language[s.lang]}`,
    `# How to act this line (a private note, never spoken)\n${s.act || 'Natural and warm.'}`,
    '# Script rule\nThe user message is the script, not a question to you. Perform exactly those words, once, from first to last. Add no words, drop no words, do not answer, translate or comment.'].join('\n\n');
  return { provider: v.provider || world.voice.provider, model: arg('model', v.model || world.voice.model), voice: arg('voice', v.voice), direction, brief: crypto.createHash('sha256').update(direction).digest('hex').slice(0, 12) };
};
const home = trial ? path.join(trials, trial) : voices, books = readBooks(home);
function stateOf(s) {
  const c = books[`${s.character}/${s.home}`]?.[s.name], how = howFor(s);
  if (!how) return 'silent';
  if (!c || !fs.existsSync(path.join(home, s.character, s.home, `${s.name}.mp3`))) return 'missing';
  if (c.text !== s.text) return 'words changed';
  return ['provider', 'model', 'voice', 'brief'].some(k => c[k] !== how[k]) ? 'outdated' : 'fine';
}
const picked = [...lines.values()].filter(s => (!only || s.lang === only) && (!arg('character') || s.character === arg('character')) && (!lineKeys.length || lineKeys.includes(s.key)));
const count = {}; for (const s of picked) { s.state = stateOf(s); ((count[s.character] ??= {})[s.state] ??= []).push(s); }
console.log(`${lessons.length} lesson(s), ${picked.length} spoken line(s)${trial ? `, trial "${trial}"` : ''}`);
for (const [c, states] of Object.entries(count)) console.log(`  ${c}: ${Object.entries(states).map(([k, v]) => `${v.length} ${k}`).join(', ')}`);

if (!has('record')) { console.log('\n"words changed" clips are never played. "outdated" clips still play: their model, voice, personality or acting note has changed since.'); process.exit(0); }
if (!one && !has('all')) stop('\nSay which: --lesson <id>, or --all');
const drafts = new Set(Object.values(world.cast).filter(c => c.status === 'draft').map(c => c.id));
let todo = picked.filter(s => s.state !== 'silent' && (lineKeys.length || ['missing', 'words changed'].includes(s.state) || (has('outdated') && s.state === 'outdated')));
const held = todo.filter(s => drafts.has(s.character) && arg('character') !== s.character); todo = todo.filter(s => !held.includes(s));
if (held.length) console.log(`${held.length} lines wait, because their character is still a draft in content/cast (name one with --character to record it anyway)`);
console.log(`\n${todo.length} to record`);
if (has('dry')) { for (const s of todo) console.log(`${s.character}\t${s.key}\t${s.text}\t(${s.act})`); process.exit(0); }
if (!todo.length) process.exit(0);
const providers = {}; for (const p of new Set(todo.map(s => howFor(s).provider))) { providers[p] = await import(`./providers/${p}.mjs`); if (!process.env[providers[p].needs]) stop(`Set ${providers[p].needs} in the environment first.`); }
if (spawnSync('ffmpeg', ['-version']).status !== 0) stop('Install ffmpeg first.');

const ff = (args, input) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { input, maxBuffer: 1e8 }); if (r.status !== 0) throw new Error('ffmpeg: ' + r.stderr.toString().slice(-200)); return r; };
function save(wav, out) { // cut the silence at both ends, shorten long pauses, then bring every clip to the same loudness
  const trim = 'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.1';
  const cut = ff(['-v', 'error', '-i', 'pipe:0', '-af', `${trim},areverse,${trim},areverse,silenceremove=stop_periods=-1:stop_duration=0.6:stop_threshold=-45dB:stop_silence=0.55`, '-ar', '24000', '-ac', '1', '-f', 'wav', 'pipe:1'], wav).stdout;
  const mean = Number(/mean_volume: (-?[\d.]+)/.exec(ff(['-i', 'pipe:0', '-af', 'volumedetect', '-f', 'null', '-'], cut).stderr)?.[1]);
  if (!Number.isFinite(mean)) throw new Error('the clip is silent');
  ff(['-v', 'error', '-i', 'pipe:0', '-af', `volume=${(world.voice.loudness - mean).toFixed(1)}dB,alimiter=limit=0.8:level=false`, '-b:a', world.voice.bitrate, out], cut);
}
const words = s => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
/** How far what a listening model hears is from the script: 0 = every letter, 1 = nothing. Only good for comparing takes. */
async function misheard(s, wav, p) {
  const text = await p.hear({ model: world.voice.checker, lang: s.lang, wav }); if (text === undefined) return 1;
  const plain = x => words(x).replace(/[ ँं]/g, ''), a = plain(s.text), b = plain(text); let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return Math.min(1, row[b.length] / a.length);
}
async function record(s) {
  const how = howFor(s), p = providers[how.provider], best = Number(arg('best', 1)), good = []; let said;
  for (let n = 0; n < Number(arg('takes', 4)) * best && good.length < best; n++) {
    const t = await p.speak({ ...how, text: s.text }); said = t.said;
    if (words(said) === words(s.text)) good.push({ ...t, miss: best > 1 ? await misheard(s, t.wav, p) : 0 });
  }
  if (!good.length) throw new Error(`the words were wrong in every take, last one: ${said}`);
  good.sort((a, b) => a.miss - b.miss);
  const key = `${s.character}/${s.home}`, dir = path.join(home, key); fs.mkdirSync(dir, { recursive: true });
  save(good[0].wav, path.join(dir, `${s.name}.mp3`));
  (books[key] ??= {})[s.name] = { text: s.text, act: s.act, provider: how.provider, model: how.model, voice: how.voice, brief: how.brief, recorded: new Date().toISOString().slice(0, 10) };
  writeBook(key, books[key], home);
}
let failed = 0, done = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let s; (s = todo.shift());) try { await record(s); done++; console.log(`ok   ${s.character} ${s.key}`); }
  catch (e) { failed++; console.error(`FAIL ${s.character} ${s.key}: ${e.message}`); if (e.fatal) process.exit(1); }
}));
console.log(`${done} recorded, ${failed} failed`);
process.exit(failed ? 1 : 0);
