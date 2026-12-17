# Editorial review: the pass that cuts

Run this on every draft, as a separate step, after it is written and before its facts are checked. The editor did not write the draft and owes it nothing. The job is to make it shorter and clearer, and to add nothing.

## 1. Does each item earn its place?

A busy week is no reason for a longer entry. Keep what most readers of the product will notice, and drop the rest: the release notes have it.

Ask of every bullet and section: **what would the reader do, or stop doing, because of this?** When there is no answer, delete it. Then delete:

- a change that only someone who works at Prisma would notice
- an edge case, an option, or an error code that the linked page covers
- a caveat. Make the sentence claim less, and the caveat is not needed. Keep the one that says a database is not supported
- a second link for the same change
- an item that says what another item already says, in the opening, a section, or the fixes
- a version requirement that is already stated once for the whole entry
- a guide that does not teach something new this week

## 2. Is the order right?

- The first sentence is the most important change of the week, and the title says the same. The first section covers it, unless something most readers must do comes before it.
- Anything that can lose data or break an app comes before anything that is nice to have.
- Each `##` covers one topic, and each heading names the change itself: "The `composer` section is now called `deploy`", not "Describe your app".
- Changes to the same feature sit under one heading.

## 3. Is every sentence needed?

- Delete the sentence. When nothing is lost, leave it out.
- A paragraph of more than two sentences is usually a list, or too long.
- Look for the sentence that explains why the previous one is good news. Delete it.
- Cut adjectives and adverbs that carry no fact.
- When the title, the opening, and the first section say the same thing, keep one of them besides the title.
- Two commands in one sentence are lighter than a sentence and two bullets.

## 4. Can the reader tell whether it is about them?

- Someone who has never used the feature understands every heading. Put what happens in the heading, and the function or option name in the text, unless the name itself is what changed.
- The text names the exact command, function, or screen, and says in a few words what it does: "if you tear down environments with the `destroy()` function".

## 5. Does it sound like a person?

Read it aloud. Rewrite what you would not say to a colleague:

- every AI tell in the table in `voice.md`
- bullets that all have the same shape, or all start with the same words
- a thought broken into fragments. Join them again with the word that links them: so, but, because, if, when
- a sentence that jumps to a new subject. Move it next to what it is about, or delete it
- a heading that sells ("Deploy with confidence") where it should describe ("Build logs in the CLI")

## 6. Is every claim supported?

- Each claim, number, version, and command is in a source. Delete what is not.
- Nothing is stronger than its source: "can" stays "can", and "some" stays "some".
- Read the headings alone. One about a fixed problem must not tell a reader on an older version that they are safe.
- An edit must not change the meaning. When a shorter sentence says something else, keep the longer one.

## Done when

A developer can read the entry in under a minute, could act on every item, and would not guess that a model drafted it.
