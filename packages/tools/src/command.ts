// Small helpers for the commands in this folder.

/** The value after `--name`, or undefined. */
export function option(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
}

export const has = (name: string) => process.argv.includes(`--${name}`);

/** Ends the command with a message. */
export function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

/** True when this file was started as a command, and not imported by another one. */
export const isCommand = (meta: ImportMeta) => process.argv[1] === meta.filename;
