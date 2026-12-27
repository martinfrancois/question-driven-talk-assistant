import type { Question } from "@/stores";

/** Says what clicking the checkbox of `question` does to it. */
export const describeCheckboxClick = (question: Question): string => {
  const subject = question.text.trim()
    ? `question "${question.text}"`
    : "empty question";

  if (question.answered) return `Unmarked ${subject} as answered.`;
  if (question.highlighted) return `Marked ${subject} as answered.`;
  return `Highlighted ${subject}.`;
};

export const getCheckboxState = (question: Question): string => {
  const { answered, highlighted } = question;
  // A question of only whitespace has no text to announce.
  const text = question.text.trim() ? question.text : null;

  const constructMessage = (action: string, content: string | null): string => {
    return content
      ? `${action} question: ${content}`
      : `${action} empty question`;
  };

  if (answered) {
    return constructMessage("Answered", text);
  }

  if (highlighted) {
    return constructMessage("Currently answering", text);
  }

  return text ? `Question: ${text}` : "Empty Question";
};
