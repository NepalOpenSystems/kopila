import { appConfig } from '@kopila/content/bundled';

/** One daylight palette, because the scene is always a sunny morning: packages/content/config/app.json. */
export const COLORS = appConfig.palette;
export const PETAL_COLORS = appConfig.petals;

export const FONTS = { medium: 'Baloo2_500Medium', bold: 'Baloo2_800ExtraBold' } as const;
