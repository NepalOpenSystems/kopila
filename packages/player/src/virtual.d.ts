/** Every character in packages/content/cast that has a drawing. Made by build/bundle.ts. */
declare module 'virtual:characters' {
  import type { CharacterDrawing } from '@kopila/core';
  const drawings: Record<string, CharacterDrawing>;
  export default drawings;
}
