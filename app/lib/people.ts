export const COLORS = ["coral", "blue", "yellow", "green", "purple"] as const;
export type PersonColor = (typeof COLORS)[number];

export const HEX: Record<PersonColor, string> = {
  coral: "#FF6B57",
  blue: "#2F6BF0",
  yellow: "#FFC93C",
  green: "#3DBE6E",
  purple: "#7C4DEB",
};

// Text color that keeps WCAG contrast on each person color.
export const ON_COLOR: Record<PersonColor, string> = {
  coral: "#1E1A16",
  blue: "#FFFFFF",
  yellow: "#1E1A16",
  green: "#1E1A16",
  purple: "#FFFFFF",
};

export const TAGS = [
  { id: "first-timer", label: "First-timer" },
  { id: "student", label: "Student" },
  { id: "industry", label: "Industry" },
  { id: "academia", label: "Academia" },
  { id: "veteran", label: "CHI veteran" },
] as const;
export type Tag = (typeof TAGS)[number]["id"];

export const tagLabel = (t: string) => TAGS.find((x) => x.id === t)?.label ?? t;
export const isColor = (c: unknown): c is PersonColor => COLORS.includes(c as PersonColor);
export const isTag = (t: unknown): t is Tag => TAGS.some((x) => x.id === t);

export const MAX_ANSWER = 80;
export const MAX_NUMBER = 500; // keep in sync with TOTAL in scripts/questions.ts

export function timeAgo(date: Date | string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(date).getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  return `${Math.round(h / 24)} d ago`;
}

export type AnswerRow = {
  id: string;
  number: number;
  question: string;
  text: string;
  created_at: Date | string;
  first_name: string | null;
  tag: string;
  color: PersonColor;
  screen_name?: string; // only on answers from other screens
};
