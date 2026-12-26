// What a lesson remembers, only on this device.

export type Answer = { ok: boolean; guess: number | string | undefined };
export type Answers = Record<string, Answer>;

export class Memory<T extends { at: number }> {
  readonly key: string;
  saved: T | null;

  constructor(lessonId: string) {
    this.key = `lesson:${lessonId}`;
    this.saved = this.read();
  }

  private read(): T | null {
    try {
      const saved = JSON.parse(localStorage.getItem(this.key) ?? 'null');
      return saved && typeof saved === 'object' ? saved : null;
    } catch {
      return null;
    }
  }

  save(state: T): void {
    this.saved = state;
    try {
      localStorage.setItem(this.key, JSON.stringify(state));
    } catch {
      // Storage may be full or switched off. The lesson plays on without it.
    }
  }

  /** Changes one part of what was saved, if anything was. */
  update(change: Partial<T>): void {
    if (this.saved) this.save({ ...this.saved, ...change });
  }

  isRecent(minutes: number): boolean {
    return this.saved !== null && Date.now() - this.saved.at < minutes * 60_000;
  }
}
