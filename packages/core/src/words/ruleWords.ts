/** What is wrong with a value. Numbers arrive as written in the language of the app. */
export interface RuleTexts {
  tooShort: (length: number) => string;
  tooLong: (length: number) => string;
  atLeast: (limit: string) => string;
  atMost: (limit: string) => string;
  above: (limit: string) => string;
  below: (limit: string) => string;
}

export const englishRules: RuleTexts = {
  tooShort: (length) => `Write at least ${length} characters`,
  tooLong: (length) => `Write no more than ${length} characters`,
  atLeast: (limit) => `Enter ${limit} or more`,
  atMost: (limit) => `Enter ${limit} or less`,
  above: (limit) => `Enter more than ${limit}`,
  below: (limit) => `Enter less than ${limit}`,
};

export const danishRules: RuleTexts = {
  tooShort: (length) => `Skriv mindst ${length} tegn`,
  tooLong: (length) => `Skriv højst ${length} tegn`,
  atLeast: (limit) => `Skriv ${limit} eller mere`,
  atMost: (limit) => `Skriv ${limit} eller mindre`,
  above: (limit) => `Skriv mere end ${limit}`,
  below: (limit) => `Skriv mindre end ${limit}`,
};
