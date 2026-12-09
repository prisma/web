import { renderFaqAnswer } from "@/lib/faq-answer";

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
        // renderFaqAnswer returns its own <p>/<pre> blocks for fenced or
        // multi-paragraph answers; only a single inline answer needs a <p>.
        const isBlock = answer.includes("```") || answer.includes("\n\n");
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
