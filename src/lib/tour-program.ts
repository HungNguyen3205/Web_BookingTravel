/**
 * The printed programme of a day tour (the owner's pink / blue flyers), stored in services.program.
 * One block per language; a language without its own block shows the English one, then the Vietnamese.
 * Shared by the tour page, the admin editor and the import script (no server-only imports).
 */
export type ProgramStep = { time: string; text: string };
export type ProgramText = {
  /** small line under the title, e.g. "Late start – Small group – No shopping" */
  tagline?: string;
  schedule: ProgramStep[];
  included: string[];
  /** separate activity list (snorkelling tour), else empty */
  activities: string[];
  notIncluded: string;
  children: string[];
};
export type TourProgram = {
  /** "departs daily from N guests" */
  minGuests?: number | null;
  en?: ProgramText | null;
  vi?: ProgramText | null;
  ko?: ProgramText | null;
  /** the flyer images themselves ("/media/…" paths), shown for guests to save or send */
  flyers?: { en?: string | null; vi?: string | null };
  /** photo album of the tour ("/media/…" paths) */
  photos?: string[];
};

export const emptyProgramText = (): ProgramText => ({ tagline: "", schedule: [], included: [], activities: [], notIncluded: "", children: [] });

/** The block for a language: its own, else English, else Vietnamese. */
export function programText(program: TourProgram | null | undefined, locale: "en" | "vi" | "ko"): ProgramText | null {
  if (!program) return null;
  const has = (p?: ProgramText | null): p is ProgramText => !!p && p.schedule.length > 0;
  if (has(program[locale])) return program[locale];
  if (has(program.en)) return program.en;
  if (has(program.vi)) return program.vi;
  return null;
}

/** The flyer for a language: Vietnamese guests see the pink one, everybody else the English one when there is one. */
export const programFlyer = (program: TourProgram | null | undefined, locale: "en" | "vi" | "ko") =>
  (locale === "vi" ? program?.flyers?.vi || program?.flyers?.en : program?.flyers?.en || program?.flyers?.vi) || null;

/* ---------- plain-text form used in the admin editor ---------- */

/** "07:30 - 08:30 | Xe đón khách…" per line; a line without "|" continues the previous step. */
export function scheduleToText(steps: ProgramStep[]) {
  return steps.map((s) => (s.time ? `${s.time} | ${s.text}` : s.text)).join("\n");
}
export function textToSchedule(text: string): ProgramStep[] {
  const steps: ProgramStep[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const at = line.indexOf("|");
    if (at >= 0) steps.push({ time: line.slice(0, at).trim(), text: line.slice(at + 1).trim() });
    else if (steps.length) steps[steps.length - 1].text += ` ${line}`;
    else steps.push({ time: "", text: line });
  }
  return steps;
}
export const linesToList = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-•✓*]\s*/, "").trim())
    .filter(Boolean);
