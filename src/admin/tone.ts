// Data-driven colours for admin: green = fine, blue = in progress/neutral, amber = watch, red = needs action, gray = nothing yet.
export const T = {
  green: { chip: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300", bar: "bg-success", card: "border-emerald-600/20 bg-emerald-50 dark:border-emerald-300/20 dark:bg-emerald-400/10", ink: "text-emerald-700 dark:text-emerald-300" },
  blue: { chip: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300", bar: "bg-[#3B82F6]", card: "border-sky-600/20 bg-sky-50 dark:border-sky-300/20 dark:bg-sky-400/10", ink: "text-sky-700 dark:text-sky-300" },
  amber: { chip: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300", bar: "bg-[#F59E0B]", card: "border-amber-600/25 bg-amber-50 dark:border-amber-300/20 dark:bg-amber-400/10", ink: "text-amber-700 dark:text-amber-300" },
  red: { chip: "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300", bar: "bg-destructive", card: "border-rose-600/20 bg-rose-50 dark:border-rose-300/20 dark:bg-rose-400/10", ink: "text-rose-700 dark:text-rose-300" },
  gray: { chip: "bg-muted text-muted-foreground", bar: "bg-border", card: "bg-card", ink: "text-foreground" },
} as const;
export type Tone = keyof typeof T;
/** Lower is better (cancel rate, complaint rate): below `warn` green, below `bad` amber, else red. */
export const lowIsGood = (v: number, warn: number, bad: number): Tone => (v < warn ? "green" : v < bad ? "amber" : "red");
