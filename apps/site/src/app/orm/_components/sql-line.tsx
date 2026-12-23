const KEYWORD =
  /\b(CREATE|TABLE|INDEX|ALTER|ADD|CONSTRAINT|FOREIGN|PRIMARY|KEY|REFERENCES|UNIQUE|NOT|NULL|ON|SELECT|FROM|WHERE|ORDER|BY|DESC|LIMIT|AS|CAST)\b/;

/** One line of SQL on a dark sheet, with its keywords in colour. */
export function SqlLine({ line }: { line: string }) {
  return line.split(KEYWORD).map((part, index) => (
    // A split on one group alternates between the text and the keywords.
    // eslint-disable-next-line react/no-array-index-key
    <span key={index} className={index % 2 ? "text-prism-cyan-300" : undefined}>
      {part}
    </span>
  ));
}
