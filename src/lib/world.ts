// The shared content every lesson draws on: who is who, the things, the common lines, the numbers and the settings.
import cast from '../../content/cast/cast.json';
import settings from '../../content/settings.json';
import lines from '../../content/shared/lines.json';
import numbers from '../../content/shared/numbers.json';
import ui from '../../content/shared/ui.json';
import standIns from '../../content/things/stand-ins.json';
import things from '../../content/things/things.json';

const characterFiles = require.context('../../content/cast', true, /character\.json$/);
const characters = characterFiles.keys().map((k: string) => characterFiles(k) as { id: string });
export const world = { roles: cast.roles, cast: Object.fromEntries(characters.map((c: { id: string }) => [c.id, c])), things, standIns, lines, numbers, ui, settings };
