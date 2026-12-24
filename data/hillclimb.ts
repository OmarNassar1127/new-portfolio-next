/** The recorded run behind /sims/hillclimb.html (16 December 2026): 50 questions, three runs. Real data, do not edit by hand. */
export interface HillclimbQuestion {
  question: string;
  /** One answer per run. */
  answers: string[];
  /** Why the grader failed the answer, empty when it passed. */
  reasons: string[];
  /** The sentence the rewritten instructions added, for the ten questions they fixed. */
  changed?: string;
}

/** 1 = right, one character per question: first instructions, after the rewrite, the same instructions again. */
export const RUNS = [
  '11111100101101111111101111110111111111110010011111',
  '11111111111111111111111111111111111111111111111111',
  '11111111111111111111111111011111110111011111111111',
];

/** All 50 questions with their answers. Loaded when the card comes near. */
export const QUESTIONS_URL = '/data/hillclimb-questions.json';

/** The question on the resting card, so it needs no request. */
export const FIRST_INDEX = 28;
export const FIRST_QUESTION: HillclimbQuestion = {
  question: "How do I cancel my coffee subscription? Is there some minimum contract?",
  answers: [
    "No minimum contract: you can cancel any time on your account page. Just do it by 23:59 the day before your next roast day, otherwise that delivery still goes ahead and is charged.",
    "There’s no minimum contract, so you can cancel any time. Before you do, would a pause work for you? You can pause for up to 3 months, and we’ll email you 7 days before it restarts.\n\nIf you’d still like to cancel, go to your account page and cancel there. Changes need to be made by 23:59 the day before your next roast day. After that, that delivery goes ahead and is charged.",
    "There’s no minimum term, so you can cancel any time. Before you do, would you like to pause instead? You can pause for up to 3 months, and the subscription restarts automatically (we email you 7 days before).\n\nIf you’d still like to cancel, go to your account page. Changes need to be made by 23:59 the day before your next roast day, otherwise that delivery goes ahead and is charged.",
  ],
  reasons: ["Does not offer a pause of up to 3 months before cancelling.", "", ""],
  changed: "Before you do, would a pause work for you?",
};
