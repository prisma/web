import { EmbeddedTweet } from "react-tweet";
import { getTweet, type Tweet } from "react-tweet/api";
import { sanitizeTweet } from "@/lib/sanitize-tweet";
import { XPostBoundary, XPostFallbackLink } from "./x-post-boundary";

// X posts in a guide body, rendered on the server with react-tweet as the
// blog's <TweetColumns> does, so the page ships the posts without X's widget
// script. A post that cannot be fetched becomes a plain link to it. The guide's
// Markdown rendition replaces the tags with those links (renderAnswerMarkdown).

const isPostId = (id: string) => /^\d+$/.test(id);

// Compact cards: the type sizes and spacing are set on `.react-tweet-theme`
// itself in globals.css (`.x-post-compact`), because the theme class resets
// these variables on that element and would override a value set here.

async function XPostCard({ id }: { id: string }) {
  let tweet: Tweet | undefined;
  try {
    tweet = await getTweet(id);
  } catch {
    tweet = undefined;
  }
  if (!tweet) return <XPostFallbackLink id={id} />;
  return (
    <XPostBoundary id={id}>
      <EmbeddedTweet tweet={sanitizeTweet(tweet)} />
    </XPostBoundary>
  );
}

/** One X post, centred: `<XPost id="2128572845785547031" />`. */
export async function XPost({ id }: { id: string }) {
  if (!isPostId(id)) return null;
  return (
    <div className="x-post-compact not-prose my-8 mx-auto max-w-sm [&_.react-tweet-theme]:!my-0">
      <XPostCard id={id} />
    </div>
  );
}

/**
 * Several X posts as small cards side by side, stacked on narrow screens:
 * `<XPosts ids={["2118801255833407769", "2128572845785547031"]} />`.
 */
export async function XPosts({ ids }: { ids: string[] }) {
  const valid = ids.filter(isPostId);
  if (valid.length === 0) return null;
  return (
    <div className="x-post-compact not-prose my-8 grid items-start gap-4 sm:grid-cols-2 [&_.react-tweet-theme]:!my-0">
      {valid.map((id) => (
        <XPostCard key={id} id={id} />
      ))}
    </div>
  );
}
