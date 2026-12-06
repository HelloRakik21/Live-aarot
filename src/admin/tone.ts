// Data-driven colours for admin: green = fine, blue = in progress/neutral, amber = watch, red = needs action, gray = nothing yet.
export const T = {
  green: { chip: "bg-soft-green text-success", bar: "bg-success" },
  blue: { chip: "bg-soft-blue text-blue-ink", bar: "bg-[#3B82F6]" },
  amber: { chip: "bg-soft-amber text-amber-ink", bar: "bg-[#F59E0B]" },
  red: { chip: "bg-error-soft text-destructive", bar: "bg-destructive" },
  gray: { chip: "bg-muted text-muted-foreground", bar: "bg-border" },
} as const;
export type Tone = keyof typeof T;
/** Lower is better (cancel rate, complaint rate): below `warn` green, below `bad` amber, else red. */
export const lowIsGood = (v: number, warn: number, bad: number): Tone => (v < warn ? "green" : v < bad ? "amber" : "red");
