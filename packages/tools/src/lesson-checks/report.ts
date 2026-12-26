/** What a check found in one lesson. Errors must be fixed. Warnings are worth a look. "Wanted" names pictures and models
    that the lesson asks for and nobody has made yet. */
export class Report {
  readonly errors: string[] = [];
  readonly warnings: string[] = [];
  readonly wanted: string[] = [];

  error(place: string, message: string): void {
    this.errors.push(`${place}: ${message}`);
  }

  warn(place: string, message: string): void {
    this.warnings.push(`${place}: ${message}`);
  }
}

/** A field that was written, even if it is 0 or false. */
export const isSet = (value: unknown): boolean => value !== undefined && value !== null;
