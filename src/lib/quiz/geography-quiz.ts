export const CATEGORIES = {
  CA: "Canadian Provinces & Territories",
} as const;

export type CategoryCode = keyof typeof CATEGORIES;

export type Question = {
  id: number;
  category: CategoryCode;
  /** The province or territory being asked about. */
  keyword: string;
  /** Its capital city. */
  answer: string;
};

export const CANADIAN_CITIES = [
  "Brampton",
  "Calgary",
  "Charlottetown",
  "Edmonton",
  "Fredericton",
  "Halifax",
  "Hamilton",
  "Iqaluit",
  "Mississauga",
  "Montreal",
  "Ottawa",
  "Quebec City",
  "Regina",
  "Saint John",
  "Saskatoon",
  "St. John's",
  "Toronto",
  "Vancouver",
  "Victoria",
  "Whitehorse",
  "Winnipeg",
  "Yellowknife",
];

const CAPITALS: [string, string][] = [
  ["Ontario", "Toronto"],
  ["Quebec", "Quebec City"],
  ["Nova Scotia", "Halifax"],
  ["New Brunswick", "Fredericton"],
  ["Manitoba", "Winnipeg"],
  ["British Columbia", "Victoria"],
  ["Prince Edward Island", "Charlottetown"],
  ["Saskatchewan", "Regina"],
  ["Alberta", "Edmonton"],
  ["Newfoundland and Labrador", "St. John's"],
  ["Northwest Territories", "Yellowknife"],
  ["Yukon", "Whitehorse"],
  ["Nunavut", "Iqaluit"],
];

export const QUESTIONS: Question[] = CAPITALS.map(([keyword, answer], index) => ({
  id: index + 1,
  category: "CA",
  keyword,
  answer,
}));

/** The game ends after this many wrong answers. */
export const MAX_WRONG = 10;
export const POINTS_PER_ANSWER = 100;

/** Case, spacing and punctuation don't matter ("st johns" == "St. John's"). */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function checkAnswer(question: Question, guess: string): boolean {
  const normalized = normalize(guess);
  return normalized !== "" && normalized === normalize(question.answer);
}

/** Random question from the chosen categories that hasn't been asked yet. */
export function drawQuestion(
  questions: Question[],
  categories: CategoryCode[],
  askedIds: number[],
  random: () => number = Math.random
): Question | undefined {
  const pool = questions.filter(
    (question) => categories.includes(question.category) && !askedIds.includes(question.id)
  );
  if (pool.length === 0) return undefined;
  return pool[Math.floor(random() * pool.length)];
}
