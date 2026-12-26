// Turns the TypeScript of a player into one script that runs in the web view of older phones too.
import * as esbuild from 'esbuild';
import { inContent, loadWorld } from '@kopila/content/files';

/** Old enough for the web views of phones that the app supports. */
const TARGET = 'es2017';
const CHARACTERS = 'virtual:characters';

/** A module with the drawing of every character that has one. */
function charactersModule(): string {
  const drawn = Object.values(loadWorld().cast).filter(character => character.art);
  const imports = drawn.map(
    ({ id, art }, i) => `import draw${i} from ${JSON.stringify(inContent('cast', id, art!.file))};`,
  );
  const entries = drawn.map(({ id }, i) => `${JSON.stringify(id)}: draw${i}`);
  return `${imports.join('\n')}\nexport default { ${entries.join(', ')} };`;
}

const charactersPlugin: esbuild.Plugin = {
  name: 'characters',
  setup(build) {
    build.onResolve({ filter: new RegExp(`^${CHARACTERS}$`) }, () => ({ path: CHARACTERS, namespace: 'kopila' }));
    build.onLoad({ filter: /.*/, namespace: 'kopila' }, () => ({
      contents: charactersModule(),
      resolveDir: inContent(),
    }));
  },
};

/** The script that starts at `entry`, as text. */
export async function bundle(entry: string, options: esbuild.BuildOptions = {}): Promise<string> {
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    target: TARGET,
    charset: 'utf8',
    minifySyntax: true,
    minifyWhitespace: true,
    legalComments: 'none',
    plugins: [charactersPlugin],
    ...options,
  });
  // A closing tag inside the script would end it early.
  return result.outputFiles![0].text.replace(/<\/script/gi, '<\\/script');
}
