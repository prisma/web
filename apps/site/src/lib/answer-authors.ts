/**
 * Byline photos for the product guides ("feature pages") in content/answers.
 * The files in public/authors are copies of the blog's author photos
 * (apps/blog/public/authors), named the same way: the author's name, lowercased,
 * with accents dropped and spaces turned into hyphens.
 *
 * `answer-authors.test.ts` checks that every guide author has a photo here, so
 * a new author needs their photo copied in alongside their first guide.
 */
const AUTHOR_IMAGES: Readonly<Record<string, string>> = {
  "Gregory Boch": "/authors/gregory-boch.png",
  "Martin Janse van Rensburg": "/authors/martin-janse-van-rensburg.png",
  "Søren Bramer Schmidt": "/authors/soren-bramer-schmidt.png",
};

/** The guide author's photo path under public/, or null when there is none. */
export function getAnswerAuthorImage(name: string): string | null {
  return AUTHOR_IMAGES[name] ?? null;
}
