// Checks all content. `npm run check` runs this first, and then the types of all the code.
import { inContent } from '@kopila/content/files';
import { checkLessons } from './check-lessons.ts';
import { checkSamples } from './check-samples.ts';

const errors = checkSamples() + checkLessons([inContent('lessons')]);
process.exitCode = errors ? 1 : 0;
