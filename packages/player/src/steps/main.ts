// Starts a lesson on a page made from pages/steps.html. The lesson arrives in window.BOOT.
import type { StepsBoot } from '@kopila/core';
import { tellHost } from '../shared/host.ts';
import { playSteps } from './play.ts';

declare global {
  interface Window {
    /** For tests and for looking through a lesson. */
    __steps?: ReturnType<typeof playSteps>;
  }
}

const { BOOT } = window as unknown as { BOOT: StepsBoot };
window.__steps = playSteps(BOOT, document.getElementById('host')!, tellHost, { isHosted: BOOT.hosted });
