// Numbers that shape how the players feel. Times are in milliseconds.
// What people outside the code may want to change (when to nudge, how many misses) is in packages/content/config/settings.json.

/** A device is wide when the screen is this much wider than it is high, and at least this many pixels across. */
export const WIDE = { ratio: 1.12, minWidth: 560 };

export const VOICE = {
  /** Pitch and speed of the device's own voice, by the face of whoever speaks. */
  moods: {
    glad: { pitch: 1.25, rate: 0.98 },
    urgent: { pitch: 1.25, rate: 1.05 },
    curious: { pitch: 1.18, rate: 0.92 },
    hush: { pitch: 1.02, rate: 0.82 },
    shy: { pitch: 1.05, rate: 0.86 },
    warm: { pitch: 1.14, rate: 0.9 },
  } as Record<string, { pitch: number; rate: number }>,
  /** How long a line takes to say, when nothing better is known. */
  estimate: { start: 520, perLetter: { en: 68, ne: 88 } },
  /** After this much longer than the estimate, a line that never ended counts as said. */
  patience: { recorded: 6000, device: 2500 },
  /** How long to wait for a clip that the phone app is still handing over. */
  clipOnItsWay: 1500,
};

export const SOUND = {
  volume: 0.75,
  rainVolume: 0.085,
  /** The pitch climbs with the count. */
  bells: [392, 440, 494, 587, 659, 784, 880],
};

/** How far a finger may slip and still count as a tap, and how far it moves before it is dragging. */
export const TOUCH = { tapSlip: 32, liftStart: 8, dragStart: 12, ignoreClickAfter: 400 };

/** The doko play. */
export const DOKO = {
  /** How far the basket must be pulled up before letting go lifts it, from 0 to 1. */
  liftEnough: 0.68,
  /** The most things that fit under the basket. */
  room: 6,
  rain: { atStart: 0.22, least: 0.16, clearing: 0.95 },
};

/** Lessons made of ordinary steps. */
export const STEPS = {
  pauseBetweenLines: 260,
  pauseBetweenTasks: 1300,
  dragStart: 9,
  /** The widest the guide may be beside a caption, as a share of the page. */
  guideShare: 0.35,
  /** How much of a letter must be drawn over before it counts as traced. */
  tracedEnough: 0.88,
};
