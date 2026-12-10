import { isBlockFaqAnswer, renderFaqAnswer } from "@/lib/faq-answer";

type Faq = { question: string; answer: string }[];

/**
 * The FAQ of a code-first answer page, shown as visible question and answer
 * pairs at the place the body puts `<AnswerQuestions />`. The FAQ structured
 * data stays the same as on standard pages.
 */
export function AnswerQuestions({ faq }: { faq: Faq }) {
  return (
    <div>
      {faq.map(({ question, answer }) => {
        // Block answers bring their own <p>/<pre>; only inline ones need a <p>.
        const isBlock = isBlockFaqAnswer(answer);
        return (
          <div key={question}>
            <h3>{question}</h3>
            {isBlock ? <div>{renderFaqAnswer(answer)}</div> : <p>{renderFaqAnswer(answer)}</p>}
          </div>
        );
      })}
    </div>
  );
}
